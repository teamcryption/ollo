/**
 * CT scanner: the tall ring gantry on its plinth, a round bore through its
 * face with a lip inside, and the patient couch in front, a pedestal with a
 * long table top and a head pillow. The pointer's place along the couch sets
 * how far the table slides into the bore, on a spring; the part inside is
 * hidden by the gantry. At rest the table waits at the mouth and the bore's
 * rim is the bright mark. The slider is how deep the table can go.
 *
 * The pattern: a continuous input (terrain's spring) on one axis; the hit is
 * on the table top's plane at rest, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const G1 = 14, BZ = 40, BR = 21, TZ = 25, L = 62, REST = G1 + 4, OUTX = G1 + 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-2, -38, 0], [OUTX + L, -38, 0], [OUTX + L, 38, 0], [-2, 38, 0], [-2, -38, 76], [14, 38, 76]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, par = g) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const onFace = (R) => { const pts = []; for (let k = 0; k < 48; k++) { const t = (k / 48) * Math.PI * 2; pts.push(P(G1, R * Math.cos(t), BZ + R * Math.sin(t))); } return poly(pts); };

  blk(-2, -38, G1 + 3, 38, 0, 4, 2, 1);
  blk(0, -36, G1, 36, 4, 76, 12, 1.8);
  mk("path", { d: onFace(BR - 3.5), class: "nf lo" }, g);
  const rim = mk("path", { d: onFace(BR), class: "nf sil" }, g);
  mk("path", { d: onFace(BR + 6), class: "nf lo" }, g);
  blk(48, -9, 78, 9, 0, 3, 2, 1);
  blk(52, -6, 74, 6, 3, TZ - 3, 2, 0.8);
  const top = solid(g), pillow = solid(g), rail = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let drawn = NaN;
  function draw(x0) {
    if (Math.abs(x0 - drawn) < 1e-3) return;
    drawn = x0;
    const a0 = Math.max(x0, G1 + 0.2);
    let [r, i] = rings(a0, -10, x0 + L, 10, x0 < G1 ? 0.4 : 3, 0.9);
    put(top, prism(P, front, r, i, TZ - 3, TZ));
    const p0 = Math.max(x0 + 3, G1 + 0.2), p1 = x0 + 15;
    if (p1 - p0 > 2) { [r, i] = rings(p0, -7, p1, 7, Math.min(3, (p1 - p0) / 2.2), 0.7); put(pillow, prism(P, front, r, i, TZ, TZ + 3.5)); } else put(pillow, { sil: "", crease: "" });
    rail.setAttribute("d", open([P(a0 + 1, 10, TZ - 1.5), P(x0 + L - 2, 10, TZ - 1.5)]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let on = null;
  function set(x) {
    const inside = x !== null;
    if (inside !== on) {
      on = inside;
      rim.classList.toggle("hi", !inside);
      top.sil.classList.toggle("hi", inside);
    }
    const lo = G1 - 38 * depth;
    sp.t = inside ? clamp(x - 30, lo, OUTX) : REST;
    read.textContent = inside ? `${Math.round((OUTX - sp.t) * 1.5)} cm` : "rest";
    B.wake();
  }
  /** The pointer on the table top's plane; the couch strip in front of the gantry. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    return x > G1 - 4 && x < OUTX + L && Math.abs(y) < 22 ? x : null;
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "ctscanner",
  means: "A CT scanner: the couch's table slides into the ring gantry's bore as far as the pointer's place along it.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.7, 1],
  tour: [[250, 215], [161, 172], [205, 195], null],
  mount,
});
