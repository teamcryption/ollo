/**
 * Castle: four round towers joined by a curtain wall, with a gatehouse in the
 * near side. The pointer's height in the frame winds the portcullis up its
 * arch, and the tower heads rise with it, pennants flying, the nearest tower
 * first. At rest the gate stands a third open, its bars bright. The slider is
 * how far apart the towers follow.
 *
 * The pattern: one object answering a continuous input (lift).
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, r2, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 38, R = 11, TZ = 37, RISE = 21, WZ = 29, GX = 52, GW = 10.5, GS = 20, POLE = 22, REST = 0.3;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The part of the segment a–b inside a convex outline, or "". */
function clip(shape, a, b) {
  let t0 = 0, t1 = 1;
  const n = shape.length, side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const mid = [0, 1].map((j) => shape.reduce((s, p) => s + p[j], 0) / n);
  for (let i = 0; i < n; i++) {
    const p = shape[i], q = shape[(i + 1) % n], s = Math.sign(side(p, q, mid)), da = side(p, q, a) * s, db = side(p, q, b) * s;
    if (da < 0 && db < 0) return "";
    if (da < 0) t0 = Math.max(t0, da / (da - db)); else if (db < 0) t1 = Math.min(t1, da / (da - db));
  }
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return t0 < t1 ? seg(at(t0), at(t1)) : "";
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-54, -54, -4], [60, 54, -4], [-54, 54, -4], [60, -54, -4], [-T, -T, TZ + RISE + POLE]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 1.2) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  // merlons: plain teeth, far to near
  const teeth = (at, z, par = g) => at.sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y, wx, wy]) => {
    const [a, i] = rings(x - wx, y - wy, x + wx, y + wy, 0.5, 0.2), p = prism(P, front, a, i, z, z + 5);
    mk("path", { d: p.sil }, par); mk("path", { d: p.crease, class: "nf lo" }, par);
  });
  const heads = [];
  const tower = (x, y, k) => {
    const shaft = mk("path", { class: "sil" }, g), slits = mk("path", { class: "nf" }, g), head = mk("g", {}, g);
    put(solid(head), prism(P, front, disc(x, y, R + 2), disc(x, y, R - 1.5), TZ - 7, TZ));
    const at = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [x + R * Math.cos(a), y + R * Math.sin(a), 2, 2]; }), near = (q) => q[0] + q[1] > x + y;
    teeth(at.filter((q) => !near(q)), TZ, head);
    mk("path", { d: seg(P(x, y, TZ), P(x, y, TZ + POLE)), class: "nf sil" }, head);
    mk("path", { d: poly([P(x, y, TZ + POLE), P(x + 11, y - 11, TZ + POLE - 5), P(x, y, TZ + POLE - 10)]), class: "sil" }, head);
    teeth(at.filter(near), TZ, head);
    // a slit under the head, and another lower
    slits.setAttribute("d", [20, 8].map((z) => seg(P(x + R * 0.71, y + R * 0.71, z), P(x + R * 0.71, y + R * 0.71, z + 6))).join(""));
    heads.push({ k, x, y, shaft, head, s: spring(REST), last: NaN });
  };
  const wall = (x0, y0, x1, y1) => {
    box(x0, y0, x1, y1, 0, WZ);
    const at = [], along = x1 - x0 > y1 - y0, out = (along ? y0 + y1 : x0 + x1) > 0 ? 1 : -1;
    for (const o of [-20, -10, 0, 10, 20]) at.push(along ? [o, out > 0 ? y1 - 1.5 : y0 + 1.5, 2.6, 1.5] : [out > 0 ? x1 - 1.5 : x0 + 1.5, o, 1.5, 2.6]);
    teeth(at, WZ);
  };

  box(-54, -54, 60, 54, -4, 0, 12, 2);
  tower(-T, -T, 3);
  wall(-T + 5, -T - 4, T - 5, -T + 4); wall(-T - 4, -T + 5, -T + 4, T - 5);
  tower(T, -T, 1); tower(-T, T, 2);
  wall(-T + 5, T - 4, T - 5, T + 4); wall(T - 4, -T + 5, T + 4, T - 5);
  // the gatehouse, its arch and the sloped way out of it
  box(T - 6, -17, GX, 17, 0, 42); box(T - 8, -19, GX + 2, 19, 42, 46);
  const gt = []; for (const y of [-16.5, -8.2, 0, 8.2, 16.5]) gt.push([GX + 0.2, y, 1.5, 2.4]);
  for (const x of [T - 5, T + 3]) gt.push([x, 17.2, 2.4, 1.5], [x, -17.2, 2.4, 1.5]);
  teeth(gt, 46);
  const arch = [[-GW, 0]]; for (let i = 0; i <= 16; i++) { const a = Math.PI * (1 - i / 16); arch.push([GW * Math.cos(a), GS + GW * Math.sin(a)]); } arch.push([GW, 0]);
  const hole = arch.map(([y, z]) => P(GX, y, z)), back = arch.map(([y, z]) => P(GX - 5, y, z));
  mk("path", { d: poly(hole), class: "sil" }, g);
  mk("path", { d: back.slice(1).map((p, i) => clip(hole, back[i], p)).join("") + clip(hole, P(GX - 5, -GW, 0), P(GX - 5, GW, 0)) || "M0 0", class: "nf lo" }, g);
  const gate = mk("path", { class: "nf hi" }, g), TOP = GS + GW;
  const gs = spring(REST);
  let lastG = NaN;
  tower(T, T, 0);

  function draw() {
    if (gs.x !== lastG) {
      lastG = gs.x;
      const zb = 1.5 + gs.x * (TOP - 5), at = (y, z) => P(GX - 1, y, z);
      let d = "";
      for (const y of [-8, -4, 0, 4, 8]) d += clip(hole, at(y, zb - 1.5), at(y, zb + 40));
      for (let z = zb + 2.5; z < TOP; z += 4.6) d += clip(hole, at(-GW - 2, z), at(GW + 2, z));
      gate.setAttribute("d", d || "M0 0");
    }
    for (const f of heads) {
      if (f.s.x === f.last) continue;
      f.last = f.s.x;
      const up = f.s.x * RISE;
      f.shaft.setAttribute("d", prism(P, front, disc(f.x, f.y, R), null, 0, TZ - 6 + up).sil);
      f.head.setAttribute("transform", `translate(0 ${r2(P(0, 0, up)[1] - P(0, 0, 0)[1])})`);
    }
  }
  const B = register(stage, (dt) => {
    let m = stepS(gs, dt);
    for (const f of heads) { f.s.t = clamp(gs.x * (1 + 3 * lag) - f.k * lag, 0, 1); m = stepS(f.s, dt) || m; }
    draw(); return m;
  });
  bag.add(B.unregister); draw();
  const rest = () => { gs.t = REST; read.textContent = "rest"; B.wake(); };
  rest();
  bag.add(pointer(stage, {
    move: ([, sy]) => { gs.t = clamp((250 - sy) / 170, 0, 1); read.textContent = Math.round(gs.t * 100) + "%"; B.wake(); },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lag = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "castle",
  means: "A castle with four round towers: the pointer's height winds up the portcullis, and the tower heads rise with it.",
  rules: [2, 3, 5, 8],
  range: [0, 0.15, 0.3],
  tour: [[270, 90], [270, 240], [150, 150], null],
  mount,
});
