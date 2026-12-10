/**
 * Gob feeder: a refractory bowl held out on an arm from a column, a plunger
 * standing in it and a pair of shear blades under its orifice. The nearer the
 * pointer to the bowl, the further the plunger drops, the longer the molten
 * gob hangs and the closer the blades come to snipping it; all on one spring.
 * At rest a small gob hangs from the orifice, bright.
 *
 * The pattern: a continuous aim (one spring on the stroke), hit on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 52, BT = 72, BR = 18, PT = 104, REST = 0.25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-64, -30, 0], [30, 30, 0], [30, -30, 0], [-64, 30, 0], [0, 0, PT + 8], [-52, 0, BT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-64, -30, 30, 30, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const [cr, ci] = rings(-58, -6, -46, 6, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, 6, BT + 6));
  const [ar, ai] = rings(-48, -5, -12, 5, 2.5, 1);
  put(solid(g), prism(P, front, ar, ai, BT - 4, BT + 2));
  const gob = mk("path", { class: "sil hi" }, g);
  const blades = [solid(g), solid(g)];
  put(solid(g), prism(P, front, circ(BR, 48), circ(BR - 2, 48), BZ + 6, BT));
  put(solid(g), prism(P, front, circ(8, 32), circ(6.6, 32), BZ, BZ + 6));
  const plunger = solid(g);
  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (Math.abs(s.x - last) < 1e-4) return;
    last = s.x;
    const p = clamp(s.x, 0, 1.05), L = 6 + 18 * p, R = 3.5 + 3 * p, pts = [];
    for (const [rr, z] of [[3, BZ], [R * 0.8, BZ - L * 0.45], [R, BZ - L + R], [R * 0.6, BZ - L]]) pts.push(...ringAt(P, circ(rr, 24), z));
    gob.setAttribute("d", poly(hull(pts)));
    const gap = 4 + 22 * (1 - p), zb = BZ - 4;
    blades.forEach((b, k) => {
      const sg = k ? 1 : -1, x0 = sg * gap, x1 = sg * (gap + 26), [r, i] = rings(Math.min(x0, x1), -4, Math.max(x0, x1), 4, 1.5, 0.6);
      put(b, prism(P, front, r, i, zb - 1.5, zb));
    });
    put(plunger, prism(P, front, circ(5, 24), circ(3.8, 24), BT, PT - 26 * p));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(d) {
    s.t = d === null ? REST : clamp(1 - (d - 8) / 50, 0, 1);
    read.textContent = d === null ? "rest" : Math.round(150 + 650 * s.t) + " g";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y); retarget(d < 64 ? d : null); },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gobfeeder",
  means: "A glass gob feeder: the nearer the pointer, the further the plunger drops and the longer the molten gob before the shears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 215], [225, 240], [225, 252], null],
  mount,
});
