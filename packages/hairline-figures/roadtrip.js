/**
 * Road trip car: a long estate packed for a holiday, a roof box clamped to two
 * crossbars and two bikes standing on a rack at its tail. The pointer's height
 * opens the roof box: its lid swings up on the far hinge and shows the two
 * bags inside. At rest the lid stands ajar, bright. The slider is how quickly
 * the lid follows.
 *
 * The pattern: one part following the pointer (a spring on an angle); the
 * answer reads the pointer's screen height, never the moving lid.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rad, rings, ringAt, rrect, run, seg,
  spring, stepS, disposer, pointer, put, register, solid,
} = HL;

const X0 = 4, CL = 74, CW = 28, REST = 14, MAX = 78, HY = 5, HZ = 36;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-4, -6, -3], [X0 + CL + 22, -6, -3], [-4, CW + 8, -3], [X0 + CL + 22, CW + 8, -3], [X0 + 48, 5, 57]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const tap = (f, t, i, za, zb) => put(solid(g), { sil: poly(hull([...ringAt(P, f, za), ...ringAt(P, t, zb)])), crease: open(ringAt(P, run(i, front), zb)) });
  box(-4, -6, X0 + CL + 22, CW + 8, -3, 0, 5, 1.4);
  // the estate: long body, a cabin that runs on to the tail, four wheels
  const wheel = (x, y, r) => poly(circ(r, 24).map((q) => P(x + q.u, y, 7 + q.v)));
  const WX = [X0 + 14, X0 + 60];
  line(WX.map((x) => wheel(x, 2, 7)).join(""), "");
  tap(rrect(X0, 0, X0 + CL, CW, 6), rrect(X0 + 0.6, 0.6, X0 + CL - 0.6, CW - 0.6, 6), rrect(X0 + 2, 2, X0 + CL - 2, CW - 2, 5), 4, 17);
  line(WX.map((x) => wheel(x, CW, 7)).join(""), "");
  line(WX.map((x) => wheel(x, CW, 3.4)).join("") + seg(P(X0 + 36, CW, 6), P(X0 + 36, CW, 16)) + seg(P(X0 + 54, CW, 6), P(X0 + 54, CW, 16)));
  tap(rrect(X0 + 18, 2, X0 + 72, CW - 2, 4), rrect(X0 + 27, 4.5, X0 + 70.5, CW - 4.5, 3), rrect(X0 + 28.4, 5.9, X0 + 69.1, CW - 5.9, 2), 17, 28);
  const S = (x, t) => P(x, lerp(CW - 2, CW - 4.5, t), 17 + 11 * t), T = (y, t) => P(lerp(X0 + 72, X0 + 70.5, t), y, 17 + 11 * t);
  line(poly([S(X0 + 21, 0.15), S(X0 + 35, 0.15), S(X0 + 35, 0.85), S(X0 + 27.5, 0.85)]) + poly([S(X0 + 37, 0.15), S(X0 + 53, 0.15), S(X0 + 53, 0.85), S(X0 + 37, 0.85)])
    + poly([S(X0 + 55, 0.15), S(X0 + 69.5, 0.15), S(X0 + 68.6, 0.85), S(X0 + 55, 0.85)]) + poly([T(5, 0.2), T(CW - 5, 0.2), T(CW - 6, 0.85), T(6, 0.85)])
    + [3.5, CW - 3.5].map((y) => poly([P(X0 + CL, y - 1.2, 9), P(X0 + CL, y + 1.2, 9), P(X0 + CL, y + 1.2, 15), P(X0 + CL, y - 1.2, 15)])).join(""));
  // crossbars, the roof box's tray and the bags in it
  for (const x of [X0 + 34, X0 + 62]) box(x - 1.5, 3, x + 1.5, CW - 3, 28, 30, 0.6, 0.5);
  box(X0 + 28, HY, X0 + 68, CW - HY, 30, HZ, 8, 1.6);
  box(X0 + 32, 8, X0 + 46, 20, 33, 40, 3, 1.2);
  box(X0 + 49, 9, X0 + 64, 20, 33, 38.5, 3, 1.2);
  const lid = solid(g);
  lid.sil.classList.add("hi");
  // the rack and two bikes standing across the tail
  box(X0 + CL - 1, 11, X0 + CL + 18, 17, 6, 8, 1, 0.5);
  for (const xb of [X0 + CL + 8, X0 + CL + 15]) {
    const Q = (y, z) => P(xb, y, z), rim = (y, r) => poly(circ(r, 24).map((q) => Q(y + q.u, 15.5 + q.v)));
    line(rim(6, 6.5) + rim(22, 6.5), "nf sil");
    line(rim(6, 1) + rim(22, 1) + seg(Q(6, 15.5), Q(13, 14)) + seg(Q(13, 14), Q(11, 25)) + seg(Q(11, 25), Q(20, 24)) + seg(Q(20, 24), Q(13, 14)) + seg(Q(11, 25), Q(6, 15.5)) + seg(Q(20, 24), Q(22, 15.5)), "nf sil");
    line(seg(Q(9, 26.2), Q(13.4, 26.2)) + seg(Q(19, 27), Q(22.4, 27.4)));
  }
  const foot = rrect(X0 + 28, HY, X0 + 68, CW - HY, 8, 14), top = rrect(X0 + 31, HY + 2.4, X0 + 65, CW - HY - 2.4, 6, 14), inner = rrect(X0 + 32.4, HY + 3.8, X0 + 63.6, CW - HY - 3.8, 4.6, 14);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(deg) {
    if (Math.abs(deg - last) < 1e-3) return;
    last = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    const R = (ring, z) => ring.map((q) => { const dy = q.v - HY, dz = z - HZ; return P(q.u, HY + dy * c - dz * s, HZ + dy * s + dz * c); });
    lid.sil.setAttribute("d", poly(hull([...R(foot, HZ), ...R(top, HZ + 5)])));
    lid.cr.setAttribute("d", open(R(run(inner, front), HZ + 5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    sp.t = clamp(lerp(MAX, 0, (p[1] - 70) / 170), 0, MAX);
    read.textContent = Math.round(sp.t) + "°";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "roadtrip",
  means: "An estate car packed for a trip, roof box and bikes on the back: the higher the pointer, the wider the roof box opens.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[209, 70], [200, 160], [281, 244], null],
  mount,
});
