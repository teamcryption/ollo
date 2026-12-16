/**
 * Wattmeter: a bench wattmeter, a low rounded case with a scale on its lid,
 * a mirror strip in an arc under the ticks so the needle can be read without
 * parallax, a pivot near the front and two binding posts. The pointer's place
 * across the case is the load: the needle sweeps to it on a spring, bright,
 * and the read-out gives the watts. At rest the needle sits a third up the
 * scale. The slider is the spring's stiffness (a damped or a lively movement).
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's screen x against the case's fixed centre.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, rrect, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 32, BY = 24, BZ = 16, PY = 15, A = 52, REST = -20, FULL = 1000;
const at = (r, deg, z = BZ) => { const a = deg * Math.PI / 180; return [r * Math.sin(a), PY - r * Math.cos(a), z]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, BZ], [-BX, BY, BZ + 6]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the case, and the glass's frame on its lid
  const [cr, ci] = rings(-BX, -BY, BX, BY, 7, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, BZ));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-BX + 4, -BY + 4, BX - 4, BY - 4, 5, 6), BZ)) }, g);

  // the scale: a mirror strip between two arcs, ticks outside it, longer every fifth
  const arc = (r) => { const pts = []; for (let d = -A; d <= A; d += 4) pts.push(P(...at(r, d))); return pts; };
  mk("path", { class: "nf lo", d: open(arc(23)) + open(arc(25.5)) + seg(P(...at(23, -A)), P(...at(25.5, -A))) + seg(P(...at(23, A)), P(...at(25.5, A))) }, g);
  let ticks = "";
  for (let i = 0; i <= 20; i++) { const d = -A + (i * 2 * A) / 20; ticks += seg(P(...at(26.5, d)), P(...at(i % 5 ? 28 : 30, d))); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, circ(2.4, 20).map((q) => ({ ...q, v: q.v + PY })), circ(1.4, 20).map((q) => ({ ...q, v: q.v + PY })), BZ, BZ + 1.6));

  // two binding posts on the front corners
  for (const x of [-BX + 8, BX - 8]) {
    const ring = circ(2.8, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + BY - 8 })), inner = circ(1.6, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + BY - 8 }));
    put(solid(g), prism(P, front, ring, inner, BZ, BZ + 5));
  }

  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(d) {
    const v = Math.round(d * 20) / 20;
    if (v === last) return;
    last = v;
    needle.setAttribute("d", seg(P(...at(-3, v, BZ + 1.6)), P(...at(28.5, v, BZ + 1.6))));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, BZ / 2), W = 120;
  function setLoad(p) {
    const over = !!p && Math.abs(p[0] - mid[0]) < W + 50 && Math.abs(p[1] - mid[1]) < 140;
    const d = over ? clamp((p[0] - mid[0]) / W, -1, 1) * A : REST;
    ang.t = d;
    read.textContent = over ? Math.round(((d + A) / (2 * A)) * FULL) + " W" : "rest";
    B.wake();
  }
  setLoad(null);
  draw(ang.x);
  bag.add(pointer(stage, { move: (p) => setLoad(p), leave: () => setLoad(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wattmeter",
  means: "A bench wattmeter: the needle sweeps across the mirror scale to the pointer's place along the case, and the watts are read out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 170], [200, 170], [290, 170], null],
  mount,
});
