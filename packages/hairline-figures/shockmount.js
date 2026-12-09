/**
 * Microphone shock mount: a studio microphone hung on elastic cords inside a
 * two-ring cradle, on a short stand. The pointer nudges it: the microphone
 * sways toward the pointer on a spring, the cords stretching on one side and
 * slackening on the other. At rest it hangs a little off centre, its head
 * bright. The slider is how far it may sway.
 *
 * The pattern: a continuous lean (terrain's spring, on an offset); the hit is
 * on the plane through the microphone's middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, ringAt, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RR = 20, Z1 = 34, Z2 = 56, MR = 6.2, M0 = 30, M1 = 60, HD = 74, MZ = 45, Q = Math.SQRT1_2;
const REST = [-1.4, 1], ANG = [0, 90, 180, 270].map((d) => (d * Math.PI) / 180);
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = 4 * value, over = null, lastKey = "";
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-RR, -RR, 0], [RR, RR, 0], [RR, -RR, 0], [-RR, RR, 0], [-8, -8, HD], [8, -8, HD], [-8, 8, HD], [-RR * Q, -RR * Q, Z2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = circ(RR, 64);
  // the stand: a foot, a pole, two struts up to the cradle's lower ring
  put(solid(g), prism(P, front, circ(18, 64), circ(16.8, 64), 0, 3));
  put(solid(g), prism(P, front, circ(1.8, 20), null, 3, Z1 - 8));
  const side = [[RR * Q, -RR * Q], [-RR * Q, RR * Q]];
  mk("path", { class: "nf sil", d: side.map(([x, y]) => seg(P(0, 0, Z1 - 8), P(x, y, Z1))).join("") }, g);
  // the cradle behind the microphone: both rings whole, and the post at the back
  mk("path", { class: "nf sil", d: poly(ringAt(P, ring, Z1)) + poly(ringAt(P, ring, Z2)) + seg(P(-RR * Q, -RR * Q, Z1), P(-RR * Q, -RR * Q, Z2)) }, g);
  const back = mk("path", { class: "nf" }, g);
  const body = solid(g), head = solid(g);
  const band = mk("path", { class: "nf lo" }, head.g);
  // the rings' near halves over it, then the near cords
  const frontArc = run(ring, front);
  mk("path", { class: "nf sil", d: open(ringAt(P, frontArc, Z1)) + open(ringAt(P, frontArc, Z2)) }, g);
  const near = mk("path", { class: "nf" }, g);
  const ox = spring(REST[0]), oy = spring(REST[1]);

  function draw() {
    const x = ox.x, y = oy.x, key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    put(body, prism(P, front, at(circ(MR, 32), x, y), null, M0, M1));
    put(head, prism(P, front, at(circ(MR + 1, 32), x, y), at(circ(MR, 32), x, y), M1, HD));
    band.setAttribute("d", open(ringAt(P, at(run(circ(MR + 1, 32), front), x, y), 67)));
    let b = "", f = "";
    for (const a of ANG) for (const z of [Z1, Z2]) {
      const s = seg(P(RR * Math.cos(a), RR * Math.sin(a), z), P(x + MR * Math.cos(a), y + MR * Math.sin(a), z));
      if (Math.cos(a) + Math.sin(a) > 0) f += s; else b += s;
    }
    back.setAttribute("d", b);
    near.setAttribute("d", f);
  }

  const B = register(stage, (dt) => { const a = stepS(ox, dt), b = stepS(oy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    let tx = REST[0], ty = REST[1];
    if (over) { const r = Math.hypot(...over) || 1, m = max * clamp(r / 24, 0.35, 1); tx = (over[0] / r) * m; ty = (over[1] / r) * m; }
    ox.t = tx; oy.t = ty;
    head.sil.classList.add("hi");
    read.textContent = over ? Math.hypot(tx, ty).toFixed(1) + " mm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], MZ); over = Math.hypot(x, y) < 60 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = 4 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "shockmount",
  means: "A microphone on elastic cords in a shock mount cradle: it sways toward the pointer, the cords stretching.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[256, 129], [120, 129], [200, 175], null],
  mount,
});
