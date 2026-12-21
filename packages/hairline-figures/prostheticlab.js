/**
 * Prosthetic lab: a workbench with drawers, a fitting stand clamped to its
 * back edge and a prosthetic leg hung from the stand: a tapered socket, a
 * round knee joint, a shin pylon and a foot. The pointer's place across the
 * bench bends the knee, from straight at the left end to deep flexion at the
 * right. At rest the knee is a little bent and the knee joint is bright. The
 * slider is how far the knee will bend.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;

const D = Math.PI / 180, S = 2.15, TOP = 33, KZ = 76, SHIN = 30, FOOT = 17, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-46, -24, 0], [46, 24, 0], [-46, 24, 0], [46, -24, 0], [0, -16, 108], [-36, 0, 92], [16, 0, KZ - SHIN - 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (r, cx, cy, z, n = 28) => circ(r, n).map((q) => P(cx + q.u, cy + q.v, z));
  const cyl = (cx, cy, r0, z0, r1, z1, cr) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(ring(r0, cx, cy, z0).concat(ring(r1, cx, cy, z1))))); if (cr) s.cr.setAttribute("d", poly(ring(r1 - cr, cx, cy, z1))); return s; };
  const dsk = (p, r) => { const o = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; o.push([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]); } return o; };
  const cap = (s, A, B, r0, r1 = r0) => s.sil.setAttribute("d", poly(hull(dsk(P(...A), r0 * S * 0.8).concat(dsk(P(...B), r1 * S * 0.8)))));

  // the bench: drawers on the near long face, a top slab
  const body = box(-44, -22, 44, 22, 0, TOP - 3, 3, 1.4);
  const fr = (xa, xb) => poly(fillet([P(xa, 22, 8), P(xb, 22, 8), P(xb, 22, 24), P(xa, 22, 24)], [1.5, 1.5, 1.5, 1.5], 3));
  mk("path", { class: "nf lo", d: fr(-40, -15) + fr(-12, 13) + fr(16, 40) + seg(P(-31, 22, 18), P(-24, 22, 18)) + seg(P(-3, 22, 18), P(4, 22, 18)) + seg(P(25, 22, 18), P(32, 22, 18)) }, body.g);
  box(-46, -24, 46, 24, TOP - 3, TOP, 2.5, 1.2);
  // a few parts on the bench: a spare foot shell and a tray of screws
  const tray = box(18, 4, 34, 14, TOP, TOP + 2.5, 2.5, 0.9);
  const screws = [];
  for (let i = 0; i < 4; i++) screws.push(dsk(P(21 + i * 3.6, 9, TOP + 2.5), 1));
  mk("path", { class: "nf lo", d: screws.map(poly).join("") }, tray.g);
  cap(solid(g), [-34, 10, TOP + 2.5], [-22, 10, TOP + 2.5], 3, 2);
  // the stand: plate, post, arm, clamp
  box(-7, -23, 7, -9, TOP, TOP + 2.5, 2, 0.8);
  cyl(0, -16, 2.4, TOP + 2, 2.4, 104, 0);
  cap(solid(g), [0, -16, 104], [0, 0, 104], 2.2);
  // the leg: socket hangs from a clamp
  cyl(0, 0, 5, KZ + 2, 8.5, 98, 1.6);
  cyl(0, 0, 3.6, 98, 3.6, 106, 1);
  const shin = solid(g), foot = solid(g), knee = solid(g);

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const t = th.x * D;
    if (Math.abs(th.x - last) < 0.05) return;
    last = th.x;
    const K = [0, 0, KZ], A = [-SHIN * Math.sin(t), 0, KZ - SHIN * Math.cos(t)];
    const f = [Math.cos(t), 0, -Math.sin(t)];
    cap(shin, K, A, 2.4);
    cap(foot, [A[0] - 3 * f[0], 0, A[2] - 3 * f[2]], [A[0] + FOOT * f[0], 0, A[2] + FOOT * f[2]], 4.4, 2.8);
    cap(knee, K, K, 4.4);
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(t) {
    th.t = t < 0 ? REST : 4 + t * 112 * reach;
    knee.sil.classList.toggle("hi", t < 0);
    shin.sil.classList.toggle("hi", t >= 0);
    foot.sil.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(th.t) + "°";
    B.wake();
  }
  let cur = -1;
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      cur = Math.abs(x) > 50 || Math.abs(y) > 30 ? -1 : clamp((x + 44) / 88, 0, 1);
      set(cur);
    },
    leave: () => set((cur = -1)),
  }));
  bag.add(() => svg.replaceChildren());
  set(-1);
  return { set: (v) => { reach = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "prostheticlab",
  means: "A prosthetic leg hung on a workbench stand: the pointer's place across the bench bends its knee, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[140, 180], [230, 200], [290, 200], null],
  mount,
});
