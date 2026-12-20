/**
 * Hedge maze: three square rings of clipped hedge with gaps and dead ends, a
 * ball of topiary on each corner, and a statue on a plinth at the centre. The
 * pointer is where you stand: the hedges between it and the statue sink into
 * the lawn to open a straight path, and the ones beside the path duck a little.
 * At rest the rings step down to the statue, which is bright. The slider is
 * how deep the hedges sink.
 *
 * The pattern: a continuous field (terrain), on the distance to a line; the hit
 * is on one fixed plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const O = 53, MID = 5;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** The hedges, [x0, y0, x1, y1, height]: outer ring, middle ring, inner ring, dead ends. */
const HEDGES = [];
const along = (c, h, ...cuts) => { for (let i = 0; i < cuts.length; i += 2) HEDGES.push([cuts[i], c - 3, cuts[i + 1], c + 3, h]); };
const across = (c, h, ...cuts) => { for (let i = 0; i < cuts.length; i += 2) HEDGES.push([c - 3, cuts[i], c + 3, cuts[i + 1], h]); };
along(-50, 13, -53, -18, -17, 17, 18, 53);
along(50, 13, -53, -31, -30, -8, 8, 30, 31, 53);
across(-50, 13, -46, -16, -15, 15, 16, 46);
across(50, 13, -46, -16, -15, 15, 16, 46);
along(-32, 11, -35, -8, 8, 35);
along(32, 11, -35, -1, 0, 35);
across(-32, 11, -28, -1, 0, 28);
across(32, 11, -28, -10, -9, 9, 10, 28);
along(-15, 8.5, -18, 18);
along(15, 8.5, -18, 18);
across(-15, 8.5, -11, 11);
across(15, 8.5, -11, -5, 5, 11);
along(19, 11, 36, 46);
along(-12, 11, -46, -36);
across(-22, 11, 36, 46);
across(14, 11, -46, -36);
across(-2, 9.5, 19, 28);
/** Far to near: a hedge is ready when none left stands behind it. */
const behind = (a, b) => (a[2] <= b[0] && a[1] < b[3]) || (a[3] <= b[1] && a[0] < b[2]);
function farToNear(list) {
  const left = list.slice(), out = [];
  while (left.length) {
    let i = left.findIndex((b) => !left.some((a) => a !== b && behind(a, b)));
    if (i < 0) i = 0;
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = null;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-60, -60, -3], [60, 60, -3], [60, -60, -3], [-60, 60, -3], [-O, -O, 24]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [lo, li] = rings(-60, -60, 60, 60, 8, 2);
  put(solid(g), prism(P, front, lo, li, -3, 0));

  const statue = [];
  const ball = (x, y, z, r, at, n = 24) => { const q = []; for (let a = -80; a <= 80; a += 20) q.push(...ringAt(P, disc(x, y, r * Math.cos((a * Math.PI) / 180), n), z + r * Math.sin((a * Math.PI) / 180))); return q; };
  const skin = (pts, at, cls = "sil") => mk("path", { d: poly(hull(pts)), class: cls }, at);
  const hedges = [];
  for (const h of farToNear([...HEDGES, [-7, -7, 7, 7, 0]])) {
    if (h[4] === 0) {
      // the statue: a plinth, a robe, a chest, an arm raised and a head
      const grp = mk("g", {}, g), two = (r0, z0, r1, z1) => ringAt(P, disc(0, 0, r0), z0).concat(ringAt(P, disc(0, 0, r1), z1));
      for (const [a, z0, z1] of [[7, 0, 3], [5, 3, 13], [6.2, 13, 15]]) { const [o, i] = rings(-a, -a, a, a, 1.5, 1), s = solid(grp); put(s, prism(P, front, o, i, z0, z1)); statue.push(s.sil); }
      statue.push(skin(ball(3, -3, 32, 1.5).concat(ball(6, -6, 41, 1.2)), grp));
      statue.push(skin(two(4.6, 15, 2.4, 27), grp));
      mk("path", { d: seg(P(1.5, 3, 16), P(0.5, 1.6, 25)) + seg(P(3.6, 0.6, 16), P(1.6, 0.6, 25)), class: "nf lo" }, grp);
      statue.push(skin(two(2.4, 26.5, 4.2, 33).concat(ringAt(P, disc(0, 0, 2.4), 35)), grp));
      statue.push(skin(ball(0, 0, 38, 2.9), grp));
      continue;
    }
    const [x0, y0, x1, y1, z] = h, grp = mk("g", {}, g), s = solid(grp);
    const corner = Math.abs(y0) > 46 && (x0 === -O || x1 === O) ? [x0 === -O ? -50 : 50, (y0 + y1) / 2] : null;
    hedges.push({ h, s, r: rings(x0, y0, x1, y1, 1.6, 1.1), leaf: mk("path", { class: "nf lo" }, grp), corner, ball: corner && mk("path", { class: "sil" }, grp), z, sp: spring(z), last: NaN });
  }

  function draw(it) {
    const z = Math.max(0.8, it.sp.x);
    if (Math.abs(z - it.last) < 0.01) return;
    it.last = z;
    put(it.s, prism(P, front, it.r[0], it.r[1], 0, z));
    // clipped leaves: short ticks on the near face
    const [x0, y0, x1, y1] = it.h, wide = x1 - x0 > y1 - y0;
    let d = "";
    const a0 = wide ? x0 : y0, n = Math.floor((wide ? x1 - x0 : y1 - y0) / 5);
    if (z > 5) for (let i = 0; i < n; i++) {
      const a = a0 + 3.5 + i * 5, q = z * (i % 2 ? 0.35 : 0.66);
      d += wide ? seg(P(a, y1, q), P(a + 1.6, y1, q + 1.4)) : seg(P(x1, a, q), P(x1, a + 1.6, q + 1.4));
    }
    it.leaf.setAttribute("d", d);
    if (it.ball) it.ball.setAttribute("d", poly(hull(ball(it.corner[0], it.corner[1], z + 4.6, 5))));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const it of hedges) { if (stepS(it.sp, dt)) m = true; draw(it); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    for (const it of hedges) {
      let d = Infinity;
      const [x0, y0, x1, y1] = it.h;
      if (over) for (let i = 0; i <= 40; i++) {
        const x = (over[0] * i) / 40, y = (over[1] * i) / 40;
        d = Math.min(d, Math.hypot(x - clamp(x, x0, x1), y - clamp(y, y0, y1)));
      }
      const q = !over ? 0 : d < 3.5 ? 0.93 : 0.62 * Math.exp(-(d - 3.5) / 16);
      it.sp.t = it.z * (1 - q * amp);
      const on = over !== null && d < 3.5;
      it.s.sil.classList.toggle("hi", on);
      if (it.ball) it.ball.classList.toggle("hi", on);
    }
    for (const s of statue) s.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(Math.hypot(...over)) * 10 + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], MID);
      over = Math.max(Math.abs(x), Math.abs(y)) > 66 ? null : [clamp(x, -O, O), clamp(y, -O, O)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hedgemaze",
  means: "A hedge maze round a statue: the hedges between the pointer and the statue sink to open a straight path.",
  rules: [1, 3, 5, 6],
  range: [0.5, 0.9, 1],
  tour: [[301, 166], [200, 230], [74, 174], null],
  mount,
});
