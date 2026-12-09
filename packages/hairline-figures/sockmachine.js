/**
 * Sock knitting machine: a cast iron circular knitting machine on a bracket
 * clamped to a table edge, a cam ring round its needle cylinder, a crank on
 * the ring and a yarn mast leaning over the top. The knitted tube hangs from
 * the cylinder past the table edge. The pointer is how far down the tube has
 * grown: it lengthens toward the pointer, row by row, and the crank turns
 * with every row. At rest a short tube hangs, bright. The slider is how
 * quickly the knitting follows (a stiffer or softer spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 8, TZ = 36, TR = 9, LMIN = 8, LMAX = 52, LREST = 12, ROW = 2;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, x, y) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-62, -26, 30], [-62, 26, 30], [-14, 26, 30], [CX + 34, 0, 64], [CX, 34, 64], [CX, 0, TZ - LMAX], [-34, 0, 98], [CX, 0, 98]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const lay = (d, parent = g) => put(solid(parent), d);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent) => { const [o, i] = rings(x0, y0, x1, y1, r, b); lay(prism(P, front, o, i, z0, z1), parent); };

  // the clamp's lower jaw and thumbscrew, under the table; the table edge; the clamp's upright in front of it
  box(-30, -6, -12, 6, 2, 0.8, 20, 24);
  lay(prism(P, front, disc(-22, 0, 1.6, 16), null, 10, 20));
  box(-23, -7, -21, 7, 1, 0, 9, 11);
  box(-62, -26, -14, 26, 3, 1.4, 30, 36);
  box(-14, -6, -9, 6, 1.6, 0.8, 20, 36);

  // the knitted tube, hanging from the cylinder: a silhouette and a dim course every few rows
  const tube = solid(g), tring = disc(CX, 0, TR);
  tube.sil.classList.add("hi");
  // the bracket over the table and round the cylinder, then the mast standing on it
  const [bo, bi] = rings(-44, -12, CX + 16, 12, 12, 1.4);
  lay(prism(P, front, bo, bi, TZ, TZ + 4));
  lay(prism(P, front, disc(-34, 0, 2), null, TZ + 4, 96));
  box(-36, -1.6, CX + 2, 1.6, 1.6, 0.6, 94, 97.5);
  lay(prism(P, front, disc(CX, 0, 3.2, 20), disc(CX, 0, 1.8, 20), 92, 94));
  // the cylinder: a skirt, the cam ring, the needle cylinder with its slots
  lay(prism(P, front, disc(CX, 0, 13), disc(CX, 0, 11.8), TZ + 4, TZ + 8));
  lay(prism(P, front, disc(CX, 0, 18, 40), disc(CX, 0, 16.6, 40), TZ + 8, TZ + 16));
  const back = mk("g", {}, g), top = solid(g), fore = mk("g", {}, g);
  put(top, prism(P, front, disc(CX, 0, 12), disc(CX, 0, 10.6), TZ + 16, TZ + 24));
  const slots = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; slots.push(P(CX + 11.2 * Math.cos(a), 11.2 * Math.sin(a), TZ + 24), P(CX + 8.8 * Math.cos(a), 8.8 * Math.sin(a), TZ + 24)); }
  mk("path", { class: "nf lo", d: slots.reduce((s, p, i) => (i % 2 ? s + "L" + p.join(",") : s + "M" + p.join(",")), "") }, top.g);
  mk("path", { class: "nf lo", d: open([P(CX, 0, 92), P(CX, 0, TZ + 24)]) }, g);
  const arm = solid(g), knob = solid(g);
  const armRing = rrectArm(), knobRing = disc(0, 0, 2.6, 16);

  function rrectArm() { const [o, i] = rings(13, -2.2, 32, 2.2, 2, 0.7); return [o, i]; }
  let drawn = NaN;
  function draw(L) {
    if (Math.abs(L - drawn) < 1e-3) return;
    drawn = L;
    const z1 = TZ - L;
    tube.sil.setAttribute("d", poly(hull(ringAt(P, tring, TZ).concat(ringAt(P, tring, z1)))));
    let rows = "";
    for (let z = TZ - 6; z > z1 + 1; z -= 6) rows += open(ringAt(P, run(tring, front), z));
    tube.cr.setAttribute("d", rows + open(ringAt(P, run(tring, front), z1 + 1)));
    const a = 0.6 + L * 0.22, near = Math.cos(a) + Math.sin(a) > 0;
    (near ? fore : back).append(arm.g, knob.g);
    put(arm, prism(P, front, turn(armRing[0], a, CX, 0), turn(armRing[1], a, CX, 0), TZ + 16, TZ + 19));
    put(knob, prism(P, front, turn(knobRing, 0, CX + 30 * Math.cos(a), 30 * Math.sin(a)), null, TZ + 19, TZ + 29));
  }
  const sp = spring(LREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height on the screen, measured from the cylinder's mouth; it never moves
  const [mx, my] = P(CX, 0, TZ), zpx = my - P(CX, 0, TZ + 1)[1];
  function aim(p) {
    const on = p && Math.abs(p[0] - mx) < 120;
    sp.t = on ? clamp((p[1] - my) / zpx, LMIN, LMAX) : LREST;
    read.textContent = on ? Math.round(sp.t / ROW) + " rows" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sockmachine",
  means: "A sock knitting machine clamped to a table: the knitted tube grows down toward the pointer and the crank turns with it.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[248, 232], [250, 300], [246, 262], null],
  mount,
});
