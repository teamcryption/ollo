/**
 * Rope tow: a ski slope slab with a pulley post at its foot and one at its
 * top, a rope loop running round both wheels and handles hanging from it.
 * The pointer's place along the slope pulls the loop round until the bright
 * handle stands under it; the others ride along, spaced on the loop. At rest
 * the bright handle waits a little way up. The slider is how far up it goes.
 *
 * The pattern: one travelling part (lift), the hit a fixed axis on screen.
 */
const { Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const L = 170, W = 64, H = 56, T = 5, YR = 16, PH = 26, R = 7.5, RR = R + 0.6, XA = 14, XB = L - 14, N = 6, REST = 0.4;
const zs = (x) => T + H * (1 - x / L), zc = (x) => zs(x) + PH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [0, 0, zs(0)], [XA - RR, YR, zc(XA) + RR + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the slope: a wedge slab, its top tilting up toward the far end
  const foot = rrect(0, 0, L, W, 8, 6), inner = rrect(2, 2, L - 2, W - 2, 6, 6);
  const tilt = (ring) => ring.map((q) => P(q.u, q.v, zs(q.u)));
  const slab = solid(g);
  slab.sil.setAttribute("d", poly(hull(ringAt(P, foot, 0).concat(tilt(foot)))));
  slab.cr.setAttribute("d", open(tilt(run(inner, front))));
  // the track worn up the slope beside the rope
  const track = (y) => seg(P(XA + 8, y, zs(XA + 8)), P(XB - 4, y, zs(XB - 4)));
  mk("path", { class: "nf lo", d: track(YR + 9) + track(YR + 13) }, g);

  function post(x) {
    const [pr, pi] = rings(x - 2.2, YR - 2.2, x + 2.2, YR + 2.2, 1.6, 0.6);
    put(solid(g), prism(P, front, pr, pi, zs(x), zc(x)));
    const wheel = (y) => { const o = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; o.push(P(x + R * Math.cos(a), y, zc(x) + R * Math.sin(a))); } return o; };
    const w = solid(g);
    w.sil.setAttribute("d", poly(hull(wheel(YR - 1.6).concat(wheel(YR + 1.6)))));
    w.cr.setAttribute("d", poly(wheel(YR + 1.6)) + seg(P(x, YR + 1.6, zc(x) - 1), P(x, YR + 1.6, zc(x) + 1)));
  }

  // the loop: up the lower strand, round the top wheel, down the upper, round the foot wheel
  const A0 = [XB, zc(XB) - RR], A1 = [XA, zc(XA) - RR];
  const D = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]), ARC = Math.PI * RR, LOOP = 2 * D + 2 * ARC;
  function at(s) {
    s = ((s % LOOP) + LOOP) % LOOP;
    if (s < D) { const u = s / D; return [A0[0] + (A1[0] - A0[0]) * u, A0[1] + (A1[1] - A0[1]) * u, 1]; }
    s -= D;
    if (s < ARC) { const f = s / RR; return [XA - RR * Math.sin(f), zc(XA) - RR * Math.cos(f), 0]; }
    s -= ARC;
    if (s < D) { const u = s / D; return [XA + (XB - XA) * u, zc(XA) + RR + (zc(XB) - zc(XA)) * u, 1]; }
    const f = (s - D) / RR;
    return [XB + RR * Math.sin(f), zc(XB) + RR * Math.cos(f), 0];
  }

  post(XA);
  const loop = [];
  for (let i = 0; i <= 120; i++) { const [x, z] = at((i / 120) * LOOP); loop.push(P(x, YR, z)); }
  mk("path", { class: "nf", d: poly(loop) }, g);
  const hg = mk("g", {}, g);
  const handles = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, hg);
    handles.push({ k, rope: mk("path", { class: "nf lo" }, grp), bar: solid(grp) });
  }
  handles[0].bar.sil.classList.add("hi");
  post(XB);

  let last = NaN;
  function draw(o) {
    if (Math.abs(o - last) < 0.01) return;
    last = o;
    handles.forEach((h) => {
      const [x, z, on] = at(o + (h.k * LOOP) / N);
      h.rope.setAttribute("d", on ? seg(P(x, YR, z), P(x, YR, z - 9)) : "");
      if (!on) { h.bar.sil.setAttribute("d", ""); h.bar.cr.setAttribute("d", ""); return; }
      const [br, bi] = rings(x - 2, YR - 6, x + 2, YR + 6, 1.5, 0.6);
      put(h.bar, prism(P, front, br, bi, z - 12, z - 9));
    });
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x * reach * D); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's place along the uphill strand's fixed line on screen
  const S0 = P(A0[0], YR, A0[1]), S1 = P(A1[0], YR, A1[1]);
  const dx = S1[0] - S0[0], dy = S1[1] - S0[1], dd = dx * dx + dy * dy;
  function aim(p) {
    const t = p ? clamp(((p[0] - S0[0]) * dx + (p[1] - S0[1]) * dy) / dd, 0, 1) : REST;
    sp.t = t;
    read.textContent = p ? Math.round(t * reach * 120) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "ropetow",
  means: "A ski rope tow: the pointer's place up the slope pulls the loop round until the bright handle rides up beneath it.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.9, 1],
  tour: [[289, 190], [234, 136], [150, 86], null],
  mount,
});
