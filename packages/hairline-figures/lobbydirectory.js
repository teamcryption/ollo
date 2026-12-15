/**
 * Lobby directory: a freestanding slab on a foot, with a row for each floor: a
 * small plate that counts the floor in dots, and a long name plate hinged at
 * its top edge. The name plate under the pointer flips up and out, its
 * neighbours less. At rest the plates hang a little unevenly and one is ajar.
 * The slider is how far the flip spreads to the neighbours.
 *
 * The pattern: a discrete choice (riffle's tween, staggered from the pointer);
 * the hit is on the slab's face, at the rows' rest bands.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, tween, tset, tval, tdone,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 5, HW = 33, X = 5, Z0 = 14, ROW = 15, PH = 12.4, TOP = Z0 + N * ROW + 13;
const REST = [6, 12, 4, 40, 9], FAV = 3, NY0 = 17, NY1 = -29;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-14, 40, -4], [18, 40, -4], [18, -40, -4], [-X, -HW, TOP], [X, HW, TOP], [-X, HW, TOP]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  const pane = (y0, y1, z0, z1, r, cls) => mk("path", { class: cls, d: poly(fillet([P(X, y0, z0), P(X, y1, z0), P(X, y1, z1), P(X, y0, z1)], [r, r, r, r])) }, g);
  box(-14, -40, 18, 40, 6, 1.6, -4, 0);
  box(-X - 2, -HW - 2, X + 2, HW + 2, 2, 1, 0, 5);
  box(-X, -HW, X, HW, 2, 1.2, 5, TOP);
  // the header: a plain band over the rows
  pane(29, -29, TOP - 10, TOP - 4, 2, "lo");
  const c0 = P(X, 0, 0), rows = [];
  for (let i = 0; i < N; i++) {
    const z1 = Z0 + i * ROW + PH, z0 = z1 - PH;
    pane(29, 20, z0, z1, 2.5, "");
    for (let k = 0; k <= i; k++) {
      const n = i + 1, two = n > 3, row = two && k >= Math.ceil(n / 2) ? 1 : 0, cols = two ? (row ? n - Math.ceil(n / 2) : Math.ceil(n / 2)) : n, j = row ? k - Math.ceil(n / 2) : k;
      place(mk("circle", { class: "dot m", r: 1.3 }, g), P(X, 24.5 - (j - (cols - 1) / 2) * 2.7, (z0 + z1) / 2 + (two ? (row ? -2.2 : 2.2) : 0)));
    }
    // the recess a flipped plate uncovers: a list of two tenants
    pane(NY0, NY1, z0, z1, 2.5, "lo");
    mk("path", { class: "nf lo", d: seg(P(X, 12, z0 + 8), P(X, -14, z0 + 8)) + seg(P(X, 12, z0 + 4), P(X, -4, z0 + 4)) }, g);
    const f = mk("g", {}, g);
    rows.push({ i, z1, tw: tween(REST[i]), drawn: NaN, plate: mk("path", { class: "sil" }, f), mark: mk("path", { class: "nf" }, f) });
  }

  function draw(r, deg) {
    if (Math.abs(deg - r.drawn) < 0.02) return;
    r.drawn = deg;
    const s = Math.sin(rad(deg)), c = Math.cos(rad(deg));
    const at = (y, l, t) => P(X + 0.6 + l * s + t * c, y, r.z1 - l * c + t * s);
    const face = (t) => fillet([at(NY0, 0, t), at(NY1, 0, t), at(NY1, PH, t), at(NY0, PH, t)], [2.5, 2.5, 2.5, 2.5]);
    r.plate.setAttribute("d", poly(hull(face(0).concat(face(1.6)))));
    r.mark.setAttribute("d", open([at(12, PH * 0.5, 1.6), at(-4 - ((r.i * 7) % 17), PH * 0.5, 1.6)]));
  }

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const r of rows) { draw(r, tval(r.tw, now)); if (!tdone(r.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const now = performance.now();
    for (const r of rows) {
      const d = over === null ? 0 : Math.abs(r.i - over);
      const t = over === null ? REST[r.i] : d === 0 ? 92 : clamp(50 * value - (d - 1) * 30, 5, 100);
      tset(r.tw, t, now, over === null ? 0 : d * 50);
      r.plate.classList.toggle("hi", r.i === (over ?? FAV));
    }
    read.textContent = over === null ? "rest" : "floor " + (over + 1);
    B.wake();
  }
  // the face is a fixed plane: along it a unit of y moves the screen by ey, a unit of z by ez
  const ey = [P(X, 1, 0)[0] - c0[0], P(X, 1, 0)[1] - c0[1]], ez = P(X, 0, 1)[1] - c0[1];
  bag.add(pointer(stage, {
    move: (p) => {
      const y = (p[0] - c0[0]) / ey[0], z = (p[1] - c0[1] - y * ey[1]) / ez;
      const i = clamp(Math.floor((z - Z0 + (ROW - PH) / 2) / ROW), 0, N - 1);
      over = Math.abs(y) > HW + 8 || z < -4 || z > TOP + 8 ? null : i;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "lobbydirectory",
  means: "A lobby directory with a name plate for every floor: the plate under the pointer flips up, its neighbours less.",
  rules: [1, 2, 4, 5],
  range: [0.5, 1, 1.5],
  tour: [[200, 120], [200, 190], [200, 150], null],
  mount,
});
