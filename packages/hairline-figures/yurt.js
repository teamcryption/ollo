/**
 * Yurt: a round felt tent, a low wall with a door and a rope band, a shallow
 * cone of roof poles, and a crown ring at the top under a felt flap hinged at one side. The
 * pointer is the stove being lit: the nearer it comes to the yurt, the
 * further the flap swings open on its hinge, and smoke rises from the
 * crown in puffs. At rest the flap is just lifted, bright. The slider is the
 * widest the flap opens.
 *
 * The pattern: a continuous aim on one spring; the hit is on the plane of
 * the wall's top, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, ringAt, run, seg, unproj, clamp, lerp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, HW = 24, HR = 50, RC = 13, ZC = HR + 2.5, RF = 15.5, REST = 14;
const B2 = Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let A = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [RF * B2, -RF * B2, ZC + 2 * RF + 2], [-RF * B2, RF * B2, ZC + 2], [-14, 14, ZC + 45]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 64), null, 0, HW));
  const fr = run(circ(R, 64), front);
  mk("path", { class: "nf lo", d: open(ringAt(P, fr, HW * 0.5)) }, g);
  const door = [];
  for (let i = 0; i <= 6; i++) { const a = rad(36 + i * 3); door.push(P(R * Math.cos(a), R * Math.sin(a), 0)); }
  for (let i = 6; i >= 0; i--) { const a = rad(36 + i * 3); door.push(P(R * Math.cos(a), R * Math.sin(a), 17)); }
  mk("path", { class: "nf lo", d: poly(door) }, g);
  // the roof: a cone from the eave to the crown
  const eave = circ(R + 4, 64), top = circ(RC, 32);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, eave, HW - 1).concat(ringAt(P, top, HR)))) }, g);
  let poles = "";
  for (let k = -3; k <= 3; k++) { const a = rad(45 + k * 22); poles += seg(P((RC + 1) * Math.cos(a), (RC + 1) * Math.sin(a), HR), P((R + 3) * Math.cos(a), (R + 3) * Math.sin(a), HW)); }
  mk("path", { class: "nf lo", d: poles }, g);
  put(solid(g), prism(P, front, circ(RC, 32), circ(RC - 2, 32), HR, ZC));
  const flap = solid(g);
  flap.sil.classList.add("hi");
  const puffs = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));

  const s = spring(REST);
  let drawn = NaN;
  function draw(th) {
    if (Math.abs(th - drawn) < 1e-3) return;
    drawn = th;
    const a = rad(th), cs = Math.cos(a), sn = Math.sin(a);
    // a disc hinged on its screen-right edge (+x -y): p runs across, q toward the viewer
    const layer = (off) => circ(RF, 40).map(({ u: p, v: q }) => {
      const sp = RF - p, w = RF - sp * cs + off * sn, z = ZC + 0.3 + sp * sn + off * cs;
      return P(w * B2 + q * B2, -w * B2 + q * B2, z);
    });
    const lo = layer(0), hi = layer(1.4);
    put(flap, { sil: poly(hull(lo.concat(hi))), crease: poly(cs > 0 ? hi : lo) });
    const o = clamp((th - REST * 0.5) / (A - REST * 0.5), 0, 1);
    puffs.forEach((el, i) => {
      const r = (3.5 + 2.5 * i) * clamp((o - i * 0.2) / 0.35, 0, 1), dx = -4 * i * o;
      el.setAttribute("d", r < 0.6 ? "" : poly(ringAt(P, circ(r, 20).map((q) => ({ ...q, u: q.u + dx, v: q.v - dx })), ZC + 7 + i * 12 * o)));
    });
  }
  draw(REST);

  const L = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(L.unregister);

  let near = -1;
  function aim(t) {
    near = t;
    s.t = t < 0 ? REST : lerp(REST + 10, A, t);
    read.textContent = t < 0 ? "rest" : Math.round(s.t) + "°";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HW), d = Math.hypot(x, y);
      aim(d > R + 40 ? -1 : clamp((R + 30 - d) / (R + 10), 0, 1));
    },
    leave: () => aim(-1),
  }));
  aim(-1);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { A = v; if (near >= 0) aim(near); drawn = NaN; }, destroy: bag.dispose };
}

hairline({
  name: "yurt",
  means: "A felt yurt: the nearer the pointer comes, the wider the crown's flap swings open, and smoke rises in puffs.",
  rules: [1, 3, 5, 8],
  range: [60, 95, 120],
  tour: [[200, 215], [200, 165], [200, 127], null],
  mount,
});
