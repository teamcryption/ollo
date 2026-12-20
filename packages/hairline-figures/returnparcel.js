/**
 * Product return: a small house and a shop with a scalloped awning stand at
 * two ends of one slab, and a belt loops past both front doors. A parcel and
 * two lesser ones ride it. The pointer picks a place on the loop and the
 * parcel takes the shorter way round to it, the slats and the others moving
 * with it. At rest it waits between the two, bright. The slider is how
 * quickly the belt follows.
 *
 * The pattern: a continuous value on a spring, wrapped round a loop; the hit
 * is the belt's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, mk, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const A = 36, E = 108, CY = 69, R = 22, BW = 9, BZ = 6, ST = E - A, ARC = Math.PI * R, L = 2 * (ST + ARC), REST = 50, SLATS = 30;

/** The loop's middle line: along the near side to the left, round, back along the far side. */
function at(s) {
  s = ((s % L) + L) % L;
  if (s < ST) return [E - s, CY + R, Math.PI];
  if (s < ST + ARC) { const t = Math.PI / 2 + (s - ST) / R; return [A + R * Math.cos(t), CY + R * Math.sin(t), t + Math.PI / 2]; }
  if (s < 2 * ST + ARC) return [A + s - ST - ARC, CY - R, 0];
  const t = -Math.PI / 2 + (s - 2 * ST - ARC) / R;
  return [E + R * Math.cos(t), CY + R * Math.sin(t), t + Math.PI / 2];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-2, 0, -5], [146, 104, -5], [146, 0, -5], [-2, 104, -5], [22, 4, 46], [114, 4, 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const pts = (a) => a.map((p) => P(...p)), path = (cls, d) => mk("path", { class: cls, d }, g);
  const onY = (x0, x1, z0, z1, y) => poly(pts([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]));
  const onX = (y0, y1, z0, z1, x) => poly(pts([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]));
  box(-2, 0, 146, 104, -5, 0, 8, 1.6);

  // the house: gable to the belt, one roof slope showing, a chimney on it
  const hx0 = 8, hx1 = 36, hy = 28, xm = 22, zw = 20, zr = 35;
  path("sil", poly(hull(pts([[hx0, 5, 0], [hx1, 5, 0], [hx1, hy, 0], [hx0, hy, 0], [hx0, 5, zw], [hx1, 5, zw], [hx1, hy, zw], [hx0, hy, zw], [xm, hy, zr], [xm, 5, zr]]))));
  path("sil", poly(pts([[xm, hy + 3, zr + 1], [xm, hy + 3, zr + 3.4], [hx0 - 4, hy + 3, zw - 1.4], [hx0 - 4, hy + 3, zw - 3.8]])));
  path("sil", poly(hull(pts([[xm, 3, zr + 3.4], [xm, hy + 3, zr + 3.4], [hx1 + 4, hy + 3, zw - 1.4], [hx1 + 4, 3, zw - 1.4], [hx1 + 4, 3, zw - 3.8], [hx1 + 4, hy + 3, zw - 3.8], [xm, hy + 3, zr + 1]]))));
  path("nf lo", open(pts([[xm + 1, hy + 1.5, zr + 2], [hx1 + 2.6, hy + 1.5, zw - 1], [hx1 + 2.6, 4, zw - 1]])));
  box(26, 9, 32, 15, 28, 43, 1, 0.8);
  path("nf", onY(18, 26, 0, 15, hy));
  path("nf lo", onY(19.5, 24.5, 20, 25, hy) + onX(10, 22, 7, 14, hx1) + seg(P(hx1, 16, 7), P(hx1, 16, 14)));

  // a round tree between them
  path("nf sil", seg(P(64, 18, 0), P(64, 18, 12)));
  const c = P(64, 18, 20);
  path("sil", poly(circ(17, 40).map((q) => [c[0] + q.u, c[1] + q.v])));
  path("nf lo", open(circ(13, 40).slice(1, 10).map((q) => [c[0] + q.u, c[1] - q.v])));

  // the shop: flat roof behind a parapet, a scalloped awning over window and door
  box(90, 4, 138, 28, 0, 33, 1.6, 2.4);
  path("nf", onY(94, 117, 5, 17, 28) + onY(122, 133, 0, 18, 28));
  path("nf lo", onX(10, 22, 9, 22, 138));
  const n = 6, w = 46 / n, lip = [];
  for (let k = 0; k < n; k++) for (let j = 0; j <= 6; j++) lip.push([91 + (k + j / 6) * w, 35, 18 - 2.8 * Math.sin((j / 6) * Math.PI)]);
  path("sil", poly(pts([[91, 28, 27], ...lip, [137, 28, 27]])));
  let bars = "";
  for (let k = 1; k < n; k++) bars += seg(P(91 + k * w, 28, 27), P(91 + k * w, 35, 18));
  path("nf lo", bars);

  // the belt: a stadium with a hole, its slats moving with the parcels
  const stad = (r) => rrect(A - r, CY - r, E + r, CY + r, r, 18), ring = (r, z) => stad(r).map((q) => P(q.u, q.v, z));
  put(solid(g), prism(P, front, stad(R + BW), stad(R + BW - 1.6), 0, BZ));
  path("", poly(ring(R - BW, BZ)));
  path("nf lo", poly(ring(R - BW + 1.6, BZ)));
  const slats = mk("path", { class: "nf lo" }, g);
  const load = [[19.5, 13, 0], [14, 9, L * 0.34], [14, 12, L * 0.68]].map(([w0, h, off], k) => {
    const el = solid(g), tape = mk("path", { class: "nf lo" }, el.g);
    return { k, w: w0, h, off, el, tape, d: 0 };
  });
  load[0].el.sil.classList.add("hi");

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, painted = "";
  const turn = (r, x, y, a) => r.map((q) => ({ u: x + q.u * Math.cos(a) - q.v * Math.sin(a), v: y + q.u * Math.sin(a) + q.v * Math.cos(a), nu: q.nu * Math.cos(a) - q.nv * Math.sin(a), nv: q.nu * Math.sin(a) + q.nv * Math.cos(a) }));
  function draw(v) {
    if (v === last) return;
    last = v;
    let d = "";
    for (let i = 0; i < SLATS; i++) {
      const [x, y, a] = at(v + (i / SLATS) * L), nx = -Math.sin(a), ny = Math.cos(a), h = BW - 2.6;
      d += seg(P(x - nx * h, y - ny * h, BZ), P(x + nx * h, y + ny * h, BZ));
    }
    slats.setAttribute("d", d);
    for (const p of load) {
      const [x, y, a] = at(v + p.off), h = p.w / 2, z = BZ + p.h;
      p.d = x + y;
      put(p.el, prism(P, front, turn(rrect(-h, -h, h, h, 1.6, 4), x, y, a), turn(rrect(-h + 1.1, -h + 1.1, h - 1.1, h - 1.1, 1, 4), x, y, a), BZ, z));
      const q = (u, t) => P(x + u * Math.cos(a) - t * Math.sin(a), y + u * Math.sin(a) + t * Math.cos(a), z);
      p.tape.setAttribute("d", seg(q(-1.6, -h + 1.2), q(-1.6, h - 1.2)) + seg(q(1.6, -h + 1.2), q(1.6, h - 1.2)));
    }
    const order = load.slice().sort((a, b) => a.d - b.d), key = order.map((p) => p.k).join();
    if (key !== painted) { painted = key; for (const p of order) g.appendChild(p.el.g); }
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let to = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], BZ + 4);
      let bd = 34;
      for (let i = 0; i < 180; i++) { const q = at((i / 180) * L), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; to = (i / 180) * L; } }
    }
    const goal = to ?? REST;
    s.t += ((((goal - s.t) % L) + L * 1.5) % L) - L / 2;
    read.textContent = to === null ? "rest" : Math.round(to) + " m";
    B.wake();
  }
  draw(REST); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "returnparcel",
  means: "A belt loops between a house and a shop: the returned parcel rides the shorter way round to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 189], [109, 145], [250, 216], null],
  mount,
});
