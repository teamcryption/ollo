/**
 * Iceberg section: the sea cut straight down through the middle of an iceberg,
 * the small tip above the water and the great keel below it, with a little ship
 * standing off. The pointer's height is how far the berg rides up, and its side
 * is which way it leans; the ship backs away and rings spread over the water.
 * At rest the berg leans a little and the tip is bright. The slider is how
 * freely it lifts.
 *
 * The pattern: a continuous pose (two springs), read against a fixed frame:
 * the pointer is taken in viewBox units, so nothing lifts out from under it.
 */
const {
  Cam, circ, clamp, fillet, fit, hull, open, poly, proj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 76, DEEP = 92, Q = Math.SQRT1_2;
// the berg on the cut face: across, height; the first run is the tip, then the keel
const BERG = [[-27, 0], [-23, 13], [-15, 17], [-8, 33], [0, 27], [7, 38], [16, 20], [22, 14], [28, 0], [43, -12], [47, -30], [36, -43], [33, -58], [15, -68], [4, -78], [-13, -70], [-21, -54], [-39, -44], [-46, -24], [-38, -8]];
const FACETS = [[[-8, 33], [-5, 14], [-12, 0], [-18, -22], [-39, -44]], [[7, 38], [5, 16], [12, 2], [8, -18], [-18, -22]], [[16, 20], [12, 2]], [[8, -18], [30, -24], [47, -30]], [[8, -18], [2, -46], [15, -68]], [[-18, -22], [-8, -46], [2, -46]], [[-8, -46], [-13, -70]], [[30, -24], [33, -58]], [[-38, -8], [-18, -22]]];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.78;
  let lift = value;
  const C = Cam(45, 0.5, S);
  /** u across the cut, v back from it, z up: the cut faces the reader square on. */
  const W = (u, v, z) => [(u - v) * Q, (-u - v) * Q, z];
  fit(C, [W(-R, 0, -DEEP), W(R, 0, -DEEP), W(0, 0, 47)], 200, 164);
  const P0 = proj(C), P = (u, v, z) => P0(...W(u, v, z)), g = mk("g", {}, svg);

  // the sea: half a round of water, then its cut face with rounded feet
  const arc = (r, n = 48) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos(Math.PI * i / n), r * Math.sin(Math.PI * i / n)]);
  mk("path", { class: "sil", d: poly(arc(R).map(([u, v]) => P(u, v, 0))) }, g);
  const rings = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));
  const ship = mk("g", {}, g), shipEls = { hull: mk("path", { class: "sil" }, ship), deck: mk("path", { class: "lo" }, ship), house: mk("path", { class: "sil" }, ship), win: mk("path", { class: "nf lo" }, ship), funnel: mk("path", { class: "sil" }, ship) };
  mk("path", { class: "sil", d: poly(fillet([[-R, 0], [R, 0], [R, -DEEP], [-R, -DEEP]], [0.01, 0.01, 12, 12], 6).map(([u, z]) => P(u, 0, z))) }, g);
  // swell lines in the cut water, clear of the berg
  const wave = (u0, u1, z) => open(Array.from({ length: 17 }, (_, i) => { const u = u0 + (u1 - u0) * i / 16; return P(u, 0, z + 1.1 * Math.sin(i / 16 * Math.PI * 4)); }));
  mk("path", { class: "nf lo", d: wave(-70, -55, -14) + wave(56, 70, -22) + wave(-66, -50, -56) + wave(48, 66, -60) + wave(-62, -42, -78) + wave(34, 52, -80) }, g);
  // the sea floor and two fish that give the keel its size
  const fish = (u, z, k) => {
    const a = Array.from({ length: 22 }, (_, i) => [u + 4.6 * k * Math.cos(i / 22 * 6.283), z + 2 * Math.abs(k) * Math.sin(i / 22 * 6.283)]);
    mk("path", { class: "nf", d: poly(a.map(([x, y]) => P(x, 0, y))) + open([[u - 4.2 * k, z], [u - 7.4 * k, z + 2.4], [u - 7.4 * k, z - 2.4], [u - 4.2 * k, z]].map(([x, y]) => P(x, 0, y))) }, g);
  };
  fish(-58, -35, 1); fish(-47, -65, 0.8); fish(58, -42, -1);

  const berg = mk("g", {}, g), body = mk("path", { class: "sil" }, berg), facets = mk("path", { class: "nf lo" }, berg), tip = mk("path", { class: "nf sil" }, berg), line = mk("path", { class: "nf" }, berg);
  const up = spring(0), tilt = spring(-0.07), off = spring(0);
  const smooth = fillet(BERG, BERG.map(() => 2.2), 3);
  let last = "", over = null;

  function draw() {
    const h = up.x, a = tilt.x, o = off.x, key = [h, a * 60, o].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const c = Math.cos(a), s = Math.sin(a), M = ([u, z]) => [u * c + (z + 20) * s, -u * s + (z + 20) * c - 20 + h];
    const pts = smooth.map(M), n = pts.length;
    body.setAttribute("d", poly(pts.map(([u, z]) => P(u, 0, z))));
    facets.setAttribute("d", FACETS.map((f) => open(f.map(M).map(([u, z]) => P(u, 0, z)))).join(""));
    // where the waterline crosses the outline now: above it is the tip
    let cut = [], k0 = -1;
    pts.forEach((p, i) => { const q = pts[(i + 1) % n]; if ((p[1] < 0) !== (q[1] < 0)) { cut.push([p[0] + (q[0] - p[0]) * p[1] / (p[1] - q[1]), 0]); if (p[1] < 0) k0 = i + 1; } });
    const above = []; for (let i = 0; i < n; i++) { const p = pts[(k0 + i) % n]; if (p[1] < 0) break; above.push(p); }
    cut.sort((p, q) => p[0] - q[0]);
    const L = cut[0], E = cut[cut.length - 1];
    tip.setAttribute("d", open([L, ...above, E].map(([u, z]) => P(u, 0, z))));
    line.setAttribute("d", open([P(L[0], 0, 0), P(L[0] * 0.5 + E[0] * 0.5, 0, -1.2), P(E[0], 0, 0)]));
    rings.forEach((el, i) => { const r = Math.min(R - 3, Math.max(-L[0], E[0]) + (6 + o * 0.32) * (i + 1)); el.setAttribute("d", open(arc(r, 40).map(([u, v]) => P(u, v, 0)))); });
    // the ship, riding the rings back toward the rim
    const su = -38 - o * 0.2, sv = 39 + o * 0.05, bob = 1.4 * Math.sin(o / 5), A = (u, v, z) => P(su + u, sv + v, z + bob);
    const deck = (k, z) => fillet([[-15, 0], [-9, -4.5], [13, -4.5], [13, 4.5], [-9, 4.5]].map(([u, v]) => [u * k, v * k]), [1, 4, 2, 2, 4], 4).map(([u, v]) => A(u, v, z));
    shipEls.hull.setAttribute("d", poly(hull(deck(0.84, 0).concat(deck(1, 7))))); shipEls.deck.setAttribute("d", poly(deck(0.9, 7)));
    const box = (u0, u1, v, z0, z1) => poly(hull([[u0, -v], [u1, -v], [u1, v], [u0, v]].flatMap(([u, w]) => [A(u, w, z0), A(u, w, z1)])));
    shipEls.house.setAttribute("d", box(-1, 10, 2.8, 7, 14));
    shipEls.win.setAttribute("d", open([A(0.5, -2.8, 11), A(8.5, -2.8, 11)]));
    const pipe = (z) => circ(1.7, 14).map((q) => A(5.5 + q.u, q.v, z));
    shipEls.funnel.setAttribute("d", poly(hull(pipe(14).concat(pipe(20)))));
  }

  const B = register(stage, (dt) => { const a = stepS(up, dt), b = stepS(tilt, dt), c = stepS(off, dt); draw(); return a || b || c; });
  bag.add(B.unregister);
  function aim() {
    const q = over ? clamp((285 - over[1]) / 200, 0.1, 1) : 0;
    up.t = q * lift; off.t = q * lift; tilt.t = over ? clamp((over[0] - 200) / 110, -1, 1) * 0.2 : -0.07;
    tip.classList.toggle("hi", true);
    read.textContent = over ? Math.round(38 + up.t) + " m" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: ([x, y]) => { over = Math.abs(x - 200) < 160 && y > 20 && y < 305 ? [x, y] : null; aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "icebergsection",
  means: "The sea cut through an iceberg: the berg rides up and leans toward the pointer, and more of it clears the water.",
  rules: [1, 3, 5, 6],
  range: [10, 20, 26],
  tour: [[250, 100], [150, 130], [210, 230], null],
  mount,
});
