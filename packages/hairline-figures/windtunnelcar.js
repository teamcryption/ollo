/**
 * Car wind tunnel: a car on the tunnel floor in front of a big fan, smoke
 * lines streaming past it. The pointer's place along the tunnel sets the wind
 * speed, on a spring: the lines hug the body closer and fan out wider behind
 * it. At rest a gentle breeze, the roof line bright.
 *
 * The pattern: one continuous input (spring) bending a family of lines.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 36, W = 16, REST = 0.12;
const LINES = [[-30, 12], [-18, 26], [-8, 34], [0, 42], [8, 34], [18, 26], [30, 12]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-96, -44, 0], [96, 44, 0], [-96, 44, 0], [96, -44, 0], [-96, -44, 52], [96, -44, 52], [-90, 30, 60], [94, 0, 60]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-96, -44, 96, 44, 8, 2);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  const [wr, wi] = rings(-96, -46, 96, -42, 2, 0.8);
  put(solid(g), prism(P, front, wr, wi, 0, 52));
  const fan = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; fan.push(P(-88, 28 * Math.cos(t), 32 + 28 * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(fan) }, g);
  const inner = [];
  for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; inner.push(P(-88, 22 * Math.cos(t), 32 + 22 * Math.sin(t))); }
  mk("path", { class: "lo nf", d: poly(inner) }, g);
  for (let k = 0; k < 3; k++) { const t = (k / 3) * Math.PI * 2 + 0.4; mk("path", { class: "lo nf", d: open([P(-88, 0, 32), P(-88, 20 * Math.cos(t), 32 + 20 * Math.sin(t))]) }, g); }

  const far = LINES.map(([y]) => y < 0 ? mk("path", { class: "nf" }, g) : null);
  const B0 = rings(-L, -W, L, W, 7, 2);
  const fw = [0, 1].map(() => mk("path", {}, g));
  put(solid(g), prism(P, front, B0[0], B0[1], 4, 13));
  const ft = rrect(-L * 0.55, -W + 1, L * 0.3, W - 1, 5, 4), tp = rrect(-L * 0.42, -W + 3, L * 0.1, W - 3, 4, 4), ti = rrect(-L * 0.42 + 1.2, -W + 4.2, L * 0.1 - 1.2, W - 4.2, 3, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, ft, 13).concat(ringAt(P, tp, 23)))), crease: open(ringAt(P, run(ti, front), 23)) });
  const nw = [0, 1].map(() => mk("path", {}, g));
  [-1, 1].forEach((side) => [-L * 0.6, L * 0.6].forEach((wx, j) => {
    const pts = [];
    for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; pts.push(P(wx + 5 * Math.cos(t), side * (W + 0.3), 5 + 5 * Math.sin(t))); }
    (side > 0 ? nw : fw)[j].setAttribute("d", poly(pts));
  }));
  const near = LINES.map(([y], i) => y >= 0 ? mk("path", { class: i === 3 ? "nf hi" : "nf" }, g) : null);
  const paths = LINES.map((_, i) => far[i] || near[i]);

  const prof = (x) => 13 * Math.exp(-((x / L) ** 6)) + 10 * Math.exp(-(((x + 5) / 15) ** 4));
  const sp = spring(REST);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    LINES.forEach(([y0, h], i) => {
      const pts = [];
      for (let x = -70; x <= 94; x += 3) {
        const e = Math.exp(-(((x + 4) / 34) ** 2)), sy = Math.sign(y0) || 0;
        let z = h, y = y0;
        if (sy === 0) z = lerp(h, prof(x) + 3, (0.15 + 0.85 * s) * Math.exp(-(((x + 4) / 40) ** 2)));
        else y = y0 + sy * (W + 6 - Math.abs(y0) * 0.4) * e * (1.1 - 0.6 * s);
        if (x > L) { const d = (x - L) * s; y += (sy || 0) * d * 0.7; z += (h > 20 ? 0.5 : -0.1) * d; }
        pts.push(P(x, clamp(y, -42, 44), clamp(z, 2, 60)));
      }
      paths[i].setAttribute("d", open(pts));
    });
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  const T = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(T.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.abs(x) > 96 || Math.abs(y) > 44) return leave();
    sp.t = clamp((x + 96) / 192, 0, 1) * (top / 100);
    read.textContent = Math.round(20 + sp.t * 280) + " km/h";
    T.wake();
  }
  function leave() { sp.t = REST * (top / 100); read.textContent = "rest"; T.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "windtunnelcar",
  means: "A car in a wind tunnel before a fan: the pointer along the tunnel sets wind speed, and the smoke lines hug the car and fan out behind.",
  rules: [3, 5, 8],
  range: [60, 100, 100],
  tour: [[140, 174], [200, 204], [284, 246], null],
  mount,
});
