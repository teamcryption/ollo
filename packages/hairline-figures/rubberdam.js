/**
 * Rubber dam: a dentist's U-shaped dam frame lying flat, with eight prongs
 * round it and a rubber sheet hooked over them, punched with a row of tooth
 * holes. The pointer is the tooth pushing through: the sheet stretches toward
 * it, the pull falling off with distance, so the near holes slide furthest and
 * the edges bow while the prongs hold. At rest the sheet sags a little.
 * The slider is how hard the sheet can stretch.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, lerp, poly, prism, proj, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZF = 3, ZS = 6, SIG = 24, REST = [-6, 10, 4];
const PRONGS = [[-37.5, -34], [-37.5, -6], [-37.5, 22], [-14, 33.5], [14, 33.5], [37.5, 22], [37.5, -6], [37.5, -34]];
const HOLES = [[-20, -4], [-12, 6], [-3, 11], [6, 11], [15, 6], [22, -4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-41, -37, 0], [41, -37, 0], [41, 37, 0], [-41, 37, 0], [-41, -37, 10], [41, 37, 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const out = [[-41, -37], [-41, 37], [41, 37], [41, -37], [34, -37], [34, 30], [-34, 30], [-34, -37]];
  const U = fillet(out, [1.5, 14, 14, 1.5, 1.5, 8, 8, 1.5]);
  mk("path", { class: "sil", d: poly(U.map(([x, y]) => P(x, y, 0))) }, g);
  mk("path", { class: "sil", d: poly(U.map(([x, y]) => P(x, y, ZF))) }, g);
  const sheet = mk("path", { class: "sil" }, g);
  const holes = HOLES.map(() => mk("path", { class: "nf" }, g));
  const prongs = PRONGS.map((q) => ({ q, s: solid(g) })).sort((a, b) => a.q[0] + a.q[1] - (b.q[0] + b.q[1]));
  for (const p of prongs) { mk("g", {}, g).appendChild(p.s.g); put(p.s, prism(P, front, circ(2.4, 16).map((c) => ({ ...c, u: c.u + p.q[0], v: c.v + p.q[1] })), null, ZF, 10)); }
  const mark = flatDot(g, C, 1.3, "dot");
  place(mark, P(PRONGS[3][0], PRONGS[3][1], 10));
  const px = spring(REST[0]), py = spring(REST[1]), amp = spring(REST[2]);
  let last = "", over = null, gain = value;

  const pull = (x, y, w0 = 1) => {
    const dx = px.x - x, dy = py.x - y, d = Math.hypot(dx, dy) || 1, w = Math.min(amp.x * gain * Math.exp(-(d * d) / (2 * SIG * SIG)) * w0, d * 0.7);
    return [x + (dx / d) * w, y + (dy / d) * w];
  };
  function draw() {
    const key = px.x.toFixed(2) + py.x.toFixed(2) + amp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const ring = [];
    for (let i = 0; i < PRONGS.length; i++) {
      const a = PRONGS[i], b = PRONGS[(i + 1) % PRONGS.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -my, ny = mx, nn = Math.hypot(nx, ny) || 1;
      const sag = i === PRONGS.length - 1 ? 0.16 : 0.08;
      for (let k = 0; k < 8; k++) {
        const t = k / 8, bow = Math.sin(Math.PI * t), x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t);
        const ix = x - (mx / Math.hypot(mx, my || 1)) * sag * len * bow, iy = y - (my / Math.hypot(mx || 1, my)) * sag * len * bow;
        ring.push(P(...pull(ix, iy, bow), ZS));
      }
    }
    sheet.setAttribute("d", poly(ring));
    HOLES.forEach(([x, y], i) => { const [hx, hy] = pull(x, y); holes[i].setAttribute("d", poly(circ(2.6, 20).map((c) => P(hx + c.u, hy + c.v * 1.25, ZS)))); });
  }
  const B = register(stage, (dt) => { const a = stepS(px, dt), b = stepS(py, dt), c = stepS(amp, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y, a] = over ?? REST;
    px.t = x; py.t = y; amp.t = a;
    let near = -1, bd = Infinity;
    if (over) HOLES.forEach(([hx, hy], i) => { const d = Math.hypot(hx - x, hy - y); if (d < bd) { bd = d; near = i; } });
    holes.forEach((h, i) => h.setAttribute("class", i === near ? "nf hi" : "nf"));
    mark.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? `${(a * gain).toFixed(0)} mm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZS);
      over = Math.abs(x) > 52 || Math.abs(y) > 48 ? null : [clamp(x, -32, 32), clamp(y, -30, 28), 5 + 7 * clamp(Math.hypot(x, y) / 40, 0, 1)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { gain = v; last = ""; draw(); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "rubberdam",
  means: "A rubber dam on its U frame: the sheet stretches toward the pointer, near holes sliding furthest, while the prongs hold its edge.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[280, 175], [200, 200], [120, 175], null],
  mount,
});
