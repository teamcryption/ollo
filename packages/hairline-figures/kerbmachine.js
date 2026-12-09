/**
 * Kerb machine: a slipform kerb extruder, a low body on a skid with a
 * tapered hopper on top, pushing a chamfered kerb out of its front. The
 * pointer along the run in front of it is where the kerb should reach: the
 * kerb extrudes to it and the concrete heaps up in the hopper with it. At
 * rest a short length is out, its kerb bright. The slider is the reach.
 *
 * The pattern: a continuous answer on one spring, hit on the ground plane.
 */
const {
  Cam, fit, facing, fillet, hull, poly, prism, proj, rings, ringAt, rrect, run, open, circ, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 24, KMIN = 6, KMAX = 70, HX = -20, HY = 6;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-36, -8, 0], [KMAX, 18, 0], [KMAX, -8, 0], [-36, 18, 0], [HX, HY, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the line the kerb is laid along
  mk("path", { class: "nf dash", d: poly([P(0, 2, 0), P(KMAX, 2, 0), P(KMAX, 13, 0), P(0, 13, 0)]) }, g);
  const [sr, si] = rings(-36, -8, 2, 18, 4, 1.4);
  put(solid(g), prism(P, front, sr, si, 0, 4));
  const [br, bi] = rings(-32, -5, 0, 15, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 4, 22));
  const foot = rrect(HX - 7, HY - 6, HX + 7, HY + 6, 3, 4), top = rrect(HX - 11, HY - 10, HX + 11, HY + 10, 5, 4);
  const inner = rrect(HX - 9.6, HY - 8.6, HX + 9.6, HY + 8.6, 4, 4);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, 22).concat(ringAt(P, top, 36)))), crease: open(ringAt(P, run(inner, front), 36)) });
  const heap = mk("path", { class: "nf" }, g);
  const kerb = solid(g);
  kerb.sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN;

  // the kerb's section in y–z: a chamfered face toward the road
  const sec = fillet([[2, 0], [13, 0], [13, 6], [9.5, 10], [2, 10]], [0.6, 0.6, 1.5, 1.5, 0.8], 4);
  function draw(len) {
    if (len === last) return;
    last = len;
    const near = sec.map(([y, z]) => P(len, y, z)), far = sec.map(([y, z]) => P(0, y, z));
    put(kerb, { sil: poly(hull(near.concat(far))), crease: poly(near) });
    const f = clamp(len / KMAX, 0, 1), pts = [];
    for (const [r, z] of [[9, 0], [7, 2 + 4 * f], [4, 4 + 6 * f], [1.5, 5 + 7 * f]]) pts.push(...ringAt(P, disc(HX, HY, r), 35 + z));
    heap.setAttribute("d", poly(hull(pts)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -36 || x > KMAX + 8 || y < -14 || y > 26) return -1;
    return clamp(x, KMIN, KMIN + (KMAX - KMIN) * reach);
  }
  function setT(len) {
    sp.t = len < 0 ? REST : len;
    read.textContent = len < 0 ? "rest" : (sp.t / 20).toFixed(1) + " m";
    B.wake();
  }
  setT(-1);
  bag.add(pointer(stage, { move: (p) => setT(hit(p)), leave: () => setT(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "kerbmachine",
  means: "A kerb extruder: the kerb extrudes forward to the pointer and the concrete heaps up in its hopper as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[104, 163], [255, 235], [288, 255], null],
  mount,
});
