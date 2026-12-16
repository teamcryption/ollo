/**
 * Apartment tower: eight storeys of flats over a glazed lobby, with a roof
 * parapet, a plant room and a water tank. Every storey has a balcony on each
 * street face, staggered left and right up the building. The pointer picks a
 * storey: its balconies slide out, the ones above and below come out less and
 * later. At rest the balconies sit unevenly and one storey is bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a stack (riffle); the hit is on the tower's two
 * near walls, which never move.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, F = 11, X = 54, Y = 48, ZB = 2, ZF = 15, H = ZF + N * F, FAV = 4;
const REST = [5, 7.5, 5, 7.5, 10, 7, 5, 6.5], REACH = [19, 11, 6, 3.4, 2.4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.83);
  fit(C, [[-9, -9, 0], [X + 22, -9, 0], [X + 22, Y + 22, 0], [-9, Y + 22, 0], [12, 12, H + 13]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const flat = (pts, r = 0.8) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const onY = (x0, x1, z0, z1) => flat([[x0, Y, z0], [x1, Y, z0], [x1, Y, z1], [x0, Y, z1]]);
  const onX = (y0, y1, z0, z1) => flat([[X, y0, z0], [X, y1, z0], [X, y1, z1], [X, y0, z1]]);

  box(g, -9, -9, X + 22, Y + 22, 0, ZB, 6, 1.6);
  box(g, 0, 0, X, Y, ZB, H, 1.6, 2);
  // the lobby: tall panes under a belt line, and the door under its canopy
  let lobby = seg(P(1, Y, ZF - 1), P(X - 1, Y, ZF - 1)) + seg(P(X, 1, ZF - 1), P(X, Y - 1, ZF - 1));
  for (const x of [4, 41]) lobby += onY(x, x + 9, ZB + 1.5, ZF - 3);
  for (const y of [4, 18, 32]) lobby += onX(y, y + 12, ZB + 1.5, ZF - 3);
  mk("path", { class: "nf lo", d: lobby }, g);
  mk("path", { class: "nf", d: onY(18, 36, ZB, ZF - 4) + seg(P(27, Y, ZB), P(27, Y, ZF - 4)) }, g);
  box(g, 15, Y, 39, Y + 11, ZF - 4, ZF - 2.2, 1, 0.8);

  // the parapet's inside, the plant room and the tank
  const [, ri] = rings(0, 0, X, Y, 1.6, 4);
  mk("path", { class: "nf lo", d: poly(ri.map((q) => P(q.u, q.v, H))) }, g);
  box(g, 9, 10, 27, 34, H, H + 9, 1.2, 1.2);
  const disc = (r) => circ(r, 28).map((q) => ({ ...q, u: q.u + 39, v: q.v + 24 }));
  put(solid(g), prism(P, front, disc(6.5), disc(5.2), H, H + 8));

  const floors = [];
  for (let k = 0; k < N; k++) {
    const z = ZF + k * F, odd = k % 2, bx = odd ? 29 : 4, wx = odd ? 7 : 32, by = odd ? 4 : 25, wy = odd ? 28 : 6;
    mk("path", { class: "nf lo", d: onY(bx + 2, bx + 19, z + 1, z + 9) + onX(by + 2, by + 17, z + 1, z + 9) }, g);
    mk("path", { class: "nf", d: onY(wx, wx + 14, z + 3, z + 9) + onX(wy, wy + 13, z + 3, z + 9) }, g);
    mk("path", { class: "nf lo", d: seg(P(wx + 7, Y, z + 3), P(wx + 7, Y, z + 9)) + seg(P(X, wy + 6.5, z + 3), P(X, wy + 6.5, z + 9)) }, g);
    floors.push({ k, z, bx, by, s: tween(REST[k]), last: NaN });
  }
  // low to high: a balcony is only ever hidden by the one above it
  for (const f of floors) {
    f.l = solid(g); f.r = solid(g);
    f.lip = mk("path", { class: "nf lo" }, g);
  }
  function draw(f, s) {
    const { z, bx, by } = f, b = Math.min(1.3, s * 0.35);
    const [a, ai] = rings(bx, Y, bx + 21, Y + s, 1, b), [c, ci] = rings(X, by, X + s, by + 19, 1, b);
    put(f.l, prism(P, front, a, ai, z, z + 4.6));
    put(f.r, prism(P, front, c, ci, z, z + 4.6));
    f.lip.setAttribute("d", seg(P(bx + 1, Y + s, z + 1.3), P(bx + 20, Y + s, z + 1.3)) + seg(P(X + s, by + 1, z + 1.3), P(X + s, by + 18, z + 1.3)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of floors) {
      const s = tval(f.s, now);
      if (s !== f.last) { draw(f, s); f.last = s; }
      if (!tdone(f.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const [cx, cy] = P(X, Y, 0);
  function hit([sx, sy]) {
    const dx = Math.abs(sx - cx), z = (cy - dx / 2 - sy) / kz;
    if (dx > 92 || z < ZF - 6 || z > H + 12) return -1;
    return Math.max(0, Math.min(N - 1, Math.floor((z - ZF) / F)));
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const f of floors) {
      const d = Math.abs(f.k - a), on = f.k === (a < 0 ? FAV : a);
      tset(f.s, a < 0 ? REST[f.k] : REACH[Math.min(4, d)], now, from < 0 ? 0 : Math.abs(f.k - from) * stag);
      f.l.sil.classList.toggle("hi", on);
      f.r.sil.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : "floor " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "apartmenttower",
  means: "An eight-storey block of flats: the balconies slide out on the storey under the pointer, and less on the storeys around it.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[160, 89], [240, 130], [160, 178], null],
  mount,
});
