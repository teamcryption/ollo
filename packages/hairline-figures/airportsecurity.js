/**
 * Airport security: a long belt running through an x-ray tunnel, a screen on
 * its roof, and the walk-through arch standing before it. The pointer along
 * the belt sends the trays through one after another; they queue at the near
 * end, vanish into the tunnel and bunch up past it. At rest one tray, bright,
 * is out and the next ones wait. The slider is how far down the belt the
 * pointer may send them.
 *
 * The pattern: one number drives a queue, each tray held between its slots.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const IN = 78, OUT = 115, TOP = 22, N = 5, HALF = 7.4, STEP = 15.6, GAP = 30;
const REST = 0.42;
// what each tray carries: x0, y0, x1, y1 about its middle, and a height
const LOAD = [[-4.6, -9, 4.6, 8, 15], [-5, -8, 5, 8, 4], [-4, -9, 4, 1, 20], [-4.8, -6, 4.8, 9, 11], [-4.4, -8, 4.4, 8, 18]];
const slot = (u, k) => clamp(lerp(68, 186 - (N - 1) * STEP + (N - 1) * GAP, u) - k * GAP, 68 - k * STEP, 186 - k * STEP);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-4, 100, -4], [198, 0, -4], [198, 100, -4], [-4, 0, TOP], [90, 14, 84], [24, 52, 88]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const shape = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, shape(...a)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));

  box(g, -4, 0, 198, 100, -4, 0, 4, 1.5);
  // the belt: a low bench, its running surface and its panels
  box(g, 0, 12, 194, 42, 0, TOP - 4, 2);
  box(g, -1, 11, 195, 43, TOP - 4, TOP, 2, 2);
  line(g, [39, 78, 117, 156].map((x) => seg(P(x, 42, 2), P(x, 42, TOP - 6))).join(""));
  const far = mk("g", {}, g);
  // the tunnel: hood, curtained mouth, a panel on its side
  box(g, IN, 9, OUT, 45, TOP - 4, 62, 5, 1.6);
  line(g, fx(OUT, 14, TOP, 40, 48, 2), "");
  line(g, [18.3, 22.6, 27, 31.3, 35.6].map((y) => seg(P(OUT, y, TOP + 1), P(OUT, y, 47))).join(""));
  line(g, fy(45, 85, 28, 108, 52, 2));
  // the screen on the roof, a case drawn on it
  box(g, 96, 24, 102, 28, 62, 66, 0.8, 0.4);
  box(g, 84, 23, 114, 28, 65, 85, 1.6);
  line(g, fy(28, 87, 68, 111, 82, 1), "");
  line(g, fy(28, 93, 70, 105, 77, 1.2) + open([P(96.5, 28, 77), P(96.5, 28, 79.4), P(101.5, 28, 79.4), P(101.5, 28, 77)]));
  const near = mk("g", {}, g);
  // a tape barrier past the belt
  const posts = [100, 136, 172];
  for (const x of posts) { box(g, x - 4, 74, x + 4, 82, 0, 1.6, 4, 0.8); box(g, x - 1.2, 76.8, x + 1.2, 79.2, 1.6, 27, 1.2, 0.4); }
  for (const x of [100, 136]) line(g, poly([...Array(9)].map((_, i) => P(x + 1.2 + i * 4.2, 78, 25 - 4 * Math.sin(i * Math.PI / 8))).concat([...Array(9)].map((_, i) => P(x + 34.8 - i * 4.2, 78, 21 - 4 * Math.sin(i * Math.PI / 8))))), "");
  // the arch
  box(g, 20, 52, 38, 94, 0, 1.6, 2);
  box(g, 23, 53, 35, 59, 1.6, 74, 1.6);
  box(g, 23, 87, 35, 93, 1.6, 74, 1.6);
  box(g, 22, 52, 36, 94, 73, 87, 2.4, 1.2);
  line(g, fx(36, 62, 77, 84, 83, 1.4));
  line(g, seg(P(35, 56, 10), P(35, 56, 66)) + seg(P(35, 90, 10), P(35, 90, 66)));

  const trays = LOAD.map((load, k) => ({ load, x: spring(slot(REST, k)), last: NaN }));
  // the tray nearest the far end is painted first
  for (let k = N - 1; k >= 0; k--) {
    const t = trays[k];
    t.parts = [far, near].map((side) => { const p = mk("g", {}, side); return { tray: solid(p), load: solid(p), grip: line(p, "", "nf") }; });
  }
  const cut = (s, x0, y0, x1, y1, z0, z1, r, b, lo, hi) => {
    const a = Math.max(x0, lo), c = Math.min(x1, hi);
    if (c - a < 1.8) { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); } else put(s, shape(a, y0, c, y1, z0, z1, r, Math.min(b, (c - a) / 2.5)));
  };
  function draw(t) {
    const x = t.x.x, [a, b, c, d, h] = t.load;
    if (x === t.last) return;
    t.last = x;
    t.parts.forEach((p, i) => {
      const lo = i ? OUT : -99, hi = i ? 999 : IN;
      cut(p.tray, x - HALF, 15, x + HALF, 39, TOP, TOP + 5, 2, 1.4, lo, hi);
      cut(p.load, x + a, 27 + b, x + c, 27 + d, TOP + 4, TOP + 4 + h, 1.8, 0.9, lo, hi);
      // a bag's handle, once the whole bag is in sight
      const m = 27 + (b + d) / 2, z = TOP + 4 + h;
      p.grip.setAttribute("d", h > 10 && x + a >= lo && x + c <= hi ? open([P(x, m - 3.4, z), P(x, m - 3, z + 3.4), P(x, m - 2, z + 4.2), P(x, m + 2, z + 4.2), P(x, m + 3, z + 3.4), P(x, m + 3.4, z)]) : "");
    });
  }
  const B = register(stage, (dt) => { let m = false; for (const t of trays) { if (stepS(t.x, dt)) m = true; draw(t); } return m; });
  bag.add(B.unregister);

  function send(u, wx) {
    trays.forEach((t, k) => { t.x.t = slot(u, k); });
    const out = trays.filter((t) => t.x.t > OUT + 3).length;
    // the tray in sight nearest the pointer; at rest, the one just through
    const seen = trays.map((t, k) => k).filter((k) => trays[k].x.t > OUT + 6 || trays[k].x.t < IN - 6);
    const lit = seen.reduce((a, k) => (Math.abs(trays[k].x.t - wx) < Math.abs(trays[a].x.t - wx) ? k : a), seen[0]);
    trays.forEach((t, k) => t.parts.forEach((p) => p.tray.sil.classList.toggle("hi", k === lit)));
    B.wake();
    return out;
  }
  function leave() { send(REST, 150); read.textContent = "rest"; }
  function move([px, py]) {
    const [wx] = unproj(C, px, py, TOP);
    const n = send(clamp((wx - 30) / 130, 0, 1) * reach, wx);
    read.textContent = n + (n === 1 ? " tray" : " trays");
  }
  trays.forEach(draw); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "airportsecurity",
  means: "An airport checkpoint: the pointer along the belt sends the trays through the x-ray tunnel one after another.",
  rules: [1, 3, 6, 8],
  range: [0.6, 1, 1],
  tour: [[130, 130], [220, 170], [300, 220], null],
  mount,
});
