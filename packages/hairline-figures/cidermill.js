/**
 * Apple scratter: a wooden hopper heaped with apples on a scratter box, the
 * box on four legs with a crank on its side, and a bucket standing between
 * the legs. The pointer's height over the mill is how many apples go
 * through: they sink one by one out of the hopper, drop out of the box into
 * the bucket, staggered, and the crank turns with them. The apple that
 * dropped last is bright; at rest one apple already sits in the bucket. The
 * slider is the stagger.
 *
 * The pattern: a discrete count (a tween per apple) read from the pointer's
 * screen y against the mill's fixed frame. Hopper and bucket are covers with
 * their openings cut out, so apples show only above or through them.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.9, N = 5, RA = 4, HZ = 76, REST = 1;
const HOP = [[0, 0, 79.5], [7, 6, 74], [-8, 7, 75], [6, -9, 75], [-9, -8, 74]];
const BKT = [[0, 0, 4.5], [-5, -4, 5], [4, -5, 5.5], [-4, 5, 5.5], [5, 4, 9]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-17, -15, 0], [17, 15, 0], [17, -15, 0], [-17, 15, 0], [-21, -19, HZ], [21, 19, HZ], [0, 0, HZ + 8], [28, 0, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const area = (q) => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  /** A vessel open at the top: a cover with the hole cut out, then its outline, crease and hole. */
  function vessel(foot, top, inner, z0, z1, marks) {
    const sil = hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)));
    let hole = ringAt(P, inner, z1);
    if (Math.sign(area(hole)) === Math.sign(area(sil))) hole = hole.slice().reverse();
    mk("path", { class: "fo", d: poly(sil) + poly(hole) }, g);
    mk("path", { class: "nf sil", d: poly(sil) }, g);
    mk("path", { class: "nf lo", d: poly(hole) + (marks || "") }, g);
  }
  const leg = (x, y) => { const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 1.5, 0.6); put(solid(g), prism(P, front, r, i, 0, 43)); };
  const apple = (parent) => ({ body: mk("path", { class: "sil" }, parent), stem: mk("path", { class: "nf lo" }, parent), last: NaN });
  function drawApple(a, [x, y, z]) {
    if (z === a.last) return;
    a.last = z;
    if (z < 0) { a.body.setAttribute("d", ""); a.stem.setAttribute("d", ""); return; }
    const [cx, cy] = P(x, y, z), pts = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push([cx + RA * S * Math.cos(t), cy + RA * S * 0.92 * Math.sin(t)]); }
    a.body.setAttribute("d", poly(pts));
    a.stem.setAttribute("d", seg(P(x, y, z + RA * 0.8), P(x + 0.8, y - 0.8, z + RA + 1.6)));
  }

  // far to near: the back legs, the bucket's apples and the bucket, the front leg, the box, the hopper's apples and the hopper, the crank
  leg(-16, 0); leg(0, -14);
  const inB = []; for (const k of [1, 2, 0, 3, 4]) inB[k] = apple(g);
  vessel(circ(10, 40), circ(12.5, 40), circ(11.3, 40), 0, 16, open(ringAt(P, run(circ(11.5, 40), front), 9)));
  leg(0, 14); leg(16, 0);
  { const [r, i] = rings(-17, -15, 17, 15, 3, 1.2); put(solid(g), prism(P, front, r, i, 43, 56)); }
  const inH = []; for (const k of [4, 3, 2, 0, 1]) inH[k] = apple(g);
  vessel(rrect(-11, -10, 11, 10, 3, 6), rrect(-21, -19, 21, 19, 4, 6), rrect(-19.6, -17.6, 19.6, 17.6, 2.6, 6), 56, HZ);
  // the crank: a flywheel on the box's side, then the arm and its handle
  const wheel = (x) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return P(x, 7.5 * Math.cos(t), 49 + 7.5 * Math.sin(t)); });
  put(solid(g), { sil: poly(hull(wheel(17).concat(wheel(19.5)))), crease: poly(wheel(19.5).map((q, i, w) => [lerp(q[0], P(19.5, 0, 49)[0], 0.75), lerp(q[1], P(19.5, 0, 49)[1], 0.75)])) });
  const crank = mk("path", { class: "nf sil" }, g);
  let crankLast = NaN;

  // apple k leaves hopper slot N-1-k... in order: the heap's top first, the bucket fills from its floor
  const p = Array.from({ length: N }, (_, k) => tween(k < REST ? 1 : 0));
  const B = register(stage, (_dt, now) => {
    let moving = false, turn = 0;
    for (let k = 0; k < N; k++) {
      const v = tval(p[k], now), h = HOP[k], b = BKT[k];
      turn += v;
      drawApple(inH[k], [h[0], h[1], v >= 0.4 ? -1 : lerp(h[2], 58, v / 0.4)]);
      drawApple(inB[k], [b[0], b[1], v < 0.4 ? 40 : lerp(40, b[2] + 8, (v - 0.4) / 0.6)]);
      if (!tdone(p[k], now)) moving = true;
    }
    if (turn !== crankLast) {
      crankLast = turn;
      const a = 0.6 + turn * Math.PI, e = [21, 9 * Math.cos(a), 49 + 9 * Math.sin(a)];
      crank.setAttribute("d", seg(P(21, 0, 49), P(...e)) + seg(P(...e), P(27, e[1], e[2])));
    }
    return moving;
  });
  bag.add(B.unregister);

  // the pick: the pointer's screen y over the mill's fixed frame gives the count
  const cx = P(0, 0, 0)[0], yTop = P(0, 0, HZ)[1], yBot = P(0, 0, 4)[1];
  let n = -1;
  function set(pt) {
    const on = !!pt && Math.abs(pt[0] - cx) < 110 && pt[1] > 10 && pt[1] < 310;
    const m = on ? Math.round(clamp((pt[1] - yTop) / (yBot - yTop), 0, 1) * N) : REST;
    const from = n < 0 ? m : n, now = performance.now();
    n = m;
    p.forEach((tw, k) => tset(tw, k < m ? 1 : 0, now, Math.abs(k - from) * stag));
    inB.forEach((a, k) => a.body.classList.toggle("hi", m > 0 && k === m - 1));
    inH.forEach((a, k) => a.body.classList.toggle("hi", m === 0 && k === 0));
    read.textContent = on ? "apples " + m : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cidermill",
  means: "An apple scratter: as the pointer moves down, apples sink out of the hopper one by one and drop into the bucket below.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 90], [200, 190], [200, 280], null],
  mount,
});
