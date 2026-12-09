/**
 * Tape library: a cabinet whose face holds five columns of six cartridge
 * slots, each cartridge end showing a label line, and a robot picker on a
 * rail along the top: a carriage, a rod and a gripper hand. The pointer picks
 * the slot nearest it on the face: the picker slides to that column, the hand
 * drops to that row, and the cartridge is pulled out under it, after a delay
 * that grows with the distance travelled. At rest the picker holds one
 * cartridge half out, bright, and a few sit unevenly proud. The slider is the
 * delay per slot travelled.
 *
 * The pattern: one of many on a face (lockers); the hit is read on the
 * face plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 5, NR = 6, CW = 12, CH = 6, M = 6, BASE = 6, D = 26, IN = 0.8, OUT = 16, HALF = 7;
const W = 2 * M + NC * CW, TOPG = BASE + NR * CH, H = TOPG + 14, FAV = [3, 3];
const PROUD = (c, r) => [0.6, 1.8, 0.6, 0.9, 2.6, 0.6][(c * 4 + r * 3) % 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D + 12, 0], [0, 0, H], [W, 0, H], [0, D + OUT + 2, BASE + CH]], 200, 166);
  const P = proj(C), front = facing(C);
  const block = (el, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  const g = mk("g", {}, svg);
  block(solid(g), 0, 0, W, D, 3, 1.4, 0, H);                       // the cabinet
  mk("path", { class: "nf lo", d: seg(P(1.5, D, BASE - 2.5), P(W - 1.5, D, BASE - 2.5)) }, g);

  const carts = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
    const x0 = M + c * CW + IN, x1 = M + (c + 1) * CW - IN, z0 = BASE + r * CH + IN, z1 = BASE + (r + 1) * CH - IN;
    mk("path", { class: "nf lo", d: seg(P(x0, D, z0 - 0.3), P(x1, D, z0 - 0.3)) + seg(P(x0, D, z1 + 0.3), P(x1, D, z1 + 0.3)) }, g);
    carts.push({ c, r, x0, x1, z0, z1, rest: c === FAV[0] && r === FAV[1] ? HALF : PROUD(c, r) });
  }
  const cg = mk("g", {}, g);
  carts.forEach((t, k) => {
    t.k = k; t.el = solid(cg); t.lab = mk("path", { class: "nf lo" }, t.el.g); t.s = tween(t.rest); t.last = NaN;
  });
  // the picker: rail, hand, rod, carriage, in that order
  block(solid(g), 1, D, W - 1, D + 4, 1.6, 0.6, H - 8, H - 4);
  const hand = solid(g), rod = solid(g), car = solid(g);
  const px = tween(M + FAV[0] * CW + CW / 2), pz = tween(BASE + (FAV[1] + 1) * CH - IN);

  function drawCart(t, s) {
    const y = D + s, xm = (t.x0 + t.x1) / 2, zm = (t.z0 + t.z1) / 2;
    block(t.el, t.x0, D - 1, t.x1, y, 0.8, Math.min(0.6, s * 0.3), t.z0, t.z1);
    t.lab.setAttribute("d", seg(P(xm - 3, y, zm), P(xm + 3, y, zm)));
  }
  let lastP = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of carts) {
      const s = tval(t.s, now);
      if (s !== t.last) { drawCart(t, s); t.last = s; }
      if (!tdone(t.s, now)) moving = true;
    }
    // a cartridge standing out goes after the ones flush with the face
    const order = carts.slice().sort((a, b) => (a.last > 3) - (b.last > 3) || a.k - b.k).map((t) => t.k).join();
    if (order !== cg.dataset.o) { cg.dataset.o = order; for (const k of order.split(",")) cg.appendChild(carts[+k].el.g); }
    const x = tval(px, now), z = tval(pz, now), key = x.toFixed(2) + "," + z.toFixed(2);
    if (key !== lastP) {
      lastP = key;
      block(hand, x - 5.5, D - 0.5, x + 5.5, D + 9, 1.4, 0.6, z + 0.2, z + 3.6);
      block(rod, x - 1.2, D + 2.8, x + 1.2, D + 5.2, 1, 0.4, z + 3.6, H - 9);
      block(car, x - 5, D - 0.5, x + 5, D + 7, 1.6, 0.6, H - 10, H - 2);
    }
    return moving || !tdone(px, now) || !tdone(pz, now);
  });
  bag.add(B.unregister);

  /** The slot under the point, read on the cabinet's face plane (y = D), which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    if (x < M - 3 || x > W - M + 3 || z < BASE - 3 || z > TOPG + 3) return -1;
    return clamp(Math.floor((x - M) / CW), 0, NC - 1) * NR + clamp(Math.floor((z - BASE) / CH), 0, NR - 1);
  }

  let act = -2, at = carts.find((t) => t.rest === HALF);
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const to = a < 0 ? carts.find((t) => t.rest === HALF) : carts[a];
    const delay = (Math.abs(to.c - at.c) + Math.abs(to.r - at.r)) * stag;
    at = to;
    tset(px, M + to.c * CW + CW / 2, now, 0);
    tset(pz, to.z1, now, 0);
    carts.forEach((t) => {
      tset(t.s, t === to ? (a < 0 ? HALF : OUT) : t.rest === HALF ? PROUD(t.c, t.r) : t.rest, now, t === to ? delay : 0);
      t.el.sil.classList.toggle("hi", t === to);
    });
    read.textContent = a < 0 ? "rest" : "ABCDE"[to.c] + (NR - to.r);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tapelibrary",
  means: "A tape library: the robot picker slides to the slot nearest the pointer, drops its hand and pulls that cartridge out.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[142, 197], [171, 182], [247, 178], null],
  mount,
});
