/**
 * Meeting scheduler: a ring-bound week board standing on a base, its days as
 * columns of booked blocks, and a clock beside it. The pointer picks a free
 * slot: the meeting block slides into it, the days around push their blocks
 * out, most in that day and less further off, and the clock turns to the
 * hour. At rest the meeting waits mid-week, bright. The slider is the stagger.
 *
 * The pattern: one of a grid on a face plane (depositboxes); the hit is on the
 * board's face, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COL = 19, ROW = 12.5, X0 = -62, Z0 = 8, W = 5 * COL, H = 5 * ROW, KX = 59, KY = 12, KR = 17;
const BUSY = [[0, 2, 1], [0, 4, 1], [1, 0, 1], [1, 2, 2], [2, 0, 2], [2, 4, 1], [3, 1, 1], [3, 3, 2], [4, 0, 1], [4, 2, 1], [4, 4, 1]];
const FREE = [[1, 0, 3], [1, 4], [2, 3], [2, 0], [3, 1]], REST = [2, 2], OUT = [13, 7, 3.5, 2, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-70, -14, -5], [80, 34, -5], [-70, 34, -5], [80, -14, -5], [X0, -6, 88], [X0 + W, 0, 88]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const add = (cls, d, parent = g) => mk("path", { class: cls, d }, parent);
  const [sr, si] = rings(-70, -14, 80, 34, 7, 1.6);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  // a box on the face: x0..x1, z0..z1, standing out from y0 to y1, rounded a little
  const rr = (x0, z0, x1, z1, y, r) => {
    const o = [];
    [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]].forEach(([x, z, a]) => {
      for (let k = 0; k <= 4; k++) { const t = ((a + k * 22.5) * Math.PI) / 180; o.push(P(x + r * Math.cos(t), y, z + r * Math.sin(t))); }
    });
    return o;
  };
  const box = (x0, z0, x1, z1, y0, y1, r, b) => ({
    sil: poly(hull(rr(x0, z0, x1, z1, y0, r).concat(rr(x0, z0, x1, z1, y1, r)))), crease: poly(rr(x0 + b, z0 + b, x1 - b, z1 - b, y1, r * 0.7)),
  });
  // the board, its header rule, day lines and binding rings
  put(solid(g), box(X0 - 4, 0, X0 + W + 4, Z0 + H + 12, -6, 0, 4, 1.4));
  let lines = seg(P(X0, 0, Z0 + H + 1), P(X0 + W, 0, Z0 + H + 1));
  for (let i = 1; i < 5; i++) lines += seg(P(X0 + i * COL, 0, Z0 - 3), P(X0 + i * COL, 0, Z0 + H + 1));
  add("nf lo", lines);
  for (let i = 0; i < 9; i++) {
    const x = X0 + 7.5 + i * 10, o = [];
    for (let k = 0; k <= 20; k++) { const t = -0.6 + (k / 20) * 4.1; o.push(P(x, -3 + 5.5 * Math.cos(t), Z0 + H + 11 + 5.5 * Math.sin(t))); }
    add("nf sil", open(o));
  }
  // booked blocks, far to near: by day, then from the bottom up
  const tiles = BUSY.map(([c, r, n]) => ({ c, r, n, top: r })).sort((a, b) => a.c - b.c || b.r - a.r)
    .map((t) => ({ ...t, s: solid(g), y: tween(2 + ((t.c * 2 + t.r) % 3) * 1.4), rest: 2 + ((t.c * 2 + t.r) % 3) * 1.4, last: NaN }));
  const slot = (c, r, n) => [X0 + c * COL + 1.6, Z0 + (5 - r - n) * ROW + 1.2, X0 + (c + 1) * COL - 1.6, Z0 + (5 - r) * ROW - 1.2];
  const meet = solid(g), mark = add("nf", "", meet.g), mc = spring(REST[0]), mr = spring(REST[1]), my = spring(9);
  let mlast = "";
  function drawMeet() {
    const key = [mc.x, mr.x, my.x].map((v) => v.toFixed(3)).join();
    if (key === mlast) return;
    mlast = key;
    const b = slot(mc.x, mr.x, 1), m = (b[0] + b[2]) / 2, z = b[1];
    put(meet, box(...b, 0, my.x, 1.6, 1));
    // two round seats on its face: the pair who are meeting
    const seat = (x) => poly(Array.from({ length: 20 }, (_, k) => P(x + 2.4 * Math.cos((k * Math.PI) / 10), my.x, z + 5 + 2.4 * Math.sin((k * Math.PI) / 10))));
    mark.setAttribute("d", seat(m - 3.5) + seat(m + 3.5));
    // on the way it rides over every block; near its slot it takes its place among them
    const riding = Math.abs(mc.x - mc.t) + Math.abs(mr.x - mr.t) > 0.25;
    const after = !riding && tiles.find((t) => t.c > Math.round(mc.x) || (t.c === Math.round(mc.x) && t.r < mr.x));
    if (after) after.s.g.before(meet.g); else tiles[tiles.length - 1].s.g.after(meet.g);
  }
  // the clock, on its own little foot
  const [fr, fi] = rings(KX - 11, KY - 5, KX + 11, KY + 5, 3, 1);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  const cir = (r, y) => Array.from({ length: 56 }, (_, i) => { const t = (i / 56) * Math.PI * 2; return P(KX + r * Math.sin(t), y, 20.5 + r * Math.cos(t)); });
  const at = (a, r) => P(KX + r * Math.sin(a), KY + 4, 20.5 + r * Math.cos(a));
  add("sil", poly(hull(cir(KR, KY - 4).concat(cir(KR, KY + 4)))));
  add("nf lo", poly(cir(KR - 2.4, KY + 4)) + Array.from({ length: 12 }, (_, i) => seg(at((i * Math.PI) / 6, KR - 4), at((i * Math.PI) / 6, KR - 5.6))).join(""));
  const hands = add("nf sil", ""), hr = spring(11);
  let hlast = NaN;

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const s of [mc, mr, my, hr]) m = stepS(s, dt) || m;
    for (const t of tiles) {
      const y = tval(t.y, now);
      if (y !== t.last) { t.last = y; put(t.s, box(...slot(t.c, t.r, t.n), 0, y, 1.6, 1)); }
      if (!tdone(t.y, now)) m = true;
    }
    drawMeet();
    if (hr.x !== hlast) { hlast = hr.x; hands.setAttribute("d", open([at((hr.x * Math.PI) / 6, 7.5), at(0, 0), at(hr.x * Math.PI * 2, 11)])); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the screen point on the board's face, as column and row
  const o = P(X0, 0, Z0 + H), e = P(X0 + COL, 0, Z0 + H), f = P(X0, 0, Z0 + H - ROW), ax = e[0] - o[0], ay = e[1] - o[1], fy = f[1] - o[1];
  function hit([sx, sy]) {
    const c = (sx - o[0]) / ax, r = (sy - o[1] - c * ay) / fy;
    if (c < -0.4 || c > 5.4 || r < -1.2 || r > 5.8) return null;
    const k = clamp(Math.floor(c), 0, 4);
    return [k, FREE[k].reduce((a, b) => (Math.abs(b + 0.5 - r) < Math.abs(a + 0.5 - r) ? b : a))];
  }
  let act = "none";
  function setActive(a) {
    if (String(a) === act) return;
    const now = performance.now();
    act = String(a);
    const [c, r] = a ?? REST;
    tiles.forEach((t) => tset(t.y, a ? OUT[Math.abs(t.c - c)] : t.rest, now, Math.abs(t.c - c) * stag));
    mc.t = c; mr.t = r; my.t = a ? 18 : 9; hr.t = 9 + r;
    meet.sil.classList.add("hi"); mark.classList.add("hi");
    read.textContent = a ? 9 + r + " h" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "calendarmeeting",
  means: "A week board and a clock: the meeting slides into the free slot by the pointer, and the booked blocks push out around it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[128, 73], [246, 225], [193, 112], null],
  mount,
});
