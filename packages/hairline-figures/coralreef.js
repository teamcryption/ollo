/**
 * Coral reef: a block cut out of the sea, a boat on its surface and a reef of
 * staghorn, tube sponge, sea fan and brain coral on the sand below. Five fish
 * swim a ring round the reef and the boat keeps above them. The pointer turns the ring: moving across the
 * block sends the school round, and the fish that comes to the front is
 * bright. The slider is how far the school swims for one crossing.
 *
 * The pattern: a continuous turn (a spring on one angle), depth order redone
 * as fish pass behind the reef.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, open, poly, prism, proj, r2, rad, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 92, H = 80, N = 5, S = 1.72, CX = 62, CY = 50, REST = 8;
const ZS = [40, 29, 45, 32, 38];
const FISH = [[11, 0], [5, 5], [-2, 5.4], [-8, 1.6], [-14, 6], [-12.5, 0], [-14, -6], [-8, -1.6], [-2, -5.4], [5, -5]].map(([a, b]) => [a * 1.3, b * 1.3]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turn = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, H + 22], [W, 0, 0], [0, D, 0], [W, D, 0]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (to, pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 16).map((q) => [a + q.u, b + q.v]); };
  const limb = (to, a, b, ra, rb) => mk("path", { d: poly(hull(ball(a, ra).concat(ball(b, rb)))) }, to);

  // the water's cut sides, then the sand
  mk("path", { d: poly(hull(ringAt(P, rrect(0, 0, W, D, 5, 6), 0).concat(ringAt(P, rrect(0, 0, W, D, 5, 6), H)))), class: "sil" }, g);
  put(solid(g), prism(P, front, ...rings(0, 0, W, D, 5, 2), 0, 8));
  const sea = mk("g", {}, g), items = [];
  const coral = (x, y, build) => { const el = mk("g", {}, sea); build(el); items.push({ el, depth: x + y }); };

  coral(CX - 4, CY, (el) => { // staghorn on a rock, the middle of the ring
    const b = [CX, CY, 12];
    for (const [a, m, r] of [[[CX - 17, CY + 17, 38], [CX - 8, CY + 8, 20], 2.4], [[CX + 17, CY - 17, 38], [CX + 8, CY - 8, 20], 2.4], [[CX - 5, CY + 5, 46], [CX - 2, CY + 2, 22], 2.6], [[CX + 8, CY - 5, 43], [CX + 3, CY - 2, 23], 2.4]]) {
      limb(el, m, a, r + 0.5, r); limb(el, b, m, 4, r + 0.6);
    }
    mk("path", { d: poly(hull(ringAt(P, disc(CX, CY, 12), 8).concat(ringAt(P, disc(CX, CY, 9), 14), ringAt(P, disc(CX - 1, CY, 5), 17)))), class: "sil" }, el);
  });
  coral(18, 79, (el) => { // tube sponge
    for (const [x, y, r, h] of [[14, 72, 4.6, 38], [24, 78, 4.4, 29], [15, 83, 4, 22]]) {
      put(solid(el), prism(P, front, disc(x, y, r), disc(x, y, r), 8, h));
      mk("path", { d: poly(ringAt(P, disc(x, y, r - 1.6), h)), class: "nf" }, el);
    }
  });
  coral(98, 20, (el) => { // sea fan, flat to the viewer
    const at = (a, r) => [91 + 0.707 * r * Math.sin(a), 21 - 0.707 * r * Math.sin(a), 13 + r * Math.cos(a)];
    const rim = []; for (let k = 0; k <= 24; k++) { const a = rad(-105 + k * 8.75); rim.push(P(...at(a, 21 + 1.4 * Math.sin(k * 1.9)))); }
    mk("path", { d: poly(rim.concat([P(91, 21, 8)])), class: "sil" }, el);
    for (const a of [-72, -36, 0, 36, 72]) line(el, [[91, 21, 8], at(rad(a * 0.5), 9), at(rad(a), 18)]);
    for (const r of [10, 15]) line(el, Array.from({ length: 13 }, (_, k) => at(rad(-78 + k * 13), r)));
  });
  coral(97, 78, (el) => { // brain coral, at the near corner
    const pts = []; for (let k = 0; k <= 6; k++) { const t = rad(k * 15); pts.push(...ringAt(P, disc(96, 77, 13 * Math.cos(t)), 8 + 11 * Math.sin(t))); }
    mk("path", { d: poly(hull(pts)), class: "sil" }, el);
    for (const o of [-6, 0, 6]) line(el, Array.from({ length: 15 }, (_, k) => {
      const t = rad(8 + k * 7), r = Math.sqrt(Math.max(0, 1 - (o / 13) ** 2)), w = Math.sin(k * 1.7) * 0.9;
      return [96 + 0.707 * (13 * r * Math.cos(t) + o + w), 77 + 0.707 * (13 * r * Math.cos(t) - o - w), 8 + 11 * r * Math.sin(t)];
    }));
  });
  const fish = ZS.map((z, k) => {
    const el = mk("g", {}, sea), it = { el, depth: 0, k, z, body: mk("path", {}, el), gill: mk("path", { class: "nf lo" }, el) };
    items.push(it); return it;
  });

  // the surface and the boat on it
  const wave = rrect(0, 0, W, D, 5, 6), edge = [];
  wave.forEach((q, k) => { const n = wave[(k + 1) % wave.length], m = Math.hypot(n.u - q.u, n.v - q.v) > 30 ? 28 : 1; for (let j = 0; j < m; j++) edge.push(P(q.u + (n.u - q.u) * j / m, q.v + (n.v - q.v) * j / m, H + 1.5 * Math.sin(j / m * Math.PI * 8))); });
  mk("path", { d: poly(edge), class: "sil" }, g);
  for (const [x, y, l] of [[20, 70, 18], [76, 72, 20], [84, 20, 16]]) line(g, Array.from({ length: 13 }, (_, k) => [x + k * l / 12, y, H + Math.sin(k) * 0.9]));
  const boat = mk("g", {}, g);
  const deck = (s, z, bow) => fillet([[18, 30], [64, 30], [64 + bow, 40], [64, 50], [18, 50]].map(([x, y]) => P(44 + (x - 44) * s, 40 + (y - 40) * s, z)), [8, 14, 8, 14, 8], 5);
  mk("path", { d: poly(hull(deck(0.84, H, 8).concat(deck(1, H + 9, 20)))), class: "sil" }, boat);
  mk("path", { d: poly(deck(0.88, H + 9, 18)), class: "nf lo" }, boat);
  put(solid(boat), prism(P, front, ...rings(26, 34, 46, 46, 2, 0.8), H + 8, H + 20));
  put(solid(boat), prism(P, front, ...rings(23, 32, 50, 48, 2, 0.8), H + 20, H + 22));
  line(boat, [[30, 46, H + 12], [30, 46, H + 17], [42, 46, H + 17], [42, 46, H + 12], [30, 46, H + 12]]);

  const ang = spring(REST);
  let last = NaN, order = "";
  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    // the boat keeps above the school, along its own length
    const o = P(0, 0, 0), q = P(clamp((REST - ang.x) * 0.2, -10, 24), 7, 0);
    boat.setAttribute("transform", `translate(${r2(q[0] - o[0])} ${r2(q[1] - o[1])})`);
    for (const f of fish) {
      const a = rad(ang.x + f.k * 72 + 45), x = CX + 40 * Math.cos(a), y = CY + 33 * Math.sin(a);
      const c = Math.cos(a - Math.PI / 4), w = -0.707 * (c / Math.hypot(c, 0.3)) * 1.04, tilt = 0.12 * Math.sin(a * 2);
      const z = f.z - 10 * (1 - c); // lower as it passes behind the reef
      const at = ([u, v]) => P(x + u * w, y - u * w, z + v + u * tilt);
      f.depth = x + y;
      f.body.setAttribute("d", poly(fillet(FISH.map(at), [3, 8, 8, 3, 2, 3, 2, 3, 8, 8], 4)));
      f.gill.setAttribute("d", open([[4, 4], [2.6, 0], [4, -4]].map(at)) + open([[-3, 4.4], [-4.4, 0], [-3, -4.4]].map(at)));
    }
    const sorted = [...items].sort((a, b) => a.depth - b.depth), key = sorted.map((i) => items.indexOf(i)).join();
    if (key !== order) { order = key; for (const i of sorted) sea.append(i.el); }
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    ang.t = p ? REST + clamp((210 - p[0]) / 130, -1, 1) * turn : REST;
    let best = 0, bd = Infinity;
    for (const f of fish) { const d = Math.abs((((ang.t + f.k * 72) % 360) + 540) % 360 - 180); if (d < bd) { bd = d; best = f.k; } }
    for (const f of fish) f.body.setAttribute("class", f.k === best ? "sil hi" : "sil");
    read.textContent = p ? "fish " + (best + 1) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turn = v; }, destroy: bag.dispose };
}

hairline({
  name: "coralreef",
  means: "A block of sea with a boat above a coral reef: moving across it sends the fish round the reef and the boat along.",
  rules: [3, 5, 6, 8],
  range: [60, 130, 200],
  tour: [[110, 200], [270, 220], [200, 240], null],
  mount,
});
