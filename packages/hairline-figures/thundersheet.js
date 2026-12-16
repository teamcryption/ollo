/**
 * Thunder sheet: a tall thin metal sheet hung by a batten from a wooden
 * gallows frame, with a grip bar under its free edge. The pointer shakes it:
 * its offset from the sheet's middle bends the sheet on a spring, and the
 * bend ripples down to the free edge, loudest at the bottom. At rest the
 * sheet hangs with a slight belly and the grip is bright. The read-out is
 * the roar in dB. The slider is how far the sheet bends.
 *
 * The pattern: a continuous bend (terrain's spring); the hit is a static
 * band round the sheet's rest outline, read by screen x.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 26, TOP = 98, BOT = 22, H = TOP - BOT, PX = 34, BAR = 112, REST = 3.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-PX - 4, -17, 0], [PX + 4, 17, 0], [-PX - 4, -4, BAR + 6], [PX + 4, 4, BAR + 6], [0, 14, BOT - 8], [0, -14, BOT - 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let bmax = 13 * value;
  const post = (x) => {
    const [fr, fi] = rings(x - 4, -16, x + 4, 16, 2, 0.8);
    put(solid(g), prism(P, front, fr, fi, 0, 4));
    const [pr, pi] = rings(x - 2.6, -2.6, x + 2.6, 2.6, 1.4, 0.6);
    put(solid(g), prism(P, front, pr, pi, 4, BAR));
  };
  post(-PX);
  mk("path", { class: "nf sil", d: seg(P(-18, 0, TOP + 4), P(-18, 0, BAR)) + seg(P(18, 0, TOP + 4), P(18, 0, BAR)) }, g);
  const sheet = mk("path", { class: "sil" }, g), edge = mk("path", { class: "nf lo" }, g);
  const stems = mk("path", { class: "nf sil" }, g), grip = solid(g);
  const [br, bi] = rings(-W - 2, -2, W + 2, 2, 1.2, 0.6);
  put(solid(g), prism(P, front, br, bi, TOP, TOP + 4));
  post(PX);
  const [cr, ci] = rings(-PX - 4, -3, PX + 4, 3, 1.6, 0.8);
  put(solid(g), prism(P, front, cr, ci, BAR, BAR + 6));

  const sp = spring(REST, { k: 100, c: 18 });
  let drawn = NaN, over = false;
  // the sheet's offset toward the viewer at (x, depth u from the batten)
  const dy = (b, x, u, ph) => b * (0.8 * u * u + 0.35 * u * Math.sin(Math.PI * 2.4 * u + x * 0.07 + ph));

  function draw() {
    const b = sp.x, ph = clamp(sp.v * 0.06, -1.2, 1.2);
    if (Math.abs(b - drawn) < 1e-3 && Math.abs(sp.v) < 1e-3) return;
    drawn = b;
    const pts = [], bottom = [], N = 16;
    for (let i = 0; i <= N; i++) { const u = i / N; pts.push(P(W, dy(b, W, u, ph), TOP - u * H)); }
    for (let i = 0; i <= N; i++) { const x = W - (2 * W * i) / N, q = [x, dy(b, x, 1, ph), BOT]; pts.push(P(...q)); bottom.push(P(q[0], q[1] + 1.2, q[2] - 0.6)); }
    for (let i = N; i >= 0; i--) { const u = i / N; pts.push(P(-W, dy(b, -W, u, ph), TOP - u * H)); }
    sheet.setAttribute("d", poly(pts));
    edge.setAttribute("d", open(bottom));
    const y = dy(b, 0, 1, ph);
    stems.setAttribute("d", seg(P(-6, y, BOT), P(-6, y, BOT - 5)) + seg(P(6, y, BOT), P(6, y, BOT - 5)));
    const [gr, gi] = rings(-10, y - 1.6, 10, y + 1.6, 1.2, 0.5);
    put(grip, prism(P, front, gr, gi, BOT - 8, BOT - 5));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the static band: the sheet's rest outline on screen, never the bent one
  const L = P(-W, 0, TOP), R = P(W, 0, BOT), mid = P(0, 0, (TOP + BOT) / 2);
  const x0 = Math.min(L[0], R[0]), x1 = Math.max(L[0], R[0]);
  const y0 = Math.min(P(W, 0, TOP)[1], L[1]) - 10, y1 = Math.max(P(-W, 0, BOT)[1], R[1]) + 24;
  function aim(p) {
    over = !!p && p[0] > x0 - 18 && p[0] < x1 + 18 && p[1] > y0 && p[1] < y1;
    sp.t = over ? clamp((p[0] - mid[0]) / ((x1 - x0) / 2), -1, 1) * bmax : REST;
    sheet.classList.toggle("hi", over);
    grip.sil.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(40 + (50 * Math.abs(sp.t)) / 18) + " dB" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { bmax = 13 * v; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "thundersheet",
  means: "A thunder sheet on a gallows frame: the pointer shakes it, and the metal bends and ripples down to its free edge.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[228, 174], [168, 150], [236, 205], null],
  mount,
});
