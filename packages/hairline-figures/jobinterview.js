/**
 * Job interview: an office with a high-backed chair behind the desk, a laptop,
 * a CV folder turned to the interviewer, and one lone chair on the near side.
 * The pointer pulls the candidate's chair out from the desk, the door
 * swings open with it and the interviewer's chair rolls back to greet. At rest the chair stands tucked in, bright, the door ajar. The
 * slider is how far it can be pulled.
 *
 * The pattern: a continuous value (a spring on one slide); the hit is on the
 * seat's own fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 54, H = 68, S = 1.95, REST = 3, SEAT = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pr = (x0, y0, x1, y1, z0, z1, r = 1) => { const m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...a) => { const s = solid(to); put(s, pr(...a)); return s; };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const drum = (to, x, y, R, z0, z1) => { const at = (q) => ({ ...q, u: q.u + x, v: q.v + y }); put(solid(to), prism(P, front, circ(R, 32).map(at), R > 3 ? circ(R - 1, 32).map(at) : null, z0, z1)); };

  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // a wide window with its blind half down, and a clock on the other wall
  onY(g, -W, -30, 22, 32, 60, 1, "sil");
  onY(g, -W, -27.5, 24.5, 29.5, 57.5, 0.8);
  line(g, [[1, -W, 24.5], [1, -W, 42]]);
  for (const z of [54, 50, 46, 42]) line(g, [[-27.5, -W, z], [29.5, -W, z]], z === 42 ? "nf" : "nf lo");
  mk("path", { class: "sil", d: poly(circ(8, 40).map((q) => P(-W, -24 + q.u, 50 + q.v))) }, g);
  line(g, [[-W, -24, 55.5], [-W, -24, 50], [-W, -20.5, 48]], "nf");
  // the doorway and its leaf, hinged at the far jamb
  onX(g, -W, 10, 0, 40, 55, 0.8, "sil");
  onX(g, -W, 12, 0, 38, 53, 0.6);
  const leaf = mk("path", { class: "sil" }, g), panels = mk("path", { class: "nf lo" }, g), knob = mk("circle", { class: "dot m", r: 2 }, g);

  // a plant in the far right corner
  drum(g, 43, -43, 6, 0, 13);
  for (const [a, l, h] of [[2.4, 9, 20], [-0.8, 10, 18], [3.9, 7, 25], [0.8, 7, 21], [1.6, 3, 28]]) {
    const dx = Math.cos(a), dy = Math.sin(a), b = P(43, -43, 13), t = P(43 + dx * l, -43 + dy * l, 13 + h), nx = (t[1] - b[1]) * 0.17, ny = (b[0] - t[0]) * 0.17;
    const pt = (u, w) => [b[0] + (t[0] - b[0]) * u + nx * w, b[1] + (t[1] - b[1]) * u + ny * w];
    const side = (k) => Array.from({ length: 9 }, (_, i) => pt(i / 8, k * Math.sin((i / 8) ** 0.8 * Math.PI)));
    mk("path", { class: "", d: poly([...side(1), ...side(-1).reverse().slice(1, -1)]) }, g);
  }

  // the interviewer's chair: five-foot base, column, seat, arms, tall back
  const boss = mk("g", {}, g);
  drum(boss, 4, -27, 9, 0, 2.5); drum(boss, 4, -27, 1.6, 2.5, 15);
  box(boss, -6, -37, 14, -33, 20, 52, 1.8);
  box(boss, -7, -35, 15, -17, 15, 20, 4);
  for (const x of [-9, 14]) box(boss, x, -32, x + 3, -19, 25, 28, 1.2);
  // the desk: pedestal, panel, top; laptop and folder on it
  box(g, -27, -15, -10, 5, 0, 22, 1); box(g, -10, -12, 30, -10, 4, 22, 0.5); box(g, 30, -15, 33, 5, 0, 22, 0.8);
  box(g, -30, -18, 36, 8, 22, 25.5, 2);
  for (const z of [8, 15]) line(g, [[-25, 5, z], [-12, 5, z]]);
  box(g, -21, -13, -2, -1, 25.5, 26.5, 1);
  { const h = hull([[-21, -1, 26.5], [-2, -1, 26.5], [-21, 3, 39], [-2, 3, 39], [-21, 4, 39], [-2, 4, 39], [-2, 0, 26]].map((q) => P(...q))); mk("path", { class: "sil", d: poly(fillet(h, h.map(() => 2))) }, g); }
  box(g, 11, -14, 30, 4, 25.5, 26.5, 1);
  mk("path", { class: "", d: poly(rrect(13, -12, 28, 2, 0.6, 4).map((q) => P(q.u, q.v, 27))) }, g);
  mk("path", { class: "nf", d: poly(rrect(15, -10, 20, -4.5, 0.6, 4).map((q) => P(q.u, q.v, 27))) }, g);
  for (const [x0, x1, y] of [[22, 26.5, -9], [22, 26.5, -6], [15, 26.5, -2], [15, 24, 0.4]]) line(g, [[x0, y, 27], [x1, y, 27]]);

  // the candidate's chair on its dashed track, and a briefcase beside it
  const track = mk("path", { class: "nf dash" }, g), ch = mk("g", {}, g);
  const legs = [0, 1, 2, 3].map(() => solid(ch)), seat = solid(ch), posts = [solid(ch), solid(ch)], back = solid(ch);
  for (const s of [seat, back]) s.sil.classList.add("hi");
  box(g, 30, 24, 36, 45, 0, 15, 1.5);
  line(g, [[36, 25.5, 10], [36, 43.5, 10]]);
  mk("path", { class: "nf sil", d: open([[33, 30, 15], [33, 30.6, 18.4], [33, 32, 19], [33, 37, 19], [33, 38.4, 18.4], [33, 39, 15]].map((q) => P(...q))) }, g);

  const sp = spring(REST);
  let drawn = NaN, over = null;
  function draw() {
    const p = sp.x;
    if (Math.abs(p - drawn) < 1e-3) return;
    drawn = p;
    const y = 3 + p, x = -7;
    [[x + 1, y + 1], [x + 17, y + 1], [x + 1, y + 16], [x + 17, y + 16]].forEach(([u, v], i) => put(legs[i], pr(u, v, u + 2, v + 2, 0, SEAT - 3, 0.7)));
    put(seat, pr(x, y, x + 20, y + 18, SEAT - 3, SEAT, 3));
    posts.forEach((s, i) => put(s, pr(x + 3 + i * 12, y + 16, x + 5 + i * 12, y + 18, SEAT, 25, 0.7)));
    put(back, pr(x, y + 15.5, x + 20, y + 18.5, 23, 44, 1.4));
    track.setAttribute("d", [x + 2, x + 18].map((u) => open([P(u, 8, 0), P(u, 50, 0)])).join(""));
    const o = P(0, 0, 0), m = P(0, -p * 0.45, 0);
    boss.setAttribute("transform", "translate(" + (m[0] - o[0]).toFixed(2) + " " + (m[1] - o[1]).toFixed(2) + ")");
    const a = clamp(p / 28, 0, 1.1) * 1.4, s = Math.sin(a), c = Math.cos(a), L = 25.5;
    const q = (u, z, t = 0) => P(-W + 0.4 + u * s + t * c, 12.2 + u * c - t * s, z);
    const h = hull([q(0, 0.5), q(L, 0.5), q(L, 52.5), q(0, 52.5), q(0, 0.5, 1.6), q(L, 0.5, 1.6), q(L, 52.5, 1.6), q(0, 52.5, 1.6)]);
    leaf.setAttribute("d", poly(h));
    panels.setAttribute("d", [[6, 23], [28, 47]].map(([z0, z1]) => poly([q(4, z0, 1.6), q(L - 5, z0, 1.6), q(L - 5, z1, 1.6), q(4, z1, 1.6)])).join(""));
    place(knob, q(L - 2.6, 25.5, 1.6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over, 0, value);
    read.textContent = over === null ? "rest" : Math.round(sp.t * 2.5) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], SEAT)[1] - 12; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "jobinterview",
  means: "A job interview: the candidate's chair pulls out from the desk to the pointer as the office door swings open.",
  rules: [1, 3, 5, 8],
  range: [16, 29, 32],
  tour: [[149, 223], [180, 207], [131, 227], null],
  mount,
});
