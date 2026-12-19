/**
 * Sole stitcher: a cobbler's stitching machine, a cast column on a plinth
 * with an overhanging arm, a needle head at its end, a horn rising under the
 * needle and a hand wheel on the column's side. The pointer is the work
 * coming to the needle: the closer it is, the faster the needle bar bobs and
 * the wheel turns. At rest the machine stands still, needle raised, bright.
 * The slider is the top speed.
 *
 * The pattern: a continuous rate on a spring, read from the distance on the
 * floor's plane, which never moves; the machine runs only while hovered.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, circ, seg, unproj, spring, stepS, reducedMotion,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NX = 30, REACH = 90, WX = -16, WY = 12, WZ = 66, WR = 14;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-32, -22, 0], [44, 22, 0], [44, -22, 0], [-32, 22, 0], [-26, -8, 106], [38, -9, 108], [WX - WR, WY, WZ], [WX + WR, WY + 3, WZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };

  box(-32, -22, 44, 22, 6, 1.6, 0, 8);
  box(-26, -10, -6, 10, 5, 1.4, 8, 92);
  put(solid(g), prism(P, front, disc(NX, 0, 3.6), null, 8, 30));
  put(solid(g), prism(P, front, disc(NX, 0, 2.2), disc(NX, 0, 1.4), 30, 35));
  box(-26, -8, 36, 8, 5, 1.4, 90, 104);
  const bar = solid(g), needle = mk("path", { class: "nf sil" }, g);
  bar.sil.classList.add("hi");
  box(22, -9, 38, 9, 4, 1.2, 70, 108);
  // the hand wheel, upright on the column's near side
  const ringPts = (yy, r) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(WX + r * Math.cos(t), yy, WZ + r * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(hull(ringPts(WY, WR).concat(ringPts(WY + 3, WR)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringPts(WY + 3, WR - 3)) }, g);
  const spokes = mk("path", { class: "nf lo" }, g), knob = mk("circle", { class: "dot m", r: 1.6 }, g);
  mk("circle", { class: "dot off", r: 1.4, cx: P(WX, WY + 3, WZ)[0], cy: P(WX, WY + 3, WZ)[1] }, g);

  const rate = spring(0), amp = spring(0);
  let phase = 0, over = false, last = "";
  function draw() {
    const lift = amp.x * (0.5 - 0.5 * Math.cos(phase)) * 13, zb = 52 - lift;
    const key = zb.toFixed(2) + "," + (phase % 6.2832).toFixed(2);
    if (key === last) return;
    last = key;
    put(bar, prism(P, front, disc(NX, 0, 1.6, 16), null, zb, zb + 22));
    needle.setAttribute("d", seg(P(NX, 0, zb), P(NX, 0, zb - 5)));
    const w = phase * 0.5;
    let d = "";
    for (let k = 0; k < 4; k++) { const a = w + (k * Math.PI) / 2; d += seg(P(WX, WY + 3, WZ), P(WX + (WR - 3) * Math.cos(a), WY + 3, WZ + (WR - 3) * Math.sin(a))); }
    spokes.setAttribute("d", d);
    const kp = P(WX + (WR - 6) * Math.cos(w + 0.8), WY + 3, WZ + (WR - 6) * Math.sin(w + 0.8));
    knob.setAttribute("cx", kp[0]); knob.setAttribute("cy", kp[1]);
  }
  const B = register(stage, (dt) => {
    const a = stepS(rate, dt), b = stepS(amp, dt);
    const run = !reducedMotion() && amp.x > 0.002;
    if (run) phase += dt * (rate.x / 150) * Math.PI * 2;
    draw();
    return a || b || (over && run);
  });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; rate.t = 0; amp.t = 0; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - NX, y);
    if (d > REACH) return aim(null);
    over = true;
    const near = clamp(1 - d / REACH, 0, 1);
    rate.t = Math.round(60 + near * 340 * top);
    amp.t = 1;
    read.textContent = rate.t + " spm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "solestitcher",
  means: "A sole stitching machine: the needle bar bobs and the hand wheel turns faster the closer the pointer comes.",
  rules: [1, 3, 5, 7, 8],
  range: [0.5, 1, 1.5],
  tour: [[233, 279], [280, 255], [150, 240], null],
  mount,
});
