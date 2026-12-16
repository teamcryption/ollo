/**
 * Hair steamer: a salon steamer on a wheeled pole, a water tank round the
 * pole and an open hood on an arm at the top. The pointer is where the hood
 * should face: it tilts and turns toward it on springs, and steam rises from
 * its mouth while the pointer stays. At rest the hood looks down and forward,
 * the tank's cap bright. The slider is how far the hood may tilt.
 *
 * The pattern: a continuous aim (spotlights), read from the screen point.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 112, HL0 = [11, 11, ZT + 7], L = 18, RM = 21, RP = -28;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [36, 36, ZT - 14], [0, 0, ZT + 52], [-14, 30, ZT + 20], [30, -14, ZT + 20]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (let k = 0; k < 5; k++) {
    const a = rad(20 + k * 72), x = 21 * Math.cos(a), y = 21 * Math.sin(a);
    put(solid(g), prism(P, front, disc(x, y, 3.2, 16), disc(x, y, 2, 16), 0, 5));
  }
  put(solid(g), prism(P, front, circ(24, 48), circ(22, 48), 5, 9));
  const tube = (a, b, r, n = 14) => {
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push(P(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), c[2])); }
    return poly(hull(pts));
  };
  mk("path", { class: "sil", d: tube([0, 0, 9], [0, 0, ZT], 2.2) }, g);
  put(solid(g), prism(P, front, circ(11, 40), circ(9, 40), 40, 64));
  const cap = solid(g);
  put(cap, prism(P, front, circ(4, 20), circ(2.8, 20), 64, 67.5));
  const armPts = [[0, 0, ZT - 2], [0, 0, ZT + 7], HL0].map((q) => P(...q));
  mk("path", { class: "nf sil", d: open(armPts) }, g);
  const wisps = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));
  const shell = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf" }, g);
  const pitch = spring(RP), yaw = spring(0), e = spring(0);
  let phase = 0, last = "";

  function draw() {
    const key = pitch.x.toFixed(2) + yaw.x.toFixed(2) + e.x.toFixed(3) + phase.toFixed(2);
    if (key === last) return;
    last = key;
    const p = rad(pitch.x), y = rad(45 + yaw.x);
    const d = [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)];
    const u = [-Math.sin(y), Math.cos(y), 0], v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (o, r) => Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2, q = (j) => HL0[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    const pts = [];
    for (let k = 0; k <= 5; k++) pts.push(...ring((k / 5) * L, 7 + (RM - 7) * Math.sin((k / 5) * Math.PI / 2)));
    shell.setAttribute("d", poly(hull(pts)));
    const m = ring(L, RM);
    mouth.setAttribute("d", poly(m));
    const c = [HL0[0] + d[0] * L, HL0[1] + d[1] * L, HL0[2] + d[2] * L];
    wisps.forEach((w, i) => {
      if (e.x < 0.02) { w.setAttribute("d", ""); return; }
      const o = (i - 1) * 8, line = [];
      for (let j = 0; j < 7; j++) {
        const h = j * 5 * e.x, s = Math.sin(phase + i * 2 + j * 0.9) * 2.5;
        line.push(P(c[0] + o * u[0] + s, c[1] + o * u[1] - s, c[2] + 6 + h));
      }
      w.setAttribute("d", open(line));
    });
  }

  const B = register(stage, (dt) => {
    const a = stepS(pitch, dt), b = stepS(yaw, dt), c = stepS(e, dt), on = e.x > 0.02;
    if (on) phase += dt * 3;
    draw();
    return a || b || c || on;
  });
  bag.add(B.unregister);

  const hc = P(HL0[0] + 8, HL0[1] + 8, HL0[2] - 6);
  function aim(pt) {
    const t = pt ? clamp((hc[1] - pt[1]) / 2.4 - 10, -lim - 15, lim * 0.6) : RP;
    pitch.t = t; yaw.t = pt ? clamp((pt[0] - hc[0]) / 3, -35, 35) : 0; e.t = pt ? 1 : 0;
    cap.sil.classList.toggle("hi", !pt);
    mouth.classList.toggle("hi", !!pt);
    read.textContent = pt ? Math.round(t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { lim = v; }, destroy: bag.dispose };
}

hairline({
  name: "hairsteamer",
  means: "A salon hair steamer on a wheeled pole: its hood tilts toward the pointer and steam rises from it.",
  rules: [1, 3, 5, 8],
  range: [15, 30, 40],
  tour: [[142, 60], [200, 114], [250, 160], null],
  mount,
});
