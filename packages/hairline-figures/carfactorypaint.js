/**
 * Car paint shop: a glass spray booth with a light wall and an arched
 * entrance, a bare car body on its skid, and a spray robot on a rail either
 * side. The pointer's place along the body sends the pair sweeping: the arms
 * follow the roofline up and over while the skid rolls the body past them.
 * At rest they wait over the tail, the near arm bright. The slider is how
 * wide the fans spread.
 *
 * The pattern: one part following a continuous input along a rail (a spring).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, limbs, extruded profiles, outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const grp = (p = g) => mk("g", {}, p);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const at = (q) => ({ ...q, u: q.u + x, v: q.v + y }), s = solid(p);
    put(s, prism(P, front, circ(r, 28).map(at), circ(r - b, 28).map(at), z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const soft = (d, r) => fillet(pts(d), d.map(() => r), 4);
  const face = (p, d, r = 1.5, cls = "lo") => line(p, poly(soft(d, r)), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // the outline round two or more world points, each a disc of radius r on screen
  const limb = (d, r) => poly(hull(d.flatMap((q) => { const c = P(...q); return circ(r * S, 20).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, S, front, g, grp, line, box, post, pts, soft, face, fy, fx, top, limb, shift };
}

const X = 156, Y = 84, H = 78, KS = 1.3, BX = 34, BY = 20, BW = 34, BZ = 11, REST = 40, LO = 24, HI = 130;
const LINE = [[-20, 19], [5, 19.5], [14, 31], [40, 31], [54, 18], [70, 15.5], [90, 15.5]];
/** How far the skid has rolled, against the arms, when they stand at x. */
const roll = (x) => lerp(9, -13, (x - LO) / (HI - LO));
/** The height of the body's outline at x. */
function roof(x) {
  const l = (x - BX) / KS;
  for (let i = 1; i < LINE.length; i++) if (l <= LINE[i][0]) { const [a, b] = [LINE[i - 1], LINE[i]]; return BZ + KS * lerp(a[1], b[1], clamp((l - a[0]) / (b[0] - a[0]), 0, 1)); }
  return BZ + KS * 15.5;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fan = value;
  const K = kit(svg, 1.66, [[-4, Y + 4, -5], [X + 4, -4, -5], [X + 4, Y + 4, -5], [-4, -4, H], [-4, Y + 4, H], [X + 4, -4, H]], 166), { C, P, g, grp, line, box, pts, fy, fx, top, limb, shift } = K;
  box(g, -6, -6, X + 6, Y + 6, -5, 0, 4, 1.6);
  // the light wall, and the end wall with its arched way in
  box(g, 0, -4, X, 0, 0, H, 1, 0.8);
  line(g, [0, 1, 2, 3].map((i) => fy(0, 8 + i * 36, 8, 40 + i * 36, 62, 2.5) + seg(P(16 + i * 36, 0, 34), P(26 + i * 36, 0, 50)) + seg(P(22 + i * 36, 0, 32), P(32 + i * 36, 0, 48))).join(""));
  box(g, 0, 0, X, 12, H - 9, H, 1.4, 1);
  box(g, -4, -4, 0, Y, 0, H, 1, 0.8);
  line(g, poly(fillet([[10, 0], [74, 0], [74, 60], [10, 60]], [0.1, 0.1, 14, 14], 8).map(([y, z]) => P(0, y, z))), "");
  // the grating under the body
  line(g, top(0, 22, 18, 140, 62, 3) + [40, 58, 76, 94, 112, 128].map((x) => seg(P(x, 18, 0), P(x, 62, 0))).join(""));

  const rail = (y) => box(g, 8, y - 3, X - 8, y + 3, 0, 2.4, 1.4, 0.8);
  rail(8);
  const arm = (p) => ({ foot: solid(p), up: line(p, "", "sil"), over: line(p, "", "sil"), tip: line(p, "", "sil"), spray: line(p, "", "nf dash") });
  const far = arm(grp());

  const ride = grp();
  // the skid, and the bare shell on it: open wheel arches, no glass in the windows
  box(ride, 28, BY + 5, 134, BY + 9, 3, 7, 1, 0.5);
  for (const x of [46, 112]) box(ride, x - 4, BY + 4, x + 4, BY + BW - 2, 5, 9, 1, 0.6);
  box(ride, 28, BY + BW - 8, 134, BY + BW - 4, 3, 7, 1, 0.5);
  const q = (l, w, z) => P(BX + l * KS, BY + w, BZ + z * KS), W = BW;
  const side = fillet([[0, 4], [71, 4], [71, 15], [66, 18], [3, 19.5], [0, 17]], [2, 2, 3, 3, 3, 3], 4);
  line(ride, poly(hull([0, W].flatMap((w) => side.map(([l, z]) => q(l, w, z))))), "sil");
  line(ride, open([q(1.5, W - 1, 18), q(64, W - 1, 16.8), q(69.5, W - 2, 14), q(69.5, 2, 14)]) + seg(q(1, W, 10.5), q(70, W, 10.5)) + seg(q(27.5, W, 5), q(27.5, W, 18)) + seg(q(47, W, 5), q(47, W, 17.4)));
  for (const l of [15, 57]) { const a = []; for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI; a.push(q(l + 7.4 * Math.cos(t), W, 4 + 8 * Math.sin(t))); } line(ride, poly(a), ""); }
  const plan = (r, z) => r.map((e) => q(e.u, e.v, z));
  line(ride, poly(hull(plan(rrect(6, 1.5, 54, W - 1.5, 3), 18).concat(plan(rrect(14, 4, 40, W - 4, 3), 31)))), "sil");
  const pane = (d) => line(ride, poly(fillet(d.map((e) => q(...e)), d.map(() => 2.6), 4)), "lo");
  pane([[10, W - 1.8, 19.4], [26, W - 1.8, 19.2], [26, W - 3.8, 29], [16, W - 3.8, 29]]);
  pane([[29, W - 1.8, 19.2], [49, W - 1.8, 18.8], [39, W - 3.8, 29], [29, W - 3.8, 29]]);
  pane([[53, W - 4, 19], [53, 4, 19], [41.5, 6, 29.4], [41.5, W - 6, 29.4]]);
  for (const w of [6, W - 6]) pane([[71, w - 3.4, 9], [71, w + 3.4, 9], [71, w + 3.4, 13.4], [71, w - 3.4, 13.4]]);

  rail(74);
  const near = arm(grp());
  for (const e of [near.foot.sil, near.up, near.over, near.tip]) e.classList.add("hi");

  let last = "";
  function draw(x, w) {
    const key = x.toFixed(2) + w;
    if (key === last) return;
    last = key;
    const dx = roll(x), z = roof(x - dx) + 12;
    shift(ride, dx, 0, 0);
    for (const [a, y, s] of [[far, 8, 1], [near, 74, -1]]) {
      const [r, i] = rings(x - 6, y - 5, x + 6, y + 5, 3, 1);
      put(a.foot, prism(P, K.front, r, i, 2.4, 13));
      const el = [x - 9, y + s * 1, z + 7], wr = [x, y + s * 19, z + 5];
      a.up.setAttribute("d", limb([[x, y, 14], el], 3));
      a.over.setAttribute("d", limb([el, wr], 2.3));
      a.tip.setAttribute("d", limb([wr, [x, y + s * 20, z]], 1.7));
      const n = P(x, y + s * 20, z - 2.5), m = [-1, -0.5, 0, 0.5, 1].map((f) => { const u = x + f * w; return P(u, y + s * 25, roof(u - dx) + 0.5); });
      a.spray.setAttribute("d", m.map((e) => seg(n, e)).join(""));
    }
  }
  const sp = spring(REST);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x, fan); return m; });
  bag.add(L.unregister);
  draw(REST, fan);
  function aim(p) {
    const on = p && Math.abs(p[0] - 200) < 175 && p[1] > 8 && p[1] < 312;
    sp.t = on ? clamp(unproj(C, p[0], p[1], 34)[0], LO, HI) : REST;
    read.textContent = on ? ((sp.t - LO) / 22).toFixed(1) + " m" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fan = v; L.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "carfactorypaint",
  means: "A car paint booth: two spray arms sweep to the pointer, over the roofline, while the bare body rolls the other way.",
  rules: [1, 3, 5, 8],
  range: [6, 11, 16],
  tour: [[160, 130], [215, 165], [260, 195], null],
  mount,
});
