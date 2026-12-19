/**
 * Prayer wheel: a hand-held wheel, a slim handle with a collar, a round drum
 * banded top and bottom with a ring of studs round its waist, a domed cap
 * with a finial, and a weight on a short chain at the drum's side. The
 * pointer is where the drum turns: it spins on its axis on a spring until the
 * weight points at the pointer, and the weight swings out the further the
 * pointer is. At rest the weight hangs to the right, bright. The slider is how
 * far the weight can swing out.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const R = 15, Z0 = 44, Z1 = 72, WZ = 60, L = 15, NS = 10, REST = -0.35, B0 = 0.35;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 3.2);
  const ext = [[0, 0, 0], [0, 0, 92]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([(R + L) * Math.cos(a), (R + L) * Math.sin(a), WZ]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, circ(2.6, 20), circ(1.6, 20), 0, 38));
  put(solid(g), prism(P, front, circ(5, 24), circ(4, 24), 38, 42));
  const back = mk("g", {}, g);
  const drum = solid(g);
  put(drum, prism(P, front, circ(R, 48), circ(R - 1.4, 48), Z0, Z1));
  const fr = run(circ(R, 48), front);
  for (const z of [Z0 + 4, Z1 - 4]) mk("path", { d: open(ringAt(P, fr, z)), class: "nf lo" }, g);
  const studs = Array.from({ length: NS }, () => mk("circle", { class: "dot off", r: 0 }, g));
  const cap = ringAt(P, circ(R + 1, 48), Z1).concat(ringAt(P, circ(R + 1, 48), Z1 + 2), ringAt(P, circ(9, 32), Z1 + 7), ringAt(P, circ(4, 24), Z1 + 10));
  mk("path", { d: poly(hull(cap)), class: "sil" }, g);
  mk("path", { d: open(ringAt(P, run(circ(R, 48), front), Z1 + 2)), class: "nf lo" }, g);
  mk("path", { d: poly(hull(ringAt(P, circ(1.6, 16), Z1 + 10).concat(ringAt(P, circ(1.6, 16), Z1 + 17)))), class: "sil" }, g);
  const ball = [];
  for (const [r, z] of [[1, 0], [2.6, 1.5], [3, 3], [2.6, 4.5], [1, 6]]) ball.push(...ringAt(P, circ(r, 16), Z1 + 16 + z));
  mk("path", { d: poly(hull(ball)), class: "sil" }, g);
  const frontG = mk("g", {}, g);
  const wg = mk("g", {}, frontG), chain = mk("path", { class: "nf" }, wg), weight = mk("path", { class: "sil" }, wg);

  const ang = spring(REST), sw = spring(B0);
  let lastA = NaN, lastB = NaN, side = 1;
  function draw() {
    if (ang.x === lastA && sw.x === lastB) return;
    lastA = ang.x; lastB = sw.x;
    for (let i = 0; i < NS; i++) {
      const a = ang.x + (i / NS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const vis = front({ u: c, v: s, nu: c, nv: s }) && (c + s) > -0.2;
      studs[i].setAttribute("r", vis ? 1.3 : 0);
      place(studs[i], P(R * c, R * s, (Z0 + Z1) / 2));
    }
    const c = Math.cos(ang.x), s = Math.sin(ang.x), b = clamp(sw.x, 0, 1.4);
    const ax = (R + 0.5) * c, ay = (R + 0.5) * s, wx = ax + c * L * Math.sin(b), wy = ay + s * L * Math.sin(b), wz = WZ - L * Math.cos(b);
    chain.setAttribute("d", seg(P(ax, ay, WZ), P(wx, wy, wz + 2.5)));
    const pts = [];
    for (const [r, z] of [[1, -3], [2.6, -2], [3.2, 0], [2.6, 2], [1, 3]]) pts.push(...ringAt(P, disc(wx, wy, r, 16), wz + z));
    weight.setAttribute("d", poly(hull(pts)));
    const ns = front({ u: c, v: s, nu: c, nv: s }) ? 1 : -1;
    if (ns !== side) { side = ns; (ns > 0 ? frontG : back).appendChild(wg); }
  }

  const B = register(stage, (dt) => { const a = stepS(ang, dt), b = stepS(sw, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    if (p) {
      const [x, y] = p, r = Math.hypot(x, y), th = Math.atan2(y, x), s = clamp(r / 40, 0.3, 1);
      ang.t = ang.t + wrap(th - ang.t);
      sw.t = B0 + 1.0 * s * amp;
      read.textContent = Math.round(20 + 70 * s * amp) + " rpm";
    } else { ang.t = ang.t + wrap(REST - ang.t); sw.t = B0; read.textContent = "rest"; }
    drum.sil.classList.toggle("hi", !!p);
    weight.classList.toggle("hi", !p);
    B.wake();
  }
  let over = null;
  aim(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], WZ); over = Math.hypot(x, y) > 80 ? null : [x, y]; aim(over); },
    leave: () => { over = null; aim(null); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "prayerwheel",
  means: "A hand-held prayer wheel: the drum spins on its axis toward the pointer and the weight on its chain swings out.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[105, 155], [277, 164], [200, 80], null],
  mount,
});
