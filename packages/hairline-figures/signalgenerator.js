/**
 * Signal generator: a bench instrument, a wide rounded case with its front
 * panel toward us: a big frequency dial in a ring of ticks, a screen showing
 * the wave, two small knobs and an output jack. The pointer's place across
 * the case is the frequency: the dial turns to it on a spring and the wave
 * on the screen tightens with it. At rest the dial sits low, its index line
 * bright. The slider is how quickly the dial follows.
 *
 * The pattern: a continuous value on a spring (terrain), read from the
 * pointer's screen x against the case's fixed ends.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 40, Y = 18, H = 34, KX = -18, KZ = 17, KR = 10, REST = 0.3, A0 = 225, SPAN = 270;
const V = [0.61, 0.61, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-X, -Y, 0], [X, Y + 6, 0], [X, -Y, 0], [-X, Y + 6, 0], [-X, -Y, H], [X, -Y, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const F = (x, z, dy = 0) => P(x, Y + dy, z);

  /** A round rod from a to b, radius r: its hull, and the end facing us as the crease. */
  function rod(sol, a, b, r) {
    const ring = (c) => Array.from({ length: 32 }, (_, i) => {
      const t = (i / 32) * Math.PI * 2;
      return P(c[0] + r * Math.cos(t), c[1], c[2] + r * Math.sin(t));
    });
    const ra = ring(a), rb = ring(b), all = ra.concat(rb);
    sol.sil.setAttribute("d", poly(HL.hull(all)));
    sol.cr.setAttribute("d", poly(b[1] * V[1] > a[1] * V[1] ? rb : ra));
  }

  // the case
  const [cr, ci] = rings(-X, -Y, X, Y, 5, 1.4);
  const body = solid(g);
  put(body, prism(P, front, cr, ci, 0, H));
  // the panel: the dial's ring of ticks, the screen, the jack
  let ticks = "";
  for (let k = 0; k <= 10; k++) {
    const a = rad(A0 - (SPAN * k) / 10), r0 = KR + 1.6, r1 = KR + (k % 5 ? 2.8 : 3.8);
    ticks += seg(F(KX + r0 * Math.cos(a), KZ + r0 * Math.sin(a)), F(KX + r1 * Math.cos(a), KZ + r1 * Math.sin(a)));
  }
  const scr = rrect(2, 17, 34, 29, 2, 4).map((q) => F(q.u, q.v));
  const jack = Array.from({ length: 20 }, (_, i) => F(32 + 2.4 * Math.cos((i / 20) * 6.283), 8 + 2.4 * Math.sin((i / 20) * 6.283)));
  mk("path", { class: "nf lo", d: ticks + poly(scr) + poly(jack) }, body.g);
  const wave = mk("path", { class: "nf lo" }, body.g);
  // two small knobs, then the big dial and its index line
  for (const x of [8, 20]) { const s = solid(g); s.cr.classList.add("nf"); rod(s, [x, Y, 8], [x, Y + 3, 8], 3.2); }
  const dial = solid(g);
  dial.cr.classList.add("nf");
  rod(dial, [KX, Y, KZ], [KX, Y + 5, KZ], KR);
  const index = mk("path", { class: "nf hi" }, dial.g);

  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(t.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const a = rad(A0 - SPAN * v);
    index.setAttribute("d", seg(F(KX + 2.5 * Math.cos(a), KZ + 2.5 * Math.sin(a), 5), F(KX + (KR - 1.5) * Math.cos(a), KZ + (KR - 1.5) * Math.sin(a), 5)));
    const n = 1 + 6 * clamp(v, 0, 1), pts = [];
    for (let i = 0; i <= 80; i++) pts.push(F(5 + (26 * i) / 80, 23 + 3.4 * Math.sin((i / 80) * n * Math.PI * 2)));
    wave.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen x between the panel's fixed ends
  const xL = F(-X, KZ)[0], xR = F(X, KZ)[0];
  function aim(p) {
    let on = false;
    if (p) { const [x, y] = unproj(C, p[0], p[1], KZ); on = Math.abs(x) < X + 24 && Math.abs(y) < Y + 30; }
    const v = on ? clamp((p[0] - xL) / (xR - xL), 0, 1) : REST, f = 20 * Math.pow(1000, v);
    t.t = v;
    read.textContent = on ? (f < 1000 ? Math.round(f) + "Hz" : (f / 1000).toFixed(1) + "kHz") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "signalgenerator",
  means: "A bench signal generator: its frequency dial turns with the pointer across the case, and the wave on its screen tightens.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[95, 142], [192, 152], [248, 218], null],
  mount,
});
