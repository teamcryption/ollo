/**
 * Peg solitaire: a round wooden board with thirty-three holes in a cross,
 * pegs standing in all but four of them. The pointer picks a side of the
 * board: the centre peg hops over its neighbour on that side into the empty
 * hole beyond, and the peg it jumped sinks out of its hole a beat later. At
 * rest the four holes two from the centre are empty and the centre peg is
 * bright. The slider is how high the peg hops.
 *
 * The pattern: a discrete choice among four (a tween per side); the hit is on
 * the board's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SP = 7, R = 27, PH = 4.2, CAP = 260;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let jh = value;
  const C = Cam(45, 0.5, 4.9);
  fit(C, [[-R, -R, -4], [R, R, -4], [R, -R, -4], [-R, R, -4], [0, 0, PH + 20]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 1.6, 72), -4, 0));

  const cells = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.abs(i) <= 1 || Math.abs(j) <= 1) cells.push([i, j]);
  const hole = circ(2.1, 12), pr = circ(2, 16), pt = circ(1.3, 16), pi = circ(0.7, 12);
  const shift = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  mk("path", { class: "nf lo", d: cells.map(([i, j]) => poly(ringAt(P, shift(hole, i * SP, j * SP), 0))).join("") }, g);

  const layer = mk("g", {}, g);
  const empty = (i, j) => DIRS.some(([a, b]) => a * 2 === i && b * 2 === j);
  const pegs = cells.filter(([i, j]) => !empty(i, j)).map(([i, j]) => {
    const s = solid(layer), d = DIRS.findIndex(([a, b]) => a === i && b === j);
    return { i, j, s, d, jumper: i === 0 && j === 0, last: "", key: 0 };
  });
  const jumper = pegs.find((p) => p.jumper);
  jumper.s.sil.classList.add("hi");
  const td = DIRS.map(() => tween(0)), sd = DIRS.map(() => tween(0));

  function drawPeg(p, x, y, z, sink) {
    const key = x.toFixed(2) + "," + y.toFixed(2) + "," + z.toFixed(2) + "," + sink.toFixed(3);
    p.key = x + y + z * 0.05;
    if (key === p.last) return;
    p.last = key;
    if (sink > 0.97) { p.s.sil.setAttribute("d", ""); p.s.cr.setAttribute("d", ""); return; }
    const z1 = z + PH * (1 - sink);
    // a turned peg: a foot ring and a smaller crown, the crown's front as the crease
    p.s.sil.setAttribute("d", poly(hull(ringAt(P, shift(pr, x, y), z).concat(ringAt(P, shift(pt, x, y), z1)))));
    p.s.cr.setAttribute("d", open(ringAt(P, run(shift(pi, x, y), front), z1)));
  }
  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false, jx = 0, jy = 0, jz = 0;
    DIRS.forEach(([a, b], d) => {
      const t = tval(td[d], now);
      jx += a * 2 * SP * t; jy += b * 2 * SP * t; jz += 4 * t * (1 - t) * jh;
      if (!tdone(td[d], now) || !tdone(sd[d], now)) moving = true;
    });
    for (const p of pegs) {
      if (p.jumper) drawPeg(p, jx, jy, jz, 0);
      else drawPeg(p, p.i * SP, p.j * SP, 0, p.d >= 0 ? clamp(tval(sd[p.d], now), 0, 1) : 0);
    }
    const sorted = pegs.slice().sort((a, b) => a.key - b.key), o = sorted.map((p) => pegs.indexOf(p)).join(",");
    if (o !== order) { order = o; sorted.forEach((p) => layer.appendChild(p.s.g)); }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x, y);
    if (r > R + 4 || r < 3.5) return -1;
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 1) : (y > 0 ? 2 : 3);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    DIRS.forEach((_, d) => { tset(td[d], d === a ? 1 : 0, now, 0); tset(sd[d], d === a ? 1 : 0, now, d === a ? CAP : 0); });
    read.textContent = a < 0 ? "rest" : pegs.length - 1 + " left";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { jh = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pegsolitaire",
  means: "A peg solitaire board: the centre peg hops over its neighbour toward the pointer, and the peg it jumped sinks out of the board.",
  rules: [1, 2, 5, 6],
  range: [8, 14, 20],
  tour: [[249, 192], [273, 132], [127, 204], null],
  mount,
});
