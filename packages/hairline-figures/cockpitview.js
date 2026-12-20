/**
 * Flight simulator: a training pod, its cabin and the wide hood of its
 * wrap-round screen, on a platform carried by six rams, with a stair up to
 * its door. The pod pitches and rolls toward the pointer, and every ram
 * lengthens or shortens to carry it. At rest the nose is a little up, the
 * platform's rim bright. The slider is how far it may tip.
 *
 * The pattern: one rigid body turned about a point by a spring on each axis.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, profiles run along x or y, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const round = (pr, r) => fillet(pr, pr.map(() => r), 4);
  // a convex profile [y, z] run along x, or [x, z] run along y: its silhouette and its near face
  const runX = (s, pr, x0, x1, r = 1) => {
    const q = round(pr, r), at = (x) => q.map(([y, z]) => P(x, y, z));
    put(s, { sil: poly(hull(at(x0).concat(at(x1)))), crease: poly(at(x1)) });
    return s;
  };
  const runY = (s, pr, y0, y1, r = 1) => {
    const q = round(pr, r), at = (y) => q.map(([x, z]) => P(x, y, z));
    put(s, { sil: poly(hull(at(y0).concat(at(y1)))), crease: poly(at(y1)) });
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const oy = (y, x, z, r) => circ(r, 32).map((q) => P(x + q.u, y, z + q.v));
  return { C, P, front, g, line, box, post, runX, runY, pts, fy, fx, top, oy };
}

const ZP = 58, REST = [-0.45, 0.25];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const { P, front, g, line, box, post } = kit(svg, 1.62, [[-50, 88, 0], [52, -44, 0], [52, 60, 0], [-50, -44, 0], [-20, -20, ZP + 46], [46, -20, ZP + 46]], 168);
  box(g, -50, -44, 52, 88, 0, 4, 9, 2);
  line(g, poly(ringAt(P, disc(0, 0, 41, 56), 4)));
  const feet = [], rams = [], rad = (d) => (d * Math.PI) / 180;
  for (const c of [90, 210, 330]) for (const s of [-1, 1]) {
    const f = rad(c + s * 13), t = rad(c + s * 46);
    feet.push({ b: [38 * Math.cos(f), 38 * Math.sin(f), 9], t: [25 * Math.cos(t), 25 * Math.sin(t), -5] });
  }
  feet.sort((a, b) => a.b[0] + a.b[1] - b.b[0] - b.b[1]);
  for (const f of feet) {
    post(g, f.b[0], f.b[1], 5, 4, 8, 1);
    rams.push({ ...f, rod: line(g, "", ""), tube: line(g, "", "sil") });
  }
  // the pod: platform, cabin with its door, roof unit, and the hood of the screen
  const deck = solid(g), cab = solid(g), door = line(g, "", ""), unit = solid(g), hood = solid(g), ribs = line(g, "");
  deck.sil.classList.add("hi");
  // the stair, from its landing down to the floor
  const RISE = 8;
  for (let k = 0; k < RISE; k++) box(g, -33, k ? 36 + k * 6 : 31, -13, 42 + k * 6, 4, 54 - k * 6.2, 0.8, 0);
  line(g, [0, 3, 7].map((k) => seg(P(-13.6, 39 + k * 6, 54 - k * 6.2), P(-13.6, 39 + k * 6, 70 - k * 6.2))).join(""), "nf");
  line(g, open([P(-13.6, 39, 70), P(-13.6, 81, 26.6)]), "nf sil");

  const DK = rrect(-32, -24, 32, 24, 8, 5), DI = rrect(-30, -22, 30, 22, 7, 5);
  const CB = rrect(-34, -19, 8, 19, 4, 5), CI = rrect(-32, -17, 8, 17, 3, 5);
  const HB = rrect(-4, -28, 44, 28, 22, 9), HT = rrect(-2, -23, 34, 23, 18, 9), HI = rrect(0, -21, 32, 21, 16, 9);
  const UB = rrect(-26, -9, -12, 9, 2, 4), UI = rrect(-25, -8, -13, 8, 1.4, 4);

  const sp = [spring(REST[0]), spring(REST[1])];
  let last = "";
  function draw() {
    const key = sp[0].x.toFixed(4) + "," + sp[1].x.toFixed(4) + most;
    if (key === last) return;
    last = key;
    const p = rad(sp[0].x * most), r = rad(sp[1].x * most * 0.7), cp = Math.cos(p), s_p = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    const w = (x, y, z) => { const x1 = x * cp + z * s_p, z1 = z * cp - x * s_p; return [x1, y * cr + z1 * sr, ZP + z1 * cr - y * sr]; };
    const T = (x, y, z) => P(...w(x, y, z)), at = (ring, z) => ring.map((q) => T(q.u, q.v, z));
    const body = (s, lo, z0, hi, z1, inn) => put(s, { sil: poly(hull(at(lo, z0).concat(at(hi, z1)))), crease: poly(at(inn, z1)) });
    body(deck, DK, -5, DK, 0, DI);
    body(cab, CB, 0, CB, 34, CI);
    body(unit, UB, 34, UB, 39, UI);
    body(hood, HB, 4, HT, 40, HI);
    const near = HB.map((q, i) => i).filter((i) => front(HB[i]));
    const mid = (i, t) => T(HB[i].u + (HT[i].u - HB[i].u) * t, HB[i].v + (HT[i].v - HB[i].v) * t, 4 + 36 * t);
    ribs.setAttribute("d", near.filter((_, k) => k % 5 === 2).map((i) => seg(mid(i, 0.02), mid(i, 0.97))).join(""));
    door.setAttribute("d", poly(rrect(-29, 1, -16, 25, 1.4, 4).map((q) => T(q.u, 19, q.v))) + poly(rrect(-26, 14, -19, 21, 1.2, 4).map((q) => T(q.u, 19, q.v))));
    for (const m of rams) {
      const e = w(...m.t), a = P(...m.b), b = P(...e), h = [a[0] + (b[0] - a[0]) * 0.58, a[1] + (b[1] - a[1]) * 0.58];
      const cap = (u, v, q) => poly(hull([u, v].flatMap((c) => circ(q, 16).map((o) => [c[0] + o.u, c[1] + o.v]))));
      m.rod.setAttribute("d", cap(h, b, 2.4));
      m.tube.setAttribute("d", cap(a, h, 4.6));
    }
  }
  draw();
  const L = register(stage, (dt) => { const a = stepS(sp[0], dt), b = stepS(sp[1], dt); draw(); return a || b; });
  bag.add(L.unregister);
  function aim(p) {
    sp[0].t = p ? clamp((p[0] - 200) / 100, -1, 1) : REST[0];
    sp[1].t = p ? clamp((170 - p[1]) / 90, -1, 1) : REST[1];
    read.textContent = p ? Math.round(-sp[0].t * most) + "°" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; L.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "cockpitview",
  means: "A flight simulator on six rams: the pod pitches and rolls toward the pointer, and each ram stretches to carry it.",
  rules: [1, 3, 5, 6],
  range: [8, 16, 20],
  tour: [[110, 130], [300, 120], [280, 210], null],
  mount,
});
