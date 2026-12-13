/**
 * Franklin bells: a frame of two posts and a crossbar on a long base, a bell
 * hanging near each end and a small clapper ball on a thread between them.
 * The pointer, along the base, is which bell to ring: the clapper swings to
 * that side on a spring and counts each strike. At rest it leans toward the
 * right bell, which is bright. The slider is how far the clapper may swing.
 *
 * The pattern: a continuous lean (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.45, PX = 48, ZB = 6, ZBAR = 80, BX = 30, BTOP = 72, BH = 22, LEN = 36, RCL = 3.4;
const MAXA = Math.asin((BX - 9 - RCL) / LEN);
const PROFILE = [[0, 9.5], [0.12, 9], [0.35, 7], [0.7, 5], [1, 4.2]];
const disc = (x, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-PX - 6, -10, 0], [PX + 6, 10, 0], [PX + 6, -10, 0], [-PX - 6, 10, 0], [-PX - 2, 0, ZBAR + 5], [PX + 2, 0, ZBAR + 5]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-PX - 6, -10, PX + 6, 10, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  for (const x of [-PX, PX]) {
    put(solid(g), prism(P, front, disc(x, 4.5, 20), disc(x, 3.5, 20), ZB, ZB + 3));
    put(solid(g), prism(P, front, disc(x, 2.3, 16), disc(x, 1.5, 16), ZB + 3, ZBAR));
  }
  const [rr, ri] = rings(-PX - 3, -2.5, PX + 3, 2.5, 1.5, 0.6);
  put(solid(g), prism(P, front, rr, ri, ZBAR, ZBAR + 5));

  const bells = [-BX, BX].map((x) => {
    mk("path", { class: "nf", d: seg(P(x, 0, ZBAR), P(x, 0, BTOP + 2)) }, g);
    const s = solid(g), pts = [];
    for (const [t, r] of PROFILE) pts.push(...ringAt(P, disc(x, r), BTOP - BH + t * BH));
    pts.push(...ringAt(P, disc(x, 2.2, 16), BTOP + 2));
    s.sil.setAttribute("d", poly(hull(pts)));
    s.cr.setAttribute("d", open(ringAt(P, run(disc(x, 9.1), front), BTOP - BH + 2)));
    s.sil.classList.add("sil");
    return s;
  });
  // the clapper hangs between the bells, in front of the left one and behind the right
  const thread = mk("path", { class: "nf" }, g), ball = mk("path", { class: "sil" }, g);
  g.insertBefore(thread, bells[1].g);
  g.insertBefore(ball, bells[1].g);

  const al = spring(MAXA * 0.15);
  let last = NaN, count = 0, armed = true, over = null;
  function draw() {
    if (al.x === last) return;
    last = al.x;
    const c = P(LEN * Math.sin(al.x), 0, ZBAR - LEN * Math.cos(al.x));
    thread.setAttribute("d", seg(P(0, 0, ZBAR), c));
    ball.setAttribute("d", poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return [c[0] + RCL * S * Math.cos(t), c[1] + RCL * S * Math.sin(t)]; })));
    const hitBell = Math.abs(al.x) > MAXA * 0.9;
    if (hitBell && armed && over) { count++; armed = false; label(); }
    if (Math.abs(al.x) < MAXA * 0.6) armed = true;
  }
  const B = register(stage, (dt) => { const m = stepS(al, dt); draw(); return m; });
  bag.add(B.unregister);

  function label() { read.textContent = over ? count + " ×" : "rest"; }
  function retarget() {
    al.t = over ? clamp(over[0] / 30, -1, 1) * MAXA * amp : MAXA * 0.15;
    const side = al.t < 0 ? 0 : 1;
    bells.forEach((b, k) => b.sil.classList.toggle("hi", k === side));
    label();
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x) < PX + 30 && Math.abs(y) < 45 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "franklinbells",
  means: "Franklin bells: a clapper hangs between two bells on a frame, and swings to ring the one on the pointer's side, counting strikes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[262, 279], [138, 217], [262, 279], null],
  mount,
});
