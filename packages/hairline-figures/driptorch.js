/**
 * Drip torch: a fuel canister with a side handle and a looped spout ending in
 * a wick. The pointer is how far the torch is tipped: the canister rolls on
 * its base rim, and past halfway fuel drips from the wick in a falling line of
 * drops. At rest it stands nearly upright, the wick bright. The slider is how
 * quickly it follows.
 *
 * The pattern: one continuous angle on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, rings, prism, facing, unproj, rad, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const RB = 12, HB = 34, MAX = 72, REST = 10, ND = 4;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disk(P, c, d, r, n = 16) {
  d = nrm(d);
  let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = cross(d, [1, 0, 0]);
  u = nrm(u); const v = cross(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}
const rod = (P, a, b, r, n = 16) => poly(hull(disk(P, a, sub(b, a), r, n).concat(disk(P, b, sub(b, a), r, n))));
// tip a local point about the base rim at (RB, 0, 0), toward +x
const tilt = (p, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - RB; return [RB + x * c + p[2] * s, p[1], -x * s + p[2] * c]; };
const SPOUT = [[4, 0, HB], [4, 0, 44], [8, 0, 50]], LOOP = [12, 0, 50], WICK = [30, 0, 50];
const flow = (deg) => clamp((deg - 34) / 34, 0, 1);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  const ext = [[-40, -20, 0], [40, 20, 0], [-20, 0, 58], [60, 0, 0]];
  for (const deg of [0, MAX]) for (const p of [WICK, [-18, 0, 30], [-RB, 0, HB], LOOP]) ext.push(tilt(p, rad(deg)));
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf dash", d: poly(disk(P, [RB, 0, 0], [0, 0, 1], 30, 40)) }, g);
  const handle = mk("path", { class: "nf sil" }, g), body = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  const spout = mk("path", { class: "sil" }, g), loop = mk("path", { class: "nf sil" }, g), tube = mk("path", { class: "sil" }, g);
  const drops = Array.from({ length: ND }, () => mk("circle", { class: "dot m", r: 1.6 }, g));
  const wick = mk("circle", { class: "dot", r: 2.6 }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const a = rad(sp.x), T = (p) => tilt(p, a);
    body.setAttribute("d", rod(P, T([0, 0, 0]), T([0, 0, HB]), RB, 32));
    cap.setAttribute("d", poly(disk(P, T([0, 0, HB]), sub(T([0, 0, HB]), T([0, 0, 0])), RB - 2.5, 28)));
    handle.setAttribute("d", open([[-RB, 0, 28], [-19, 0, 25], [-19, 0, 10], [-RB, 0, 7]].map((p) => P(...T(p)))));
    spout.setAttribute("d", SPOUT.slice(1).map((p, i) => rod(P, T(SPOUT[i]), T(p), 1.8, 10)).join(""));
    loop.setAttribute("d", poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(...T([LOOP[0] + 4 * Math.cos(t), 0, LOOP[2] + 4 * Math.sin(t)])); })));
    tube.setAttribute("d", rod(P, T([16, 0, 50]), T(WICK), 1.6, 10));
    const w = T(WICK), f = flow(sp.x);
    place(wick, P(...w));
    drops.forEach((el, k) => place(el, P(w[0], 0, w[2] - (k + 1) * f * (w[2] - 1) / ND)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : Math.round(flow(over) * 40) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 60 || x < -70 || x > 90 ? null : lerp(0, MAX, clamp((x + 20) / 70, 0, 1));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "driptorch",
  means: "A drip torch: the pointer tips the canister on its rim, and past halfway burning fuel drips from the wick.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[101, 201], [229, 265], [264, 283], null],
  mount,
});
