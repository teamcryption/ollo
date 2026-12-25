/**
 * Pharmacy robot: a tall shelf of medicine boxes, five rows of six, inside a
 * gantry frame on floor and top rails. The pointer picks a box on the shelf
 * face: the gantry runs to its column, the carriage rises to its row, the
 * gripper reaches in and the box slides out onto it, with the boxes around it
 * easing out a little, staggered. At rest one box stands half pulled, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many on a face (lockers); the hit is read on the
 * shelf's face plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 6, NR = 5, CW = 15, CH = 12, M = 4, BASE = 6, D = 18, OUT = 11, GY = D + 17;
const W = 2 * M + NC * CW, H = BASE + NR * CH + 2, FAV = [2, 2];
const GAPS = [2, 3.5, 1.6, 2.8, 4, 2.2, 3, 1.8];
const PROUD = [0, 1.4, 0, 0.6, 0, 2, 0.3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-6, 0, 0], [W + 6, 0, 0], [W + 6, GY + 3, 0], [-6, GY + 3, 0], [-6, 0, H + 8], [W + 6, 0, H + 8], [-6, GY + 3, H + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, par = g) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };

  blk(0, 0, W, 3, 0, H, 1, 0.5);
  blk(0, 0, M - 1, D, 0, H, 1, 0.5);
  blk(M - 1, 3, W - M + 1, D, 0, BASE, 1, 0.5);
  const boxes = [];
  for (let r = 0; r < NR; r++) {
    if (r > 0) blk(M - 1, 3, W - M + 1, D, BASE + r * CH - 1.4, BASE + r * CH, 0.6, 0.3);
    for (let c = 0; c < NC; c++) {
      const x0 = M + c * CW + 1, z0 = BASE + r * CH, k = c + 2 * r;
      const b = { c, r, x0, x1: x0 + CW - 2, z0, z1: z0 + CH - 1.4 - GAPS[k % 8], rest: c === FAV[0] && r === FAV[1] ? 8 : PROUD[(c * 3 + r * 5) % 7] };
      b.el = solid(g); b.mark = mk("path", { class: "nf lo" }, b.el.g);
      b.s = tween(b.rest); b.last = NaN;
      boxes.push(b);
    }
  }
  blk(M - 1, 3, W - M + 1, D, BASE + NR * CH - 1.4, H, 0.6, 0.3);
  blk(W - M + 1, 0, W, D, 0, H, 1, 0.5);
  // the gantry: floor rail, far post, gripper, mast, carriage, near post, top beam
  blk(-6, GY - 2.5, W + 6, GY + 2.5, 0, 2, 1, 0.5);
  blk(-6, GY - 2.5, -2, GY + 2.5, 2, H + 5, 1, 0.5);
  const grip = solid(g), mast = solid(g), carr = solid(g);
  blk(W + 2, GY - 2.5, W + 6, GY + 2.5, 2, H + 5, 1, 0.5);
  blk(-6, GY - 2.5, W + 6, GY + 2.5, H + 5, H + 8, 1, 0.5);

  function draw(b, s) {
    const y1 = D - 1 + s, [a, i] = rings(b.x0, 4, b.x1, y1, 1, Math.min(0.5, 0.2 + s * 0.1));
    put(b.el, prism(P, front, a, i, b.z0, b.z1));
    b.mark.setAttribute("d", seg(P(b.x0 + 1.6, y1, b.z1 - 2.4), P(b.x1 - 1.6, y1, b.z1 - 2.4)));
  }
  const gx = tween(M + FAV[0] * CW + CW / 2), gz = tween(BASE + FAV[1] * CH);
  let lastG = "";
  function drawG(x, z) {
    const key = x.toFixed(2) + z.toFixed(2);
    if (key === lastG) return;
    lastG = key;
    let [a, i] = rings(x - 3.5, D + OUT - 1, x + 3.5, GY - 3, 0.8, 0.4);
    put(grip, prism(P, front, a, i, z + 2, z + 5));
    [a, i] = rings(x - 1.6, GY - 1.6, x + 1.6, GY + 1.6, 0.8, 0.4);
    put(mast, prism(P, front, a, i, 2, H + 5));
    [a, i] = rings(x - 4.5, GY - 3, x + 4.5, GY + 3, 1.4, 0.7);
    put(carr, prism(P, front, a, i, z, z + 8));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of boxes) {
      const s = tval(b.s, now);
      if (s !== b.last) { draw(b, s); b.last = s; }
      if (!tdone(b.s, now)) moving = true;
    }
    drawG(tval(gx, now), tval(gz, now));
    return moving || !tdone(gx, now) || !tdone(gz, now);
  });
  bag.add(B.unregister);

  /** The box under the point, read on the shelf's face plane (y = D), which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    if (x < M || x > W - M || z < BASE || z > BASE + NR * CH) return -1;
    return clamp(Math.floor((z - BASE) / CH), 0, NR - 1) * NC + clamp(Math.floor((x - M) / CW), 0, NC - 1);
  }

  let act = -2;
  const favI = FAV[1] * NC + FAV[0];
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const t = boxes[a >= 0 ? a : favI], fc = from >= 0 ? boxes[from] : null;
    tset(gx, M + t.c * CW + CW / 2, now, 0); tset(gz, t.z0, now, 0);
    boxes.forEach((b, i) => {
      const d = Math.abs(b.c - t.c) + Math.abs(b.r - t.r);
      const s = a < 0 ? b.rest : d === 0 ? OUT : d === 1 ? 5.5 : d === 2 ? 2.2 : 0;
      tset(b.s, s, now, fc ? (Math.abs(b.c - fc.c) + Math.abs(b.r - fc.r)) * stag : 0);
      b.el.sil.classList.toggle("hi", i === (a < 0 ? favI : a));
    });
    read.textContent = a < 0 ? "rest" : `box ${t.c + 1}·${t.r + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pharmacyrobot",
  means: "A pharmacy robot: the gantry runs to the box under the pointer, its gripper pulls it from the shelf, and its neighbours ease out.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[150, 120], [235, 165], [265, 205], null],
  mount,
});
