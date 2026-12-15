/**
 * Hair salon: a two-wall salon with two styling stations, each an arched
 * mirror over a shelf with a swivel chair before it, a backwash basin on the
 * left wall and a third chair under a hood dryer. The pointer is the client
 * walking in: every chair turns on its own spring to face it, and the nearest
 * is bright. At rest the chairs stand a little askew, one bright. The slider
 * is how quickly the chairs follow.
 *
 * The pattern: a continuous aim (a spring on an angle per chair); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, H = 78;

/** The room's kit: boxes, drums, wall panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const shell = (to) => {
    box(to, -W - 4, -W - 4, W, W, -5, 0, 2);
    box(to, -W - 4, -W - 4, -W, W, 0, H, 0.8);
    box(to, -W, -W - 4, W, -W, 0, H, 0.8);
  };
  return { P, front, box, drum, onX, onY, line, bar, shell, at };
}
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const S = 1.8;
const CHAIRS = [[0, -14, -0.35], [40, -12, 2.2], [-20, 32, 0.35]], FAV = 0;
const PARTS = [[-11, -12, 12, 12, 15, 21, 5], [-10, -15.5, 8, -12, 20, 30, 1.6], [-10, 12, 8, 15.5, 20, 30, 1.6], [-16, -13, -11, 13, 17, 43, 2.4], [11, -2, 14, 2, 5, 17, 1.2], [13, -8, 19, 8, 4, 6.5, 2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const { P, front, box, drum, onX, onY, line, bar, shell, at } = kit(C, S);
  const g = mk("g", {}, svg);
  shell(g);
  // the styling stations: an arched mirror in its frame, a shelf, bottles
  for (const x of [2, 40]) {
    const arch = (r) => [P(x - r, -W, 30), ...Array.from({ length: 25 }, (_, i) => P(x - r * Math.cos(i * Math.PI / 24), -W, 54 + r * Math.sin(i * Math.PI / 24))), P(x + r, -W, 30)];
    mk("path", { class: "sil", d: poly(arch(15)) }, g);
    mk("path", { d: poly(arch(12.5)) }, g);
    line(g, [[x - 7, -W, 42], [x + 3, -W, 60]]); line(g, [[x - 2, -W, 40], [x + 7, -W, 56]]);
    box(g, x - 16, -W, x + 16, -46, 22, 26, 1.5);
    drum(g, x - 11, -52, 1.8, 26, 35); drum(g, x - 5, -52, 1.8, 26, 32); drum(g, x + 11, -52, 2.4, 26, 31);
  }
  // the backwash: a basin on its pedestal at the left wall, with tap and reclined seat
  box(g, -W, -38, -42, -22, 0, 22, 3);
  box(g, -W, -41, -38, -19, 22, 30, 5);
  mk("path", { d: poly(rrect(-53, -38, -41, -22, 5, 8).map((q) => P(q.u, q.v, 30))) }, g);
  mk("path", { class: "nf sil", d: open([[-56, -30, 30], [-56, -30, 38], [-54, -30, 40], [-50, -30, 40], [-49, -30, 37]].map((q) => P(...q))) }, g);
  // towels on a shelf on the left wall
  box(g, -W, 4, -W + 12, 44, 46, 49, 1);
  for (const y of [8, 21, 34]) for (const z of [51.6, 56.6]) mk("path", { class: "sil", d: bar([[-W + 3, y, z], [-W + 9, y, z], [-W + 3, y + 7, z], [-W + 9, y + 7, z]], 2.4) }, g);

  const chairs = CHAIRS.map(([x, y, rest], k) => ({ k, x, y, rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN }));
  for (const ch of chairs) {
    if (ch.k === 2) { box(g, -50, 22, -34, 38, 0, 3, 5); drum(g, -42, 30, 1.6, 3, 60); }
    drum(g, ch.x, ch.y, 11, 0, 3); drum(g, ch.x, ch.y, 2.6, 3, 15);
    ch.slots = PARTS.map(() => solid(g));
    if (ch.k === 2) {
      // the hood dryer: an arm from its post and a dome over the sitter's head
      mk("path", { class: "sil", d: bar([[-42, 30, 61], [-26, 30, 61]], 2) }, g);
      const ring = (r, z) => circ(r, 40).map((q) => P(-24 + q.u, 30 + q.v, z));
      mk("path", { class: "sil", d: poly(hull([[12, 47], [12.5, 51], [12, 56], [10, 61], [6.5, 64.5], [2, 66]].flatMap(([r, z]) => ring(r, z)))) }, g);
      mk("path", { class: "nf lo", d: open(circ(12.4, 60).filter((q) => front(q)).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((q) => P(-24 + q.u, 30 + q.v, 50))) }, g);
    }
  }
  function draw(ch) {
    const a = ch.sp.x, c = Math.cos(a), s = Math.sin(a);
    if (Math.abs(a - ch.drawn) < 1e-4) return;
    ch.drawn = a;
    const turn = (ring) => ring.map((q) => ({ u: ch.x + q.u * c - q.v * s, v: ch.y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const depth = (p) => { const u = (p[0] + p[2]) / 2, v = (p[1] + p[3]) / 2; return p === PARTS[0] ? 0 : u * (c + s) + v * (c - s); };
    // the parts go into the paint slots far to near
    PARTS.slice().sort((p, q) => depth(p) - depth(q)).forEach((p, i) => {
      const [r, n] = rings(p[0], p[1], p[2], p[3], p[6], 0.9);
      put(ch.slots[i], prism(P, front, turn(r), turn(n), p[4], p[5]));
    });
  }
  const B = register(stage, (dt) => { let m = false; for (const ch of chairs) { if (stepS(ch.sp, dt)) m = true; draw(ch); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = chairs[FAV];
    const dist = (ch) => Math.hypot(over[0] - ch.x, over[1] - ch.y);
    if (over) for (const ch of chairs) if (dist(ch) < dist(near)) near = ch;
    for (const ch of chairs) {
      const aim = !over ? ch.rest : dist(ch) < 4 ? ch.sp.t : Math.atan2(over[1] - ch.y, over[0] - ch.x);
      ch.sp.t += wrap(aim - ch.sp.t);
      for (const s of ch.slots) s.sil.classList.toggle("hi", ch === near);
    }
    read.textContent = over ? Math.round(((near.sp.t * 180 / Math.PI) % 360 + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 0).map((v) => clamp(v, -W, W)); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { for (const ch of chairs) { ch.sp.k = 100 * v; ch.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "salonroom",
  means: "A hair salon: the styling chairs and the one under the hood dryer turn to face the pointer, the nearest bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 250], [120, 190], [290, 190], null],
  mount,
});
