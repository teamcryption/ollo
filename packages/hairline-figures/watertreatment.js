/**
 * Water treatment plant: two round clarifiers in front, each with a scraper
 * bridge across it, and behind them two domed digesters, the pump house and a
 * settling basin, all piped together. The bridges turn to face the pointer,
 * each from its own tank. At rest they stand at different angles, the left one
 * bright. The slider is how quickly the bridges follow.
 *
 * The pattern: parts turning to face a point, by the shortest way round.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: rounded, opaque solids and panels, projected by one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, Math.min(r, m / 2), Math.min(1, m * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...v) => { const s = solid(to); put(s, boxD(...v)); return s; };
  const taper = (to, foot, top, inner, z0, z1) => { const s = solid(to); put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) }); return s; };
  const cone = (to, x, y, R0, R1, z0, z1) => taper(to, at(circ(R0, 48), x, y), at(circ(R1, 48), x, y), at(circ(Math.max(R1 - 1.2, R1 * 0.6), 48), x, y), z0, z1);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  return { P, at, box, cone, onX, onY, line, bar };
}

const S = 1.66, TANKS = [[-43, 17], [37, 17]], R = 35, TOP = 13, REST = [-28, 62];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-84, 56, -5], [80, -56, -5], [80, 56, -5], [-84, -56, -5], [-60, -38, 46]], 200, 164);
  const { P, at, box, cone, onX, onY, line, bar } = kit(C, S);
  const g = mk("g", {}, svg), soft = (pts, r) => poly(fillet(pts, pts.map(() => r)));
  box(g, -84, -56, 80, 56, -5, 0, 6);
  const pipe = (p, q, r = 2.4) => mk("path", { class: "sil", d: bar([p, q], r) }, g);
  // digesters: a drum, a dome and a vent
  for (const x of [-64, -27]) {
    cone(g, x, -37, 15, 15, 0, 25);
    const dome = [0, 15, 30, 45, 60, 75, 90].flatMap((a) => at(circ(15.5 * Math.cos(rad(a)) + 0.01, 40), x, -37).map((q) => P(q.u, q.v, 25 + 11 * Math.sin(rad(a)))));
    mk("path", { class: "sil", d: poly(hull(dome)) }, g);
    mk("path", { class: "nf lo", d: poly(ringAt(P, at(circ(8, 40), x, -37), 34.4)) }, g);
    cone(g, x, -37, 2.6, 2.6, 36, 41);
  }
  // the pump house, and an open basin with its baffles
  box(g, -4, -52, 28, -26, 0, 24, 1.5);
  box(g, -6, -54, 30, -24, 24, 28, 2);
  onY(g, -26, 0, 0, 9, 16, 0.8); onY(g, -26, 13, 8, 24, 17, 0.8);
  onX(g, 28, -46, 8, -32, 17, 0.8);
  box(g, 37, -52, 76, -24, 0, 12, 3);
  mk("path", { d: poly(rrect(40, -49, 73, -27, 2, 6).map((q) => P(q.u, q.v, 12))) }, g);
  for (const [x, a, b] of [[48, -49, -33], [56, -43, -27], [64, -49, -33]]) line(g, [[x, a, 12], [x, b, 12]], "nf");
  // pipes from the back row to the tanks, and between the tanks
  pipe([-45, -22, 5], [-45, -10, 5]); pipe([34, -24, 5], [34, -8, 5]); pipe([-12, 17, 5], [4, 17, 5], 3);

  const bridges = TANKS.map(([x, y], i) => {
    const b = mk("g", {}, g);
    cone(b, x, y, R, R, 0, TOP);
    const circle = (r, cls) => mk("path", { class: cls, d: poly(ringAt(P, at(circ(r, 72), x, y), TOP)) }, b);
    circle(R - 3.2, ""); circle(R - 6.5, "nf lo");
    const p = (cls) => mk("path", { class: cls }, b);
    const wake = p("nf lo");
    cone(b, x, y, 6, 6, TOP, TOP + 4);
    const far = p("nf"), deck = p("sil"), plank = p("nf lo");
    cone(b, x, y, 4.2, 4.2, TOP + 7, TOP + 13);
    const near = p("nf"), cart = p("sil");
    return { x, y, wake, far, deck, plank, near, cart, a: spring(REST[i], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN };
  });
  function draw(b) {
    if (b.a.x === b.last) return;
    b.last = b.a.x;
    const t = rad(b.a.x), c = Math.cos(t), s = Math.sin(t), A = TOP + 3.5, Z = TOP + 7.5, L = R - 1, w = 4.2;
    const q = (u, v, z) => P(b.x + u * c - v * s, b.y + u * s + v * c, z);
    b.deck.setAttribute("d", soft(hull([-L, L].flatMap((u) => [-w, w].flatMap((v) => [A, Z].map((z) => q(u, v, z))))), 2));
    b.plank.setAttribute("d", [-w + 1.3, w - 1.3].map((v) => seg(q(-L + 1, v, Z), q(L - 1, v, Z))).join(""));
    const rail = (v) => seg(q(-L + 1, v, Z + 7), q(L - 1, v, Z + 7)) + [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => seg(q(k * (L - 1), v, Z), q(k * (L - 1), v, Z + 7))).join("");
    const k = c - s > 0 ? 1 : -1;
    b.far.setAttribute("d", rail(-w * k)); b.near.setAttribute("d", rail(w * k));
    b.cart.setAttribute("d", soft(hull([L - 6, L + 2].flatMap((u) => [-6, 6].flatMap((v) => [TOP + 1, Z + 3].map((z) => q(u, v, z))))), 4));
    // the still water closing behind each half of the bridge
    const arc = (r, from, len) => open(Array.from({ length: 25 }, (_, i) => { const e = from - len * i / 24; return P(b.x + r * Math.cos(e), b.y + r * Math.sin(e), TOP); }));
    b.wake.setAttribute("d", [0, Math.PI].map((h) => arc(24, t + h - 0.3, 1.5) + arc(18, t + h - 0.4, 1.1) + arc(12, t + h - 0.6, 0.7)).join(""));
  }
  const B = register(stage, (dt) => bridges.reduce((m, b) => { const n = stepS(b.a, dt); draw(b); return n || m; }, false));
  bag.add(B.unregister);
  const turn = (b, deg) => { b.a.t += ((deg - b.a.t) % 360 + 540) % 360 - 180; };
  const light = (k) => bridges.forEach((b, i) => [b.deck, b.cart].forEach((e) => e.classList.toggle("hi", i === k)));
  function leave() { bridges.forEach((b, i) => turn(b, REST[i])); light(0); read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const [wx, wy] = unproj(C, px, py, TOP), d = bridges.map((b) => Math.hypot(wx - b.x, wy - b.y)), k = d[0] <= d[1] ? 0 : 1;
    bridges.forEach((b, i) => { if (d[i] > 4) turn(b, Math.atan2(wy - b.y, wx - b.x) * 180 / Math.PI); });
    light(k);
    read.textContent = Math.round(((bridges[k].a.t % 360) + 360) % 360) + "°";
    B.wake();
  }
  bridges.forEach(draw); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { bridges.forEach((b) => { b.a.k = 100 * v; b.a.c = 18 * Math.sqrt(v); }); }, destroy: bag.dispose };
}

hairline({
  name: "watertreatment",
  means: "A water treatment plant: the scraper bridges over the two round clarifiers turn to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 200], [290, 240], [200, 130], null],
  mount,
});
