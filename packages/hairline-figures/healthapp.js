/**
 * Health check kiosk: a self-service blood pressure station on a low
 * platform, a tall rounded tower with a capped top, a screen on its face with
 * a heart and a pressure bar, an arm rest with the cuff lying on it, a hose
 * running back to the tower, and a round stool to sit on. The nearer the
 * pointer comes to the cuff, the more it inflates, and the bar on the screen
 * climbs with it. At rest the cuff lies soft, bright. The slider is the top
 * pressure.
 *
 * The pattern: a continuous swell on a spring (terrain's falloff on one
 * part); the hit is on the arm rest plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 14, TY = 30, TZ = 68, SZ = 31, CX0 = 20, CX1 = 36, CY = 15, BAR0 = 41, BAR1 = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxP = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-3, -3, 0], [62, 33, 0], [62, -3, 0], [-3, 33, 0], [-1, -1, TZ + 3], [TX, TY, TZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const disc = (cx, cy, R, z0, z1) => { const o = circ(R, 20).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })); put(solid(g), prism(P, front, o, o.map((q) => ({ ...q, u: cx + (q.u - cx) * (1 - 1.1 / R), v: cy + (q.v - cy) * (1 - 1.1 / R) })), z0, z1)); };

  // the platform, the tower and its cap
  box(-3, -3, 62, 33, 0, 3, 3, 1.2);
  const tower = box(0, 0, TX, TY, 3, TZ, 4, 1.4);
  box(-1, -1, TX + 1, TY + 1, TZ, TZ + 3, 4.6, 1.2);
  // the screen on the tower's face: bezel, glass, a heart, the pulse line and the bar's track
  const onF = (q) => P(TX, q.u, q.v);
  const heart = [];
  for (let i = 0; i <= 32; i++) { const t = (i / 32) * Math.PI * 2; heart.push(P(TX, 10 + 0.22 * 16 * Math.sin(t) ** 3, 52 + 0.22 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)))); }
  const pulse = [[4, 44], [8, 44], [9.5, 47], [11, 41], [12.5, 44], [15, 44]].map(([u, v]) => P(TX, u, v));
  mk("path", { class: "nf lo", d: poly(rrect(3, 37, 27, 62, 2.4, 4).map(onF)) + poly(rrect(4.5, 38.5, 25.5, 60.5, 1.4, 4).map(onF)) + poly(heart) + open(pulse) + poly(rrect(19, BAR0 - 1, 24, BAR1 + 1, 1.2, 3).map(onF)) }, tower.g);
  const bar = mk("path", { class: "nf" }, tower.g);

  // the arm rest with its bracket
  box(TX, 12, TX + 5, 18, 18, SZ - 3, 1.5, 0.6);
  box(TX, 5, 40, 25, SZ - 3, SZ, 3, 1.1);

  // the cuff: a soft tube lying along the arm rest, its open end toward us
  const cuff = solid(g), end = mk("path", { class: "nf lo" }, cuff.g);
  const hose = mk("path", { class: "nf" }, g);
  // the round stool, nearest of all
  disc(52, 15, 3.2, 3, 5);
  disc(52, 15, 1.4, 5, 20);
  disc(52, 15, 6.5, 20, 23.5);
  const tubeRing = (x, R) => { const p = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; p.push(P(x, CY + R * Math.cos(a), SZ + R + R * Math.sin(a))); } return p; };

  const F = spring(0);
  let last = NaN;
  function draw(f) {
    const R = 3.2 + 6.2 * f;
    cuff.sil.setAttribute("d", poly(hull(tubeRing(CX0, R).concat(tubeRing(CX1, R)))));
    end.setAttribute("d", poly(tubeRing(CX1 - 1, R - 1.2)));
    const hp = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; hp.push(P(lerp(CX0 + 3, TX, t), lerp(CY - R * 0.4, 4, t), lerp(SZ + 2 * R - 0.4, 34, t) + 9 * Math.sin(t * Math.PI))); }
    hose.setAttribute("d", open(hp));
    bar.setAttribute("d", poly(rrect(20, BAR0, 23, BAR0 + 1.5 + (BAR1 - BAR0 - 1.5) * f, 0.8, 3).map(onF)));
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const REST = 0.12;
  F.x = F.t = REST;
  const B = register(stage, (dt) => {
    const m = stepS(F, dt);
    if (F.x !== last) { draw(clamp(F.x, 0, 1.05)); last = F.x; }
    return m;
  });
  bag.add(B.unregister);
  cuff.sil.classList.add("hi");

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, SZ);
    if (x < -6 || x > 66 || y < -6 || y > 38) return leave();
    const d = Math.hypot(x - (CX0 + CX1) / 2, y - CY), f = d < 12 ? 1 : d < 40 ? lerp(1, 0.31, (d - 12) / 28) : 0.31;
    F.t = f * (maxP / 200);
    read.textContent = Math.round(F.t * 200) + "mmHg";
    B.wake();
  }
  function leave() { F.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxP = v; }, destroy: bag.dispose };
}

hairline({
  name: "healthapp",
  means: "A blood pressure kiosk: the cuff on the arm rest inflates as the pointer nears it, and the bar on the screen climbs.",
  rules: [1, 3, 5, 9],
  range: [120, 160, 200],
  tour: [[175, 120], [197, 162], [240, 200], null],
  mount,
});
