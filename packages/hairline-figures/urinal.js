/**
 * Urinal: a wall-hung bowl, narrow at its foot and wide at its rim, its front
 * cut away in a deep curve, a flush pipe rising from the back to a valve with
 * a lever. The pointer is the hand: the nearer it comes, the further the
 * lever drops, on a spring, and water runs down the bowl's back. At rest the
 * lever stands level, bright, and the bowl is dry. The slider is the flush
 * volume.
 *
 * The pattern: a continuous value from distance (terrain's falloff, clamped);
 * the hit is on a fixed plane at the rim's height.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZF = 8, ZT = 62, ZV = 84;

function ringAround(P, c, d, r, n) {
  let u = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [d[1], -d[0], 0]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
}
function tube(P, a, b, r0, r1) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
  return poly(hull(ringAround(P, a, e, r0, 24).concat(ringAround(P, b, e, r1, 24))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.55);
  let vol = value;
  fit(C, [[0, -15, ZF], [30, 15, ZF], [0, -15, ZT], [30, 15, ZT], [30, -15, ZT], [5, 0, ZV + 6], [9, 17, ZV]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the bowl: a narrow foot, a tall back, and the front cut away in a deep curve to the opening
  const foot = rrect(0, -8, 11, 8, 6, 10), top = rrect(0, -14, 30, 14, 12, 10);
  const back = [], lip = [];
  top.forEach((q, i) => {
    if (q.nu < 0.2) { back.push([q.u, q.v, ZT, Math.atan2(q.v, q.u - 15)]); return; }
    const f = 1 - 0.62 * (1 - (q.v / 14) ** 2) ** 1.5, b = foot[i];
    lip.push([lerp(b.u, q.u, f), lerp(b.v, q.v, f), lerp(ZF, ZT, f), Math.atan2(q.v, q.u - 15)]);
  });
  const mouth = back.concat(lip).sort((a, b) => ((a[3] + 2 * Math.PI) % (2 * Math.PI)) - ((b[3] + 2 * Math.PI) % (2 * Math.PI))).map((p) => P(p[0], p[1], p[2]));
  const bowl = solid(g);
  put(bowl, { sil: poly(hull(ringAt(P, foot, ZF).concat(mouth))), crease: "" });
  mk("path", { class: "nf", d: poly(mouth) }, bowl.g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(5, -2.5, 10, 2.5, 2.4, 4), ZF + 16)) }, bowl.g);
  const water = mk("path", { class: "nf lo" }, bowl.g);

  // the flush pipe, the valve and its lever
  mk("path", { d: tube(P, [4, 0, ZT - 1], [4, 0, ZV - 3], 1.8, 1.8) }, g);
  mk("path", { d: tube(P, [0, 0, ZV], [12, 0, ZV], 4.6, 4.6) }, g);
  const lever = mk("path", { class: "sil hi" }, g);
  const f = spring(0);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const a = v * 50 * Math.PI / 180;
    lever.setAttribute("d", tube(P, [9, 4, ZV], [9, 4 + 12 * Math.cos(a), ZV - 12 * Math.sin(a)], 1.6, 1.6));
    let d = "";
    if (v > 0.02) for (const y of [-8, -4, 0, 4, 8]) d += seg(P(3, y, ZT - 3), P(3 + 4 * v, y, ZT - 3 - 30 * v * Math.min(vol, 1) * (1 - Math.abs(y) / 18)));
    water.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(f.x); return m; });
  bag.add(B.unregister);

  function set(v) {
    f.t = v;
    read.textContent = v === 0 ? "rest" : (v * vol * 1.6).toFixed(1) + " l";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZT), d = Math.hypot(x - 10, y - 2);
      set(d > 75 ? 0 : lerp(1, 0.25, clamp((d - 10) / 50, 0, 1)));
    },
    leave: () => set(0),
  }));
  draw(0);
  set(0);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { vol = v; last = NaN; draw(f.x); }, destroy: bag.dispose };
}

hairline({
  name: "urinal",
  means: "A wall-hung urinal: the nearer the pointer, the further the flush lever drops and the more water runs down the bowl.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[179, 117], [133, 70], [210, 180], null],
  mount,
});
