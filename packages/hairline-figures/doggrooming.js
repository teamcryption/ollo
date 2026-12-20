/**
 * Dog grooming salon: a fluffy dog on the grooming table, a raised tub with a
 * tap against one wall, a mirror on the other, and a stand dryer. The dryer
 * swings round its post to the pointer; where it crosses the dog, the fur
 * fluffs out and blows away from it. At rest the dryer, bright, is parked
 * along the wall. The slider is how hard it blows.
 *
 * The pattern: a continuous aim on a spring; the hit is on the dryer's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Chains of balls [x, y, z, r], each joined to the next: the outline of a soft body. */
function chains(P, S, list, cut = 0) {
  const ball = (c) => { const q = P(c[0], c[1], c[2]), r = Math.max(0.1, c[3] * S - cut); return Array.from({ length: 20 }, (_, i) => [q[0] + r * Math.cos(i * Math.PI / 10), q[1] + r * Math.sin(i * Math.PI / 10)]); };
  return list.map((ch) => ch.length < 2 ? poly(hull(ball(ch[0]))) : ch.slice(1).map((b, i) => poly(hull(ball(ch[i]).concat(ball(b))))).join("")).join("");
}
/** A soft body: its strokes first, then its fill over them, so only the outer line is left. */
function soft(parent) {
  const sil = mk("path", { class: "sil" }, parent), fo = mk("path", { class: "fo" }, parent), mark = mk("path", { class: "nf lo" }, parent);
  return { sil, dress(P, S, list, d = "") { sil.setAttribute("d", chains(P, S, list)); fo.setAttribute("d", chains(P, S, list, 0.7)); mark.setAttribute("d", d); } };
}
/** A local frame: f forward, s to the side, h up, turned by deg and scaled by k. */
const frame = (x, y, z, deg, k = 1) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return (f, q, h, r = 0) => [x + k * (f * c - q * s), y + k * (f * s + q * c), z + k * h, k * r]; };

const W = 104, H = 70, POST = [90, 24], Z = 62, PARK = 192, DOG = [56, 60];
const TO = Math.atan2(DOG[1] - POST[1], DOG[0] - POST[0]) * 180 / Math.PI;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let blow = value;
  const S = 1.9, C = Cam(45, 0.5, S);
  fit(C, [[0, W, -5], [W, 0, -5], [W, W, -5], [0, 0, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const drum = (x, y, r, z0, z1, b = 1) => put(solid(g), prism(P, front, disc(x, y, r, 40), disc(x, y, r - b, 40), z0, z1));
  const line = (d, cls = "nf") => mk("path", { d, class: cls }, g);
  box(0, 0, W, W, 5, 2, -5, 0);
  line(poly(fillet([P(0, W - 3, 0), P(0, W - 3, H), P(0, 0, H), P(W - 3, 0, H), P(W - 3, 0, 0), P(W - 3, 4, 0), P(4, 4, 0), P(4, W - 3, 0)], [1, 4, 4, 4, 1, 1, 1, 1])), "sil");
  line(open([P(4, W - 4, H - 2), P(4, 4, H - 2), P(W - 4, 4, H - 2)]) + seg(P(4, 4, 0), P(4, 4, H - 2)), "nf lo");
  // a round mirror on the right wall; a shelf of bottles on the left
  const round = (r) => poly(Array.from({ length: 48 }, (_, i) => P(40 + r * Math.cos(i * Math.PI / 24), 4, 42 + r * Math.sin(i * Math.PI / 24))));
  line(round(17), "sil"); line(round(14), "nf lo"); line(seg(P(34, 4, 36), P(44, 4, 50)) + seg(P(40, 4, 36), P(46, 4, 45)), "nf lo");
  box(4, 46, 13, 90, 2, 1, 44, 46);
  for (const [y, r, h] of [[54, 3.6, 11], [65, 3, 8], [77, 3.8, 10]]) { drum(8.5, y, r, 46, 46 + h, 0.8); drum(8.5, y, 1.3, 46 + h, 49 + h, 0.4); }
  // the tub on its legs, with a tap and a hose over the rim
  for (const [x, y] of [[10, 54], [32, 54], [10, 92], [32, 92]]) drum(x, y, 2, 0, 10, 0.5);
  box(6, 48, 37, 98, 10, 1.4, 8, 28);
  { const [a, i] = rings(9.5, 51.5, 33.5, 94.5, 8, 1.4); line(poly(a.map((q) => P(q.u, q.v, 28)))); line(open(i.filter((q) => !front(q)).sort((p, q) => (p.u - p.v) - (q.u - q.v)).map((q) => P(q.u, q.v, 22))), "nf lo"); }
  const tap = soft(g);
  tap.dress(P, S, [[[7, 73, 28, 1.5], [7, 73, 37, 1.5], [10, 73, 40, 1.5], [15, 73, 39, 1.5], [17, 73, 35, 1.6]]]);

  // the stand's foot, then the table
  const foot = soft(g);
  foot.dress(P, S, [[-10, 110, 230].map((d) => [POST[0] + 11 * Math.cos(rad(d)), POST[1] + 11 * Math.sin(rad(d)), 1.6, 1.5])].flat().map((q) => [[...POST, 3, 1.7], q]).concat([[[...POST, 3, 1.7], [...POST, Z - 3, 1.5]]]));
  drum(58, 60, 13, 0, 3, 1.6); drum(58, 60, 4, 3, 19, 0.8); box(32, 44, 84, 76, 6, 2, 19, 22.5);

  const tail = soft(g), dog = soft(g), head = soft(g);
  const dryer = soft(g), air = mk("path", { class: "nf" }, g);
  const yaw = spring(PARK);
  let last = "";

  function draw() {
    const key = yaw.x.toFixed(2) + blow.toFixed(3);
    if (key === last) return;
    last = key;
    const hit = clamp(1 - Math.abs(yaw.x - TO) / 42, 0, 1), w = hit * hit * (3 - 2 * hit) * blow;
    // the fur streams away from the dryer: to the far side of the dog, and up
    const F = frame(DOG[0] - 2, DOG[1], 22.5, 4, 1.12), dx = Math.cos(rad(TO)), dy = Math.sin(rad(TO));
    const puff = (f, s, h, r, loose = 0.5) => { const q = F(f, s, h, r + w * 1.1 * loose); return [q[0] + dx * w * 8.5 * loose, q[1] + dy * w * 8.5 * loose, q[2] + w * 3 * loose, q[3]]; };
    const one = (...a) => [puff(...a)], leg = (f, s) => [[F(f, s, 12, 2.6), F(f, s, 3, 2.4)], one(f, s, 4, 3.9, 0.5), [F(f + 1, s, 1.8, 2), F(f + 2.6, s, 1.6, 1.8)]];
    tail.dress(P, S, [[F(-14, 0, 18, 2), puff(-19, 0, 26, 2, 0.6)], one(-19, 0, 29, 4.4, 1.2), one(-22, 1, 26, 3.6, 1.3), one(-17, -1, 32, 3.4, 1.4)]);
    dog.dress(P, S, [
      ...leg(-10, -4.5), ...leg(8, -4.5), ...leg(-10, 4.5), ...leg(8, 4.5), [F(-9, 0, 17, 8), F(7, 0, 18, 8.4)],
      ...[[-14, 4, 16], [-13, 3, 22], [-7, 4, 25], [0, 4, 26], [6, 3, 26], [-11, 6, 12], [-5, 7, 10.5], [1, 7, 10.5], [7, 6, 11], [12, 4, 14], [13, 2, 20], [11, 2, 25]].map(([f, s, h]) => one(f, s, h, 4, 0.8)),
    ], [[-8, 16], [-1, 19], [5, 15], [-3, 13]].map(([f, h]) => { const a = puff(f, 9, h, 1, 1), b = puff(f + 2, 9, h - 1.6, 1, 1), c = puff(f + 4, 9, h, 1, 1); return open([P(...a), P(...b), P(...c)]); }).join(""));
    const eye = (s) => { const q = P(...F(21, s, 32.6)); return seg(q, [q[0], q[1] + 1.6]); };
    head.dress(P, S, [
      [F(14, 0, 31, 6.2)], [F(18, 0, 30, 4), F(23.6, 0, 28.6, 2.8)], one(12, 1, 37, 4.4, 1.1), one(16, 0, 37.4, 4, 1), one(9, 0, 34, 4, 0.7),
      [F(13, 6, 33, 3), puff(11, 8.4, 25, 3.8, 1.3)], one(11, 8.2, 23, 3.8, 1.6), one(13, 6, 25, 2.6, 0.4),
    ], eye(3.6) + eye(-1.6) + (() => { const q = P(...F(26, 0, 30)); return poly([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [q[0] + 2.2 * Math.cos(i * 0.785), q[1] + 1.7 * Math.sin(i * 0.785)])); })());
    const D = frame(POST[0], POST[1], Z, yaw.x), o = (f, s, h) => P(...D(f, s, h));
    dryer.dress(P, S, [[D(-8, 0, 1, 6.4), D(8, 0, -0.5, 6.8)], [D(8, 0, -0.5, 6.4), D(18, 0, -1.6, 4.2), D(27, 0, -2.6, 3.8)], [D(0, 0, 0, 2.4), D(0, 0, -9, 2)]],
      [-6, -3, 0].map((f) => open([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = rad(-20 + i * 23); return o(f, 5.4 * Math.cos(a) * (Math.sin(rad(yaw.x - 45)) > 0 ? -1 : 1), 5.4 * Math.sin(a)); }))).join(""));
    air.setAttribute("visibility", yaw.x < PARK - 8 ? "visible" : "hidden");
    air.setAttribute("d", [-3.4, 0, 3.4].map((s) => open(Array.from({ length: 9 }, (_, i) => o(33 + i * 1.1 * (0.6 + blow * 0.5), s * (1 + i * 0.09), -3 + 0.9 * Math.sin(i * 0.9))))).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(yaw, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(a) {
    yaw.t = a ?? PARK;
    dryer.sil.classList.add("hi");
    read.textContent = a === null ? "rest" : Math.round(PARK - a) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], Z - 20), d = (Math.atan2(y - POST[1], x - POST[0]) * 180 / Math.PI + 360) % 360; aim(clamp(d > 300 ? 0 : d, 80, PARK)); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { blow = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "doggrooming",
  means: "A dog grooming salon: the stand dryer swings to the pointer, and the fluffy dog's fur puffs out and blows where it passes.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[195, 158], [200, 284], [160, 170], null],
  mount,
});
