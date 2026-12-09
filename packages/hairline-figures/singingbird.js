/**
 * Singing bird box: a small rounded casket with a lid hinged along its back
 * edge and an oval opening under it. The nearer the pointer comes to the box,
 * the further the lid swings open on a spring, and past half-way a little
 * bird rises out of the opening on its perch. At rest the lid stands ajar,
 * bright, the bird hidden. The slider is the spring's stiffness.
 *
 * The pattern: a continuous reach (terrain's falloff, on one opening); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, circ, hull, lerp, poly, open, prism, proj, rad, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 32, DP = 22, H = 28, LT = 2.4, A0 = 16, A1 = 108, REST = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const LD = 2 * DP;
  fit(C, [[-W, -DP, 0], [W, DP, 0], [W, -DP, 0], [-W, DP, 0], [-W, -DP + LD * Math.cos(rad(A1)), H + LD], [W, -DP, H + LD], [0, 0, H + 30]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-W, -DP, W, DP, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { class: "lo", d: poly(ringAt(P, rrect(-W + 9, -DP + 7, W - 9, DP - 7, 7, 6), H)) }, g);
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const perch = mk("path", { class: "nf lo" }, g), bird = mk("path", { class: "sil" }, g), wing = mk("path", { class: "nf lo" }, g);
  const eye = mk("circle", { class: "dot m", r: 1.3 }, g);
  const lring = rrect(-W, 0, W, LD, 6, 4), linner = rrect(-W + 1.8, 1.8, W - 1.8, LD - 1.8, 4.2, 4);
  const o = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (o.x === last) return;
    last = o.x;
    const a = rad(lerp(A0, A1, clamp(o.x, 0, 1))), ca = Math.cos(a), sa = Math.sin(a);
    const lp = (q, t) => P(q.u, -DP + q.v * ca - sa * t, H + q.v * sa + ca * t);
    const lo = lring.map((q) => lp(q, 0)), hiR = lring.map((q) => lp(q, LT));
    put(lid, { sil: poly(hull(lo.concat(hiR))), crease: poly(linner.map((q) => lp(q, LT))) });
    const s = clamp((o.x - 0.45) / 0.5, 0, 1);
    if (s <= 0) { for (const el of [perch, bird, wing]) el.setAttribute("d", ""); eye.setAttribute("r", 0); return; }
    const k = 0.35 + 0.65 * s, zb = H + 7 * k + 10 * s;
    const blob = (x, z, r) => circ(r * k, 14).map((q) => P(x * k + q.u, q.v * 0.6, zb + z * k)).concat(circ(r * k, 14).map((q) => P(x * k + q.u * 0.7, 0, zb + z * k + q.v)));
    const pts = [...blob(0, 0, 8), ...blob(7, 7, 4.5), [...P(-15 * k, 0, zb + 5 * k)], [...P(15 * k, 0, zb + 8 * k)]];
    perch.setAttribute("d", seg(P(0, 0, H), P(0, 0, zb - 5 * k)));
    bird.setAttribute("d", poly(hull(pts)));
    wing.setAttribute("d", open([P(-6 * k, 0, zb + 3 * k), P(-1 * k, 0, zb - 1 * k), P(5 * k, 0, zb + 1 * k)]));
    const e = P(8 * k, 0, zb + 9 * k);
    eye.setAttribute("cx", e[0]); eye.setAttribute("cy", e[1]); eye.setAttribute("r", 1.3);
  }

  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(); return m; });
  bag.add(B.unregister);

  function reach(t) {
    o.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round(lerp(A0, A1, t))}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), d = Math.hypot(Math.max(Math.abs(x) - W, 0), Math.max(Math.abs(y) - DP, 0));
      reach(d > 60 ? null : clamp(1 - d / 45, 0, 1));
    },
    leave: () => reach(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  reach(null);
  return {
    set: (v) => { o.k = 100 * v; o.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "singingbird",
  means: "A singing bird box: the nearer the pointer, the wider the lid opens, and a little bird rises out on its perch.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[251, 260], [200, 194], [215, 150], null],
  mount,
});
