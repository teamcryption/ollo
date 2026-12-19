/**
 * Flipperdinger: the blow-pipe toy. A stem with a flat mouthpiece runs into
 * an upright bowl; a wire rises from the bowl's back rim to a hoop above it,
 * and a light ball rides the air jet between them. The pointer's height over
 * the bowl sets how hard the jet blows: the ball floats up toward the hoop,
 * and at the top it sits in it. At rest the ball hovers low, bright. The
 * slider is the jet's strength (how high the ball can go).
 *
 * The pattern: a continuous value on a spring, read from the pointer's screen
 * height against the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, prism, proj, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** An oriented rounded box: centre c, unit axes ex ey ez, half sizes; the crease sits on the +ez face. */
function obox(P, c, ex, ey, ez, hx, hy, hz, r, b = 1) {
  const at = (rg, w) => rg.map((q) => P(...[0, 1, 2].map((j) => c[j] + ex[j] * q.u + ey[j] * q.v + ez[j] * w)));
  const ring = rrect(-hx, -hy, hx, hy, r), inner = rrect(-hx + b, -hy + b, hx - b, hy - b, Math.max(0.3, r - b));
  const keep = (q) => dot3([0, 1, 2].map((j) => ex[j] * q.nu + ey[j] * q.nv), V) > 0;
  return { sil: poly(hull(at(ring, -hz).concat(at(ring, hz)))), crease: open(at(run(inner, keep), hz)) };
}

const BX = 28, BR = 11, BTOP = 34, HZ = 84, HR = 10.5, BALL = 7.5, LOW = BTOP + 9, REST = 0.18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let blow = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-68, -6, 8], [-68, 6, 8], [BX + BR, 0, 6], [BX - BR, -HR - 4, HZ + 2], [BX + HR, HR, HZ], [BX - BR, 0, 6]], 200, 166);
  const P = proj(C);
  const front = (q) => q.nu * Math.SQRT1_2 + q.nv * Math.SQRT1_2 >= -1e-6;
  const g = mk("g", {}, svg);
  // the wire: up from the bowl's back rim, then in to the hoop
  put(solid(g), obox(P, [BX, -BR + 1, (BTOP + HZ) / 2], [0, 0, 1], [1, 0, 0], [0, 1, 0], (HZ - BTOP) / 2 + 1, 1.1, 1.1, 1, 0.4));
  put(solid(g), obox(P, [-11, 0, 14], [1, 0, 0], [0, 1, 0], [0, 0, 1], 39, 4.4, 4.4, 4, 1.2));
  put(solid(g), obox(P, [-58, 0, 14], [1, 0, 0], [0, 1, 0], [0, 0, 1], 9, 6, 2.6, 2.4, 1));
  put(solid(g), prism(P, front, disc(BX, 0, BR - 3, 32), disc(BX, 0, BR - 4.4, 32), 6, 12));
  put(solid(g), prism(P, front, disc(BX, 0, BR), disc(BX, 0, BR - 1.6), 12, BTOP));
  mk("path", { d: poly(ringAt(P, disc(BX, 0, 3.4, 20), BTOP)), class: "nf lo" }, g);
  const jet = mk("path", { class: "nf dash" }, g);
  const hoopRing = (r) => disc(BX, 0, r, 48);
  const arc = (keep) => open(ringAt(P, run(hoopRing(HR), keep), HZ)) + open(ringAt(P, run(hoopRing(HR - 1.8), keep), HZ));
  const hoopBack = mk("path", { d: arc((q) => !front(q)), class: "nf sil" }, g);
  const ball = mk("path", { class: "sil" }, g);
  const hoopFront = mk("path", { d: arc(front), class: "nf sil" }, g);
  const sp = spring(REST);
  let last = NaN, on = false;
  const top = () => LOW + (HZ - LOW) * Math.min(1, blow);
  function draw(c) {
    if (c === last) return;
    last = c;
    const z = LOW + (top() - LOW) * c, pts = [];
    for (let i = -4; i <= 4; i++) { const a = (i / 4) * (Math.PI / 2); pts.push(...ringAt(P, disc(BX, 0, BALL * Math.cos(a), 24), z + BALL * Math.sin(a))); }
    ball.setAttribute("d", poly(hull(pts)));
    jet.setAttribute("d", open([P(BX, 0, BTOP), P(BX, 0, z - BALL)]));
    const caught = on && z > HZ - 5;
    ball.classList.toggle("hi", !caught);
    hoopFront.classList.toggle("hi", caught);
    hoopBack.classList.toggle("hi", caught);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  const yLo = P(BX, 0, BTOP)[1], yHi = P(BX, 0, HZ)[1], cx = P(BX, 0, 0)[0];
  function setBlow(c) {
    on = c !== null;
    sp.t = on ? c : REST;
    last = NaN;
    const z = LOW + (top() - LOW) * sp.t;
    read.textContent = on ? `${Math.round((z - BTOP) / 4)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => setBlow(Math.abs(sx - cx) < 60 && sy < yLo + 30 && sy > yHi - 40 ? clamp((yLo - sy) / (yLo - yHi), 0, 1) : null),
    leave: () => setBlow(null),
  }));
  draw(REST);
  setBlow(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { blow = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "flipperdinger",
  means: "A blow-pipe toy: the pointer's height sets the air jet, and the ball floats up toward the wire hoop and sits in it at the top.",
  rules: [1, 3, 4, 8],
  range: [0.4, 1, 1.2],
  tour: [[280, 180], [280, 133], [280, 95], null],
  mount,
});
