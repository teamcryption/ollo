/**
 * Stenotype: a court reporter's shorthand machine, a low wedge of a body with
 * two banks of keys on its deck, the four thumb keys before them, and the
 * paper tape rising out of its back, creased into folds. The pointer plays:
 * the key under it presses deepest and bright, its neighbours less, and each
 * new stroke feeds the tape up by a fold. At rest a chord is held, one key
 * bright. The slider is the reach, in key widths.
 *
 * The pattern: a continuous field over a grid of keys; the hit is on the
 * plane of the keys' resting tops, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 10, KW = 7, X0 = 6, BW = X0 * 2 + NC * KW, BD = 48, BH = 12, KH = 3.5, DEP = 2.4, TOPZ = BH + KH;
const ROWS = [[8, 17], [19, 28]], THUMB = [[3, 4], [5, 6]], TY = [32, 40];
const CHORD = { "0-3": 0.8, "1-4": 1, "0-6": 0.7 }, FAV = "1-4", TX0 = 30, TX1 = 56, TZ = 54, FOLD = 7;
const falloff = (u) => (u <= 0 ? 1 : u <= 0.5 ? 1 - u * 1.2 : u <= 1 ? 0.4 - (u - 0.5) * 0.8 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * KW, over = null, last = null;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, -6, 0], [BW, BD, 0], [BW, -6, 0], [0, BD, 0], [TX0, -4, BH + TZ], [TX1, -4, BH + TZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the paper tape behind, its folds scrolling up as it feeds
  const tape = solid(g), folds = mk("path", { class: "nf lo" }, tape.g);
  { const [o, i] = rings(TX0, -5, TX1, -3, 0.8, 0.4); put(tape, prism(P, front, o, i, BH - 4, BH + TZ)); }
  const body = solid(g);
  { const [o, i] = rings(0, 0, BW, BD, 5, 1.6); put(body, prism(P, front, o, i, 0, BH)); }
  mk("path", { class: "nf lo", d: seg(P(X0 - 2, BD, 4), P(BW - X0 + 2, BD, 4)) }, body.g);

  const keys = [];
  ROWS.forEach(([y0, y1], r) => { for (let c = 0; c < NC; c++) keys.push({ id: r + "-" + c, x0: X0 + c * KW + 0.6, x1: X0 + (c + 1) * KW - 0.6, y0, y1 }); });
  THUMB.forEach(([c0, c1], k) => keys.push({ id: "t" + k, x0: X0 + c0 * KW + 0.6, x1: X0 + (c1 + 1) * KW - 0.6, y0: TY[0], y1: TY[1] }));
  keys.sort((a, b) => a.x0 + a.y0 - (b.x0 + b.y0));
  for (const k of keys) {
    [k.ring, k.inner] = rings(k.x0, k.y0, k.x1, k.y1, 1.4, 0.6);
    k.cx = (k.x0 + k.x1) / 2; k.cy = (k.y0 + k.y1) / 2;
    k.rest = (CHORD[k.id] || 0) * DEP * 0.7;
    k.sp = spring(k.rest, { eps: 0.02 }); k.el = solid(g); k.drawn = NaN;
  }
  const feed = spring(0, { eps: 0.02 });
  let fdrawn = NaN;

  function draw(k) {
    const d = clamp(k.sp.x, 0, DEP);
    if (d === k.drawn) return;
    k.drawn = d;
    put(k.el, prism(P, front, k.ring, k.inner, BH - d, TOPZ - d));
  }
  function drawTape() {
    if (feed.x === fdrawn) return;
    fdrawn = feed.x;
    let d = "";
    for (let z = BH + ((feed.x * FOLD) % FOLD) + 1; z < BH + TZ - 1; z += FOLD) d += seg(P(TX0 + 1.5, -3, z), P(TX1 - 1.5, -3, z));
    folds.setAttribute("d", d);
  }
  const B = register(stage, (dt) => {
    let m = stepS(feed, dt);
    for (const k of keys) { if (stepS(k.sp, dt)) m = true; draw(k); }
    drawTape();
    return m;
  });
  bag.add(B.unregister);

  /** The key under a point of the keys' resting top plane, or the nearest within reach. */
  function under([x, y]) {
    let best = null, bd = Infinity;
    for (const k of keys) { const d = Math.hypot(clamp(x, k.x0, k.x1) - x, clamp(y, k.y0, k.y1) - y); if (d < bd) { bd = d; best = k; } }
    return bd < 3 ? best : null;
  }
  function retarget() {
    const hit = over ? under(over) : null;
    if (hit && hit !== last) feed.t += 1;
    last = hit;
    for (const k of keys) {
      k.sp.t = !over ? k.rest : k === hit ? DEP : DEP * 0.75 * falloff(Math.hypot(k.cx - over[0], k.cy - over[1]) / RAD);
      k.el.sil.classList.toggle("hi", over ? k === hit : k.id === FAV);
    }
    read.textContent = hit ? 180 + Math.round(hit.cx / BW * 60) + " wpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOPZ);
      over = x > -2 && x < BW + 2 && y > 2 && y < BD + 6 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  drawTape();
  retarget();
  return { set: (v) => { RAD = v * KW; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "stenotype",
  means: "A stenotype: keys near the pointer press, the one under it deepest, and each new stroke feeds the paper tape up.",
  rules: [1, 3, 5, 9],
  range: [1, 2, 3.5],
  tour: [[164, 154], [203, 189], [246, 213], null],
  mount,
});
