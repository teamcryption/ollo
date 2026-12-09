/**
 * Wave energy snake: five long floating tubes linked end to end by hinge
 * collars, a tapered nose leading, the swell drawn as a dashed line behind
 * it. The pointer is where the wave crest passes: the tubes under it ride up
 * and tilt at their joints, the crest following on a spring, and the tube on
 * the crest is bright. At rest a low swell lifts the second tube, bright.
 * The slider is the wave's height.
 *
 * The pattern: one continuous value (terrain's spring) along a row, hit on
 * the water's plane, which never moves; the bright part reads the target.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const N = 5, SL = 30, G = 5, RR = 6.5, W = 26, L = N * SL + (N - 1) * G, REST_C = 50, REST_A = 6, ZW = 4;

function mount({ stage, svg, read }, value) {
  let amp = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-12, -RR, 0], [L, RR, 0], [-12, RR, 0], [L, -RR, 0], [L / 2, -RR, ZW + 16 * 1.3 + RR], [L / 2, RR, 0]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const swell = mk("path", { class: "nf dash" }, g);
  const ring = (x, r, z) => { const pts = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(x, r * Math.cos(t), z + r * Math.sin(t))); } return pts; };
  const segs = [];
  for (let k = 0; k < N; k++) {
    const xa = k * (SL + G), grp = mk("g", {}, g);
    segs.push({ k, xa, xb: xa + SL, mid: xa + SL / 2, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), joint: k < N - 1 ? mk("path", { class: "" }, grp) : null });
  }
  // the joint collar sits behind the next tube's near end, so paint it before that tube
  for (let k = 0; k < N - 1; k++) segs[k + 1].sil.parentNode.before(segs[k].joint);

  const sc = spring(REST_C), sa = spring(REST_A);
  let drawn = "";
  const h = (x) => ZW + sa.x * Math.exp(-(((x - sc.x) / W) ** 2));
  function draw() {
    const key = sc.x.toFixed(3) + sa.x.toFixed(3);
    if (key === drawn) return;
    drawn = key;
    const sw = [];
    for (let x = -24; x <= L + 14; x += 4) sw.push(P(x, -RR - 10, h(x) - ZW - 1));
    swell.setAttribute("d", open(sw));
    for (const s of segs) {
      const za = h(s.xa), zb = h(s.xb), pts = ring(s.xa, RR, za).concat(ring(s.xb, RR, zb));
      if (s.k === 0) pts.push(...ring(s.xa - 9, 2.2, za + 0.5));
      s.sil.setAttribute("d", poly(hull(pts)));
      s.cr.setAttribute("d", poly(ring(s.xb, RR - 1.4, zb)));
      if (s.joint) {
        const x1 = s.xb + G + 1, z1 = h(x1);
        s.joint.setAttribute("d", poly(hull(ring(s.xb - 1, 3.6, zb).concat(ring(x1, 3.6, z1)))));
      }
    }
  }

  const B = register(stage, (dt) => { const m1 = stepS(sc, dt), m2 = stepS(sa, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function set(c, on) {
    sc.t = c;
    sa.t = on ? 16 * amt() : REST_A;
    let best = 0;
    segs.forEach((s, k) => { if (Math.abs(s.mid - c) < Math.abs(segs[best].mid - c)) best = k; });
    segs.forEach((s, k) => s.sil.classList.toggle("hi", k === best));
    read.textContent = on ? Math.round((750 * sa.t) / 21) + "kW" : "rest";
    B.wake();
  }
  const amt = () => amp;
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZW);
      if (Math.abs(y) > 45 || x < -30 || x > L + 30) set(REST_C, false);
      else set(clamp(x, 0, L), true);
    },
    leave: () => set(REST_C, false),
  }));
  bag.add(() => svg.replaceChildren());
  set(REST_C, false);
  draw();
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "wavesnake",
  means: "A wave energy snake: linked floating tubes ride up and flex at their joints as the wave crest passes under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[118, 118], [244, 171], [320, 218], null],
  mount,
});
