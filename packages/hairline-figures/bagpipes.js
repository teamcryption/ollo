/**
 * Bagpipes: a tartan-covered bag with three drones rising from its top over
 * the shoulder, a blowpipe toward the player and a chanter hanging from the
 * far end. The pointer near the bag fills it: the closer, the fuller it
 * swells, the drones and pipes riding out on its surface. At rest the bag is
 * half full and the bass drone is bright. The slider is how full it can get.
 *
 * The pattern: one continuous value on a spring (stretch); the hit is the
 * distance to the bag's resting centre, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const CEN = [0, 0, 46], AX = [38, 21, 18], REST = 0.4, FLOOR = 0.08, FAV = 2;
// pipes: o = where on the bag (a direction), d = which way, L = length, r = bore, cup = top bell
const PIPES = [
  { o: [-0.55, -0.25, 0.8], d: [-0.5, -0.3, 1], L: 40, r: 1.9, bead: 0.55, cup: 3.1 },
  { o: [-0.12, -0.3, 0.95], d: [-0.12, -0.5, 1], L: 48, r: 1.9, bead: 0.55, cup: 3.1 },
  { o: [0.3, -0.3, 0.9], d: [0.3, -0.6, 1], L: 64, r: 2.2, bead: 0.5, cup: 3.6 },
  { o: [-0.15, 0.75, 0.65], d: [-0.15, 1, 0.6], L: 28, r: 1.4, bead: 1, cup: 2.2 },
  { o: [0.88, 0.25, -0.4], d: [0.5, 0.25, -1], L: 42, r: 2.1, r1: 2.9, bead: 0, cup: 3.9, holes: 1 },
];
const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const nrm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sc = (s) => 0.72 + 0.4 * s;
function base(p, s) { const o = nrm(p.o), f = sc(s); return add(CEN, [AX[0] * o[0] * f, AX[1] * o[1] * f, AX[2] * o[2] * f]); }

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value / 100;
  const C = Cam(45, 0.5, 1.8);
  const ext = [];
  for (const s of [0, 1]) {
    const f = sc(s);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) ext.push(add(CEN, [AX[0] * f * sx, AX[1] * f * sy, 0]));
    ext.push(add(CEN, [0, 0, AX[2] * f]), add(CEN, [0, 0, -AX[2] * f]));
    for (const p of PIPES) ext.push(add(base(p, s), nrm(p.d), p.L + 6));
  }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const u0 = unproj(C, 200, 160, 0), u1 = unproj(C, 200, 160, 10);
  const V = nrm([u1[0] - u0[0], u1[1] - u0[1], 10]);
  const g = mk("g", {}, svg);
  const bagSil = mk("path", { class: "sil" }, g), tartan = mk("path", { class: "nf lo" }, g);
  // pipes far to near, each: stock, bore, bead, cup
  const pipes = PIPES.map((p, k) => ({ ...p, k, dd: nrm(p.d), depth: dot(add(base(p, REST), nrm(p.d), p.L / 2), V) }))
    .sort((a, b) => a.depth - b.depth);
  for (const p of pipes) {
    const pg = mk("g", {}, g);
    p.els = ["bore", "stock", "bead", "cup"].map(() => mk("path", { class: "sil" }, pg));
    p.lip = mk("path", { class: "nf lo" }, pg);
    p.dots = p.holes ? [0, 1, 2, 3].map(() => mk("circle", { r: 1.1, class: "dot off" }, pg)) : [];
  }

  function frame(d) {
    const e1 = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = cross(d, e1);
    return (c, r, n = 14) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, e = add(e1, e2, 0).map((_, j) => e1[j] * Math.cos(t) + e2[j] * Math.sin(t));
      return { p: add(c, e, r), n: e };
    });
  }
  function tube(el, ring, a, b, r0, r1) {
    el.setAttribute("d", poly(hull(ring(a, r0).concat(ring(b, r1)).map((q) => P(...q.p)))));
  }

  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const f = sc(s), [a, b, c] = AX.map((v) => v * f), pts = [], lines = [];
    const surf = (u, w) => add(CEN, [a * Math.cos(w) * Math.cos(u), b * Math.cos(w) * Math.sin(u), c * Math.sin(w)]);
    const vis = (q) => dot([(q[0] - CEN[0]) / a / a, (q[1] - CEN[1]) / b / b, (q[2] - CEN[2]) / c / c], V) > 0.002;
    for (let i = 0; i <= 10; i++) for (let j = 0; j < 24; j++) pts.push(P(...surf((j / 24) * Math.PI * 2, -Math.PI / 2 + (i / 10) * Math.PI)));
    bagSil.setAttribute("d", poly(hull(pts)));
    const trace = (fn) => {
      let run = [];
      for (let i = 0; i <= 40; i++) { const q = fn((i / 40) * Math.PI * 2); if (vis(q)) run.push(P(...q)); else { if (run.length > 1) lines.push(open(run)); run = []; } }
      if (run.length > 1) lines.push(open(run));
    };
    for (const t of [-0.52, -0.42, 0.12, 0.22, 0.62]) trace((u) => { const k = Math.sqrt(1 - t * t); return [CEN[0] + a * t, CEN[1] + b * k * Math.cos(u), CEN[2] + c * k * Math.sin(u)]; });
    for (const t of [-0.3, -0.18, 0.4, 0.52]) trace((u) => { const k = Math.sqrt(1 - t * t); return [CEN[0] + a * k * Math.cos(u), CEN[1] + b * k * Math.sin(u), CEN[2] + c * t]; });
    tartan.setAttribute("d", lines.join(""));
    for (const p of pipes) {
      const o = base(p, s), d = p.dd, ring = frame(d), tip = add(o, d, p.L), [bore, stock, bead, cup] = p.els;
      tube(bore, ring, o, tip, p.r, p.r1 || p.r);
      tube(stock, ring, o, add(o, d, 5), p.r + 1.4, p.r + 1.4);
      if (p.bead) tube(bead, ring, add(o, d, p.L * p.bead), add(o, d, p.L * p.bead + 2.5), p.r + 1, p.r + 1);
      const c0 = p.k === 4 ? add(tip, d, -1) : tip, c1 = add(c0, d, p.k === 4 ? 5 : 6);
      tube(cup, ring, c0, c1, p.cup * 0.8, p.cup);
      const endRing = ring(dot(d, V) > 0 ? c1 : c0, p.cup * 0.7, 18).map((q) => P(...q.p));
      p.lip.setAttribute("d", dot(d, V) > 0 ? poly(endRing) : "");
      const nf = nrm(add(V, d, -dot(V, d)));
      p.dots.forEach((el, i) => { const q = P(...add(add(o, d, 12 + i * 6.5), nf, (p.r + (p.r1 - p.r) * (12 + i * 6.5) / p.L) * 0.9)); el.setAttribute("cx", q[0]); el.setAttribute("cy", q[1]); });
    }
  }

  const S = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(S, dt); draw(S.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  const ctr = P(...CEN);
  function setOn(on) {
    bagSil.classList.toggle("hi", on);
    pipes.find((p) => p.k === FAV).els.forEach((el) => el.classList.toggle("hi", !on));
  }
  setOn(false);
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dist = Math.hypot(sx - ctr[0], sy - ctr[1]);
      const s = FLOOR + (max - FLOOR) * clamp(1 - (dist - 24) / 150, 0, 1);
      S.t = s; setOn(true);
      read.textContent = Math.round(s * 100) + "%";
      B.wake();
    },
    leave: () => { S.t = REST; setOn(false); read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "bagpipes",
  means: "Bagpipes: the tartan bag swells fuller the nearer the pointer comes, its drones and chanter riding out on it.",
  rules: [1, 3, 5, 8],
  range: [60, 80, 100],
  tour: [[196, 141], [164, 131], [228, 226], null],
  mount,
});
