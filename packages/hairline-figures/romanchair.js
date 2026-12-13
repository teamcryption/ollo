/**
 * Roman chair: a floor beam on two cross feet, a short rear post carrying a
 * pair of ankle rollers, and a tall front post with a hip pad on a pivot.
 * The pointer is where the body leans: the hip pad tilts on its pivot, the
 * end nearer the pointer dipping, and the read-out gives the angle. At rest
 * the pad leans back a little and the upper roller is bright. The slider is
 * how far the pad may tilt.
 *
 * The pattern: a continuous lean (a spring on one angle); the hit is on the
 * pad's rest plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, prism, proj, facing, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 24, PZ = 48, RX = -26, REST = 8, PL = 15, PW = 11, PT = 5;
const V = [Math.SQRT1_2 * 0.866, Math.SQRT1_2 * 0.866, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-40, -17, 0], [40, 17, 0], [40, -17, 0], [-40, 17, 0], [FX - 15, 0, PZ + 14], [FX + 15, 0, PZ + 14], [RX, 0, 46]], 200, 170);
  const P = proj(C), front = facing(C), S = C.S;
  const g = mk("g", {}, svg);
  for (const x of [-35, 35]) { const [r, i] = rings(x - 3.5, -17, x + 3.5, 17, 2.5, 1); put(solid(g), prism(P, front, r, i, 0, 4)); }
  { const [r, i] = rings(-38, -3, 38, 3, 2, 1); put(solid(g), prism(P, front, r, i, 4, 8)); }
  { const [r, i] = rings(RX - 2.5, -2.5, RX + 2.5, 2.5, 1.2, 0.7); put(solid(g), prism(P, front, r, i, 8, 44)); }
  const ring = (c, rr) => { const o = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; o.push([c[0] + rr * Math.cos(t), c[1] + rr * Math.sin(t)]); } return o; };
  const roller = (z) => {
    const p = mk("path", { class: "sil", d: poly(hull(ring(P(RX, -11, z), 3.4 * S).concat(ring(P(RX, 11, z), 3.4 * S)))) }, g);
    mk("path", { class: "nf lo", d: poly(circ(3.4, 20).map((q) => P(RX + q.u, 11, z + q.v))) }, g);
    return p;
  };
  roller(34);
  const top = roller(44);
  { const [r, i] = rings(FX - 3, -3, FX + 3, 3, 1.4, 0.8); put(solid(g), prism(P, front, r, i, 8, PZ - 4)); }
  { const [r, i] = rings(FX - 5, -6, FX + 5, 6, 2, 0.9); put(solid(g), prism(P, front, r, i, PZ - 5, PZ - 1.5)); }
  const pad = solid(g);
  const outer = rrect(-PL, -PW, PL, PW, 4), inner = rrect(-PL + 1.3, -PW + 1.3, PL - 1.3, PW - 1.3, 2.7);
  const sp = spring(REST, { k: 100, c: 18 });
  let last = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-3) return;
    last = a;
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    const W = (q, h) => P(FX + q.u * c - h * s, q.v, PZ + q.u * s + h * c);
    pad.sil.setAttribute("d", poly(hull(outer.map((q) => W(q, 0)).concat(outer.map((q) => W(q, PT))))));
    const fr = inner.map((q) => q.nu * c * V[0] + q.nv * V[1] + q.nu * s * V[2] > 0);
    let k = fr.findIndex((f, i) => f && !fr[(i + fr.length - 1) % fr.length]);
    const run = [];
    for (let i = 0; i < inner.length && k >= 0; i++) { const j = (k + i) % inner.length; if (!fr[j]) break; run.push(W(inner[j], PT)); }
    pad.cr.setAttribute("d", open(run));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    const on = x !== null;
    sp.t = on ? Math.round(clamp((FX - x) / 30, -0.7, 1) * 34 * reach) : REST;
    pad.sil.classList.toggle("hi", on);
    top.classList.toggle("hi", !on);
    read.textContent = on ? sp.t + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], PZ); set(Math.abs(x) > 50 || Math.abs(y) > 34 ? null : x); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "romanchair",
  means: "A Roman chair: the hip pad tilts on its pivot, the end nearer the pointer dipping, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[175, 105], [262, 138], [210, 118], null],
  mount,
});
