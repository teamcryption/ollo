/**
 * Typewriter desk: a desk with a drawer pedestal on the left, two legs on the
 * right, and a hinged leaf at the right end carrying a typewriter. The
 * pointer's nearness to the leaf swings it up out of the desk, from hanging
 * stowed to level with the top. At rest it hangs half raised, bright.
 * The slider is the reach.
 *
 * The pattern: one continuous value on a spring, hit on the ground plane.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, seg, unproj, spring, stepS, clamp, lerp, rad,
  disposer, mk, pointer, put, register, solid, flatDot, place,
} = HL;

const X1 = 110, Y1 = 56, TZ = 60, TH = 4, LEAF = 42, REST = 38;
const VW = [0.6124, 0.6124, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function obox(P, o, U, V, W, ring, inner, w0, w1) {
  const T = (s, w) => P(o[0] + s.u * U[0] + s.v * V[0] + w * W[0], o[1] + s.u * U[1] + s.v * V[1] + w * W[1], o[2] + s.u * U[2] + s.v * V[2] + w * W[2]);
  const top = dot3(W, VW) >= 0 ? w1 : w0, f = (s) => s.nu * dot3(U, VW) + s.nv * dot3(V, VW) > 0;
  return { sil: poly(hull(ring.map((s) => T(s, w0)).concat(ring.map((s) => T(s, w1))))), crease: open(run(inner, f).map((s) => T(s, top))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [X1 + LEAF, Y1, TZ + TH], [X1, Y1, 0], [0, Y1, 0], [X1, 0, TZ + TH + 14], [X1 + 4, Y1, TZ + TH - LEAF]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  // legs at the right end, far to near, then the drawer pedestal
  box(101, 3, 106, 8, 0, TZ, 1.5, 0.6);
  box(2, 2, 40, Y1 - 2, 0, TZ, 2.5, 1.2);
  box(101, Y1 - 8, 106, Y1 - 3, 0, TZ, 1.5, 0.6);
  for (const z of [20, 40]) mk("path", { d: seg(P(5, Y1 - 2, z), P(37, Y1 - 2, z)), class: "nf lo" }, g);
  for (const z of [10, 30, 50]) place(flatDot(g, C, 1.3, "dot off"), P(21, Y1 - 2, z));
  box(0, 0, X1, Y1, TZ, TZ + TH, 3, 1.4);
  // the leaf and its typewriter, in the leaf's own frame
  const leaf = mk("g", {}, g);
  const slab = solid(leaf), body = solid(leaf), platen = solid(leaf);
  slab.sil.classList.add("hi");
  const keys = mk("path", { class: "nf lo" }, leaf);
  const [lr, li] = [rrect(0, 2, LEAF, Y1 - 2, 2, 4), rrect(1.2, 3.2, LEAF - 1.2, Y1 - 3.2, 1, 4)];
  const [br, bi] = [rrect(16, 12, 38, 44, 3, 4), rrect(17.2, 13.2, 36.8, 42.8, 2, 4)];
  const [pr, pi] = [rrect(-3.5, -3.5, 3.5, 3.5, 3.4, 4), rrect(-2.5, -2.5, 2.5, 2.5, 2.4, 4)];
  const th = spring(REST);
  let last = NaN;

  function draw() {
    const t = Math.round(th.x * 10) / 10;
    if (t === last) return;
    last = t;
    const a = rad(t), U = [Math.sin(a), 0, -Math.cos(a)], V = [0, 1, 0], W = [Math.cos(a), 0, Math.sin(a)], o = [X1, 0, TZ + TH];
    put(slab, obox(P, o, U, V, W, lr, li, -3, 0));
    put(body, obox(P, o, U, V, W, br, bi, 0, 7));
    // the platen: a roller across the back of the typewriter
    const po = [o[0] + 19 * U[0] + 10 * W[0], 0, o[2] + 19 * U[2] + 10 * W[2]];
    put(platen, obox(P, po, U, W, V, pr, pi, 8, 48));
    const kp = (u, v) => P(o[0] + u * U[0] + 7.2 * W[0], v, o[2] + u * U[2] + 7.2 * W[2]);
    keys.setAttribute("d", [26, 30, 34].map((u) => seg(kp(u, 16), kp(u, 40))).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], TZ / 2), d = Math.hypot(x - X1 - 10, y - Y1 / 2);
      t = d > reach * 1.6 ? REST : lerp(90, 8, clamp((d - 15) / reach, 0, 1));
    }
    th.t = t;
    read.textContent = p && t !== REST ? `${Math.round(t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "typewriterdesk",
  means: "A typewriter desk: the hinged leaf swings up out of the desk as the pointer nears, carrying its typewriter level.",
  rules: [1, 3, 5, 8],
  range: [60, 110, 160],
  tour: [[283, 162], [318, 155], [250, 190], null],
  mount,
});
