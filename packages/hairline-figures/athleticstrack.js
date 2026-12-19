/**
 * Athletics track: an oval of three lanes round a grass field, with a high
 * jump mat and a winners' podium on the grass, and rows of hurdles across the
 * near straight. The hurdles stand up along the lane where the pointer is and fold
 * down away from it. At rest they rise in a low wave along the near straight,
 * its tallest one bright. The slider is how much of the track answers.
 *
 * The pattern: a field answering by distance, each part on its own spring; the
 * hit is on the track's fixed plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 200, D = 124, LANE = 13, XS = [58, 84, 110, 136], TALL = 24, FLAT = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, D, -5], [L, 0, -5], [L, D, -5], [0, 0, 8]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1.1, Math.min(x1 - x0, y1 - y0) * 0.3)), s = solid(g);
    put(s, prism(P, front, a, b, z0, z1));
  };
  const lane = (k) => rrect(5 + k * LANE, 5 + k * LANE, L - 5 - k * LANE, D - 5 - k * LANE, (D - 10) / 2 - k * LANE, 20);
  put(solid(g), prism(P, front, rrect(0, 0, L, D, D / 2, 22), null, -5, 0));
  for (let k = 0; k < 4; k++) mk("path", { class: k % 3 ? "nf lo" : "nf", d: poly(ringAt(P, lane(k), 0)) }, g);
  // the finish line
  mk("path", { class: "nf", d: [148, 151].map((x) => seg(P(x, D - 5 - 3 * LANE, 0), P(x, D - 5, 0))).join("") }, g);

  // hurdles: two legs, a foot each, and the striped board
  const hurdle = (x, k) => {
    const y = D - 5 - (2.5 - k) * LANE, q = mk("g", {}, g);
    return { x, y, q, legs: mk("path", { class: "nf" }, q), bar: mk("path", { class: "sil" }, q), bands: mk("path", { class: "nf lo" }, q), h: spring(FLAT), last: NaN };
  };
  const all = [];

  // on the grass: the high jump mat with its bar, then the podium
  box(76, 50, 104, 74, 0, 7, 3);
  mk("path", { class: "nf lo", d: seg(P(85, 50, 7), P(85, 74, 7)) + seg(P(95, 50, 7), P(95, 74, 7)) }, g);
  for (const y of [49, 75]) box(108, y - 1.2, 110.4, y + 1.2, 0, 19, 0.8);
  mk("path", { class: "nf", d: seg(P(110.4, 50, 15), P(110.4, 75, 15)) + seg(P(110.4, 50, 14), P(110.4, 75, 14)) }, g);
  box(130, 47, 142, 56, 0, 8, 1); box(130, 56, 142, 66, 0, 13, 1); box(130, 66, 142, 75, 0, 5, 1);
  for (let k = 0; k < 3; k++) for (const x of XS) all.push(hurdle(x, k));
  const STAR = all[2 * XS.length];

  const restH = (o) => FLAT + (TALL - FLAT - 4) * Math.exp(-(((o.x - 58) / 34) ** 2)) * (0.62 + 0.19 * (o.y - 85) / LANE);
  function shape(o) {
    if (Math.abs(o.h.x - o.last) < 0.02) return;
    const h = o.last = o.h.x, a = o.y - LANE / 2 + 1.4, b = o.y + LANE / 2 - 1.4, t = Math.min(5.5, h * 0.5);
    o.legs.setAttribute("d", [a + 1, b - 1].map((y) => open([P(o.x - 6, y, 0), P(o.x, y, 0), P(o.x, y, h - t)])).join(""));
    o.bar.setAttribute("d", poly(hull(rrect(a, h - t, b, h, 0.8, 4).flatMap((q) => [P(o.x, q.u, q.v), P(o.x + 1.2, q.u, q.v)]))));
    o.bands.setAttribute("d", [0.33, 0.67].map((u) => seg(P(o.x + 1.2, a + (b - a) * u, h - t), P(o.x + 1.2, a + (b - a) * u, h))).join(""));
  }
  const B = register(stage, (dt) => { let m = false; for (const o of all) { if (stepS(o.h, dt)) m = true; shape(o); } return m; });
  bag.add(B.unregister);
  function retarget() {
    let best = STAR, near = Infinity;
    for (const o of all) {
      if (!over) { o.h.t = restH(o); continue; }
      const d = Math.hypot(o.x - over[0], (o.y - Math.max(over[1], 86)) * 0.7), t = clamp(1 - d / reach, 0, 1);
      o.h.t = FLAT + (TALL - FLAT) * t * t * (3 - 2 * t);
      if (d < near) { near = d; best = o; }
    }
    for (const o of all) o.bar.classList.toggle("hi", o === best);
    read.textContent = over ? Math.round(best.x / 1.36) + " m" : "rest";
    B.wake();
  }
  for (const o of all) { o.h.x = o.h.t = restH(o); shape(o); }
  retarget();
  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 6); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "athleticstrack",
  means: "An athletics track: hurdles stand up along the lane near the pointer and fold down away from it.",
  rules: [1, 2, 3, 5],
  range: [34, 62, 90],
  tour: [[240, 245], [190, 215], [130, 185], null],
  mount,
});
