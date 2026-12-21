/**
 * Boiler service: a combi boiler on a wall above a floor, three pipes under
 * it, a control strip with a pressure gauge, and a front cover with a little
 * window. The pointer on the boiler lifts the cover up and off, showing the
 * heat exchanger and its fins inside. At rest the cover is on and the gauge
 * is bright. The slider is the pressure the needle reads.
 *
 * The pattern: one part lifting off; the hit is the body's fixed outline.
 */
const {
  Cam, circ, fit, facing, hull, lerp, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 46, BD = 24, Z0 = 40, ZP = Z0 + 10, Z1 = 96, WT = 116, LIFT = 42, FWD = 4;
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let bar = value;
  const C = Cam(45, 0.5, 1.4);
  fit(C, [[-26, -12, -3], [BW + 26, -12, -3], [BW + 26, BD + 26, -3], [-26, BD + 26, -3], [-20, -6, WT], [BW + 20, -6, WT], [0, BD + FWD, Z1 + LIFT], [BW, BD + FWD, Z1 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.6, b = 0.8) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-26, -12, BW + 26, BD + 26, -3, 0, 5, 2);
  box(-20, -6, BW + 20, 0, 0, WT, 1.5, 0.8);
  for (const x of [11, 23, 35]) put(solid(g), prism(P, front, disc(x, BD - 9, 2.2), disc(x, BD - 9, 1.4), 0, Z0));
  // inside: the heat exchanger and its fins, then the control strip
  box(3, 0, BW - 3, BD - 4, ZP, Z1 - 2, 1.4, 0.7);
  const fins = [];
  for (let k = 0; k < 5; k++) { const z = ZP + 8 + k * 7; fins.push(seg(P(7, BD - 4, z), P(BW - 7, BD - 4, z))); }
  mk("path", { d: fins.join(""), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(BW / 2, (BD - 4) / 2, 6, 20), disc(BW / 2, (BD - 4) / 2, 4.6, 20), Z1 - 2, Z1 + 1));
  box(0, 0, BW, BD, Z0, ZP);
  const GX = 12, GZ = Z0 + 5, GR = 3.8;
  const gauge = mk("path", { d: poly(circ(GR, 24).map((q) => P(GX + q.u, BD + 0.2, GZ + q.v))), class: "nf" }, g);
  const needle = mk("path", { class: "nf" }, g);
  for (const x of [28, 33, 38]) mk("path", { d: poly(circ(1, 10).map((q) => P(x + q.u, BD + 0.2, GZ + q.v))), class: "nf lo" }, g);
  const cover = solid(g), win = mk("path", { class: "nf lo" }, g);

  function drawNeedle() {
    const th = lerp(-2.3, 2.3, bar / 3);
    needle.setAttribute("d", seg(P(GX, BD + 0.2, GZ), P(GX + 3 * Math.sin(th), BD + 0.2, GZ + 3 * Math.cos(th))));
  }
  drawNeedle();
  const lift = tween(0);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const dz = t * LIFT, dy = t * FWD, [o, i] = rings(-1, 0 + dy, BW + 1, BD + 1 + dy, 2.2, 1);
    put(cover, prism(P, front, o, i, ZP + dz, Z1 + 1.5 + dz));
    const y = BD + 1 + dy, z0 = Z1 - 26 + dz, z1 = Z1 - 10 + dz;
    win.setAttribute("d", poly([[14, z0], [BW - 14, z0], [BW - 14, z1], [14, z1]].map(([x, z]) => P(x, y, z))));
  }
  const B = register(stage, (_dt, now) => { draw(tval(lift, now)); return !tdone(lift, now); });
  bag.add(B.unregister);

  const out = hull([[-1, 0, Z0], [BW + 1, 0, Z0], [-1, BD + 1, Z0], [BW + 1, BD + 1, Z0], [-1, 0, Z1 + 2], [BW + 1, 0, Z1 + 2], [-1, BD + 1, Z1 + 2], [BW + 1, BD + 1, Z1 + 2]].map((p) => P(...p)));
  function inside([x, y]) {
    let s = 0;
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length], cr = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (cr !== 0) { if (s && Math.sign(cr) !== s) return false; s = Math.sign(cr); }
    }
    return true;
  }
  let on = null;
  function setOn(o) {
    if (o === on) return;
    on = o;
    tset(lift, o ? 1 : 0, performance.now(), 0);
    cover.sil.classList.toggle("hi", o);
    gauge.classList.toggle("hi", !o);
    read.textContent = o ? bar.toFixed(1) + "bar" : "rest";
    B.wake();
  }
  setOn(false);
  bag.add(pointer(stage, { move: (p) => setOn(inside(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { bar = v; drawNeedle(); if (on) read.textContent = bar.toFixed(1) + "bar"; }, destroy: bag.dispose };
}

hairline({
  name: "boilerservice",
  means: "A wall boiler with pipes and a pressure gauge: the pointer on it lifts the front cover off to show the heat exchanger inside.",
  rules: [1, 4, 5, 6],
  range: [0.5, 1.5, 2.5],
  tour: [[195, 143], [172, 168], [218, 136], null],
  mount,
});
