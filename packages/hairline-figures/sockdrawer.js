/**
 * Drawer organiser: a cube shelf of nine cubbies on four short feet, each
 * cubby holding a fabric bin with a hand slot, the open bins full of rolled
 * socks standing on end. The pointer picks a cubby on the shelf's face: its
 * bin slides right out and shows its rolls, the bins around it come out a
 * little, staggered from it. At rest one bin stands half out, bright, and a
 * few sit unevenly proud. The slider is the stagger.
 *
 * The pattern: one of many on a face; the hit is read on the face plane.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 3, NR = 3, CW = 24, CH = 20, M = 4, FT = 3, BASE = FT + 4, D = 26, IN = 1.2, OUT = 22, BD = 23;
const W = 2 * M + NC * CW, H = BASE + NR * CH + M, FAV = [1, 1];
const REST = [[1.5, 3.5, 1.5], [2.5, 13, 1.5], [1.5, 1.5, 4.5]];
const shift = (ring, cx, cy) => ring.map((q) => ({ u: q.u + cx, v: q.v + cy, nu: q.nu, nv: q.nv }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D + OUT, BASE], [0, 0, H], [W, 0, H], [0, D + OUT, H - M]], 200, 166);
  const P = proj(C), front = facing(C);
  const onFace = (y) => (q) => P(q.u, y, q.v);
  const g = mk("g", {}, svg);

  // feet, then the shelf body with its kick line and the frame of the cubbies
  for (const [fx, fy] of [[3, 3], [W - 3, 3], [3, D - 3], [W - 3, D - 3]]) {
    const [r, i] = rings(fx - 2, fy - 2, fx + 2, fy + 2, 1.5, 0.6);
    put(solid(g), prism(P, front, r, i, 0, FT + 0.5));
  }
  const [wr, wi] = rings(0, 0, W, D, 3, 1.4);
  put(solid(g), prism(P, front, wr, wi, FT, H));
  mk("path", { d: poly(rrect(M - 1.5, BASE - 1.5, W - M + 1.5, BASE + NR * CH + 1.5, 1.4, 3).map(onFace(D))), class: "nf lo" }, g);

  const bins = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
    const x0 = M + c * CW + IN, x1 = M + (c + 1) * CW - IN, z0 = BASE + r * CH + IN, ztop = BASE + (r + 1) * CH - IN;
    mk("path", { d: poly(rrect(x0 - 0.5, z0 - 0.5, x1 + 0.5, ztop + 0.5, 0.8, 2).map(onFace(D))), class: "nf lo" }, g);
    bins.push({ c, r, x0, x1, z0, z1: ztop - 3.5, rest: REST[c][r] });
  }
  const roll = circ(3, 14), core = circ(1.6, 10);
  for (const b of bins) {
    b.el = solid(g);
    b.slot = mk("path", { class: "nf lo" }, b.el.g);
    b.open = mk("path", { class: "nf lo" }, b.el.g);
    b.rolls = [];
    for (let k = 0; k < 6; k++) b.rolls.push(solid(b.el.g));
    b.s = tween(b.rest);
    b.last = NaN;
  }

  function draw(b, s) {
    const y = D + s, back = y - BD, xm = (b.x0 + b.x1) / 2;
    const [r, i] = rings(b.x0, D, b.x1, y, 1.2, Math.min(0.9, s * 0.4));
    put(b.el, prism(P, front, r, i, b.z0, b.z1));
    b.slot.setAttribute("d", poly(rrect(xm - 4, b.z1 - 5, xm + 4, b.z1 - 2.4, 1.2, 3).map(onFace(y))));
    b.open.setAttribute("d", s > 3.2 ? poly(rrect(b.x0 + 1.3, Math.max(D, back + 1.3), b.x1 - 1.3, y - 1.3, 0.8, 3).map((q) => P(q.u, q.v, b.z1))) : "");
    let k = 0;
    for (let j = 2; j >= 0; j--) for (let q = 0; q < 2; q++) {
      const cx = q ? b.x1 - 5.4 : b.x0 + 5.4, cy = y - 5 - j * 6.8, el = b.rolls[k++];
      if (cy - 3.2 > D) put(el, prism(P, front, shift(roll, cx, cy), shift(core, cx, cy), b.z1, b.z1 + 1.8));
      else put(el, { sil: "", crease: "" });
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bins) {
      const s = tval(b.s, now);
      if (s !== b.last) { draw(b, s); b.last = s; }
      if (!tdone(b.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The cubby under the point, read on the shelf's face plane (y = D), which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    if (x < M || x > W - M || z < BASE || z > BASE + NR * CH) return -1;
    return clamp(Math.floor((x - M) / CW), 0, NC - 1) * NR + clamp(Math.floor((z - BASE) / CH), 0, NR - 1);
  }

  let act = -2;
  const favI = FAV[0] * NR + FAV[1];
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const ac = a >= 0 ? bins[a] : null, fc = from >= 0 ? bins[from] : null;
    bins.forEach((b, i) => {
      const dist = ac ? Math.abs(b.c - ac.c) + Math.abs(b.r - ac.r) : 0;
      const s = a < 0 ? b.rest : dist === 0 ? OUT : dist === 1 ? 6 : dist === 2 ? 2.8 : 1.5;
      tset(b.s, s, now, fc ? (Math.abs(b.c - fc.c) + Math.abs(b.r - fc.r)) * stag : 0);
      b.el.sil.classList.toggle("hi", i === (a < 0 ? favI : a));
    });
    read.textContent = a < 0 ? "rest" : `${OUT} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sockdrawer",
  means: "A cube shelf of sock bins: the bin in the cubby under the pointer slides out to show its rolled socks, its neighbours ease out a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[158, 187], [233, 150], [255, 228], null],
  mount,
});
