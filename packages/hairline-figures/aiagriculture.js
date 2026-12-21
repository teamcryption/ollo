/**
 * AI crop check: a field of crop plots, each a raised bed with its rows,
 * standing as high as its crop is healthy, with two corners left out so the
 * field has a shape, and a quadcopter hovering over it on a dashed scan line.
 * The pointer picks a plot: the drone glides over it, the plot rises and its
 * neighbours rise less, spreading out from it. The slider is the stagger.
 *
 * The pattern: a stepped field (terrain); the hit is on each plot's rest top.
 */
const {
  Cam, clamp, facing, fit, flatDot, open, place, prism, proj, rings, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, T = 15, GAP = 2.4, DZ = 46, LIFT = 14, FAV = [3, 1];
const HEALTH = [[.5, .62, .7, .55, 0], [.66, .8, .9, .72, .5], [.6, .86, .95, .78, .58], [.48, .7, .82, .74, .6], [0, .52, .64, .58, .44]];
const on = (i, j) => HEALTH[i][j] > 0;
const rest = (i, j) => 2 + HEALTH[i][j] * 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  const E = N * T;
  fit(C, [[-4, -4, 0], [E + 4, -4, 0], [E + 4, E + 4, 0], [-4, E + 4, 0], [E / 2, E / 2, DZ + 10], [0, 0, DZ + 6]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };

  // the ground plate under the field, following its shape
  const base = solid(g);
  box(base, -4, -4, E + 4, E + 4, -3, 0, 10, 1.6);
  const plots = [];
  for (let d = 0; d <= 2 * (N - 1); d++) for (let i = 0; i < N; i++) {
    const j = d - i;
    if (j < 0 || j >= N || !on(i, j)) continue;
    const s = solid(g), rows = mk("path", { class: "nf lo" }, s.g);
    plots.push({ i, j, s, rows, x: i * T + GAP / 2, y: j * T + GAP / 2, h: tween(rest(i, j)), last: NaN });
  }
  // the drone: a scan line, then body, arms and rotors, moved as one by a spring
  const scan = mk("path", { class: "nf dash" }, g), mark = flatDot(g, C, 1.8, "dot");
  const dg = mk("g", {}, g), arms = mk("path", { class: "nf" }, dg), rotors = [0, 1, 2, 3].map(() => mk("path", { class: "nf" }, dg)), body = solid(dg);
  const dx = spring(FAV[0] * T + T / 2), dy = spring(FAV[1] * T + T / 2);
  let dlast = "";

  function drawPlot(p, h) {
    if (h === p.last) return;
    p.last = h;
    const x1 = p.x + T - GAP, y1 = p.y + T - GAP;
    box(p.s, p.x, p.y, x1, y1, 0, h, 2.4, 1);
    p.rows.setAttribute("d", [0.3, 0.5, 0.7].map((f) => seg(P(p.x + 2.5, lerpN(p.y, y1, f), h), P(x1 - 2.5, lerpN(p.y, y1, f), h))).join(""));
  }
  const lerpN = (a, b, t) => a + (b - a) * t;
  function ring(cx, cy, r, z) {
    const pts = [];
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; pts.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), z)); }
    return pts;
  }
  function drawDrone(x, y, groundZ) {
    const key = x.toFixed(2) + y.toFixed(2) + groundZ.toFixed(2);
    if (key === dlast) return;
    dlast = key;
    scan.setAttribute("d", seg(P(x, y, DZ - 1), P(x, y, groundZ)));
    place(mark, P(x, y, groundZ));
    const tips = [[-8, -8], [8, -8], [8, 8], [-8, 8]];
    arms.setAttribute("d", seg(P(x - 8, y - 8, DZ + 2), P(x + 8, y + 8, DZ + 2)) + seg(P(x + 8, y - 8, DZ + 2), P(x - 8, y + 8, DZ + 2)));
    tips.forEach(([a, b], k) => rotors[k].setAttribute("d", open(ring(x + a, y + b, 5, DZ + 3.2).concat([ring(x + a, y + b, 5, DZ + 3.2)[0]]))));
    box(body, x - 4, y - 4, x + 4, y + 4, DZ, DZ + 4.5, 2.6, 1);
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    plots.forEach((p) => { drawPlot(p, tval(p.h, now)); if (!tdone(p.h, now)) moving = true; });
    if (stepS(dx, dt)) moving = true;
    if (stepS(dy, dt)) moving = true;
    const pi = clamp(Math.floor(dx.x / T), 0, N - 1), pj = clamp(Math.floor(dy.x / T), 0, N - 1);
    const under = plots.find((p) => p.i === pi && p.j === pj);
    drawDrone(dx.x, dy.x, under ? tval(under.h, now) : 0);
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer onto each plot's own rest top; the plot whose middle is nearest
  function hit([sx, sy]) {
    let best = null, bd = 1e9;
    plots.forEach((p) => {
      const [x, y] = unproj(C, sx, sy, rest(p.i, p.j));
      const d = Math.max(Math.abs(x - p.x - (T - GAP) / 2), Math.abs(y - p.y - (T - GAP) / 2));
      if (d < bd) { bd = d; best = p; }
    });
    return bd < T * 0.6 ? best : null;
  }

  let act;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), sel = a || plots.find((p) => p.i === FAV[0] && p.j === FAV[1]);
    act = a;
    plots.forEach((p) => {
      const d = Math.hypot(p.i - sel.i, p.j - sel.j), f = a ? Math.max(0.09, Math.exp(-d * d / 1.6)) : 0;
      tset(p.h, rest(p.i, p.j) + LIFT * f, now, a ? d * stag : 0);
      p.s.sil.classList.toggle("hi", !!a && p === a);
    });
    mark.setAttribute("class", "dot");
    dx.t = sel.i * T + T / 2; dy.t = sel.j * T + T / 2;
    read.textContent = a ? Math.round(HEALTH[a.i][a.j] * 100) + "%" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aiagriculture",
  means: "AI crop check: a drone glides over the plot under the pointer; plots stand as high as their crop is healthy and rise as it scans.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[152, 201], [230, 175], [262, 215], null],
  mount,
});
