/**
 * Cane crusher: a three-roller sugarcane mill, three tall rollers standing in
 * a row on a stone base between two posts, a beam across their tops, the
 * centre roller's shaft rising through it to a long sweep arm, and a juice
 * trough on the ground in front. Two canes lie in the two bites. The pointer,
 * along the canes, says how far they have been fed: the canes slide in, the
 * jointed round stalk goes into the bite and comes out the far side as a flat
 * crushed strip, the rollers and the sweep arm turn, and the juice in the
 * trough rises. At rest the canes are part way through and the waterline is
 * bright. The slider is how stiffly the mill follows.
 *
 * The pattern: a continuous aim (terrain's spring) on a fixed plane through
 * the canes.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 7.5, YS = [-16, 0, 16], ZC = 24, RC = 3, LEN = 50, FREST = 0.4, ZB = 46;
const VX = 0.612, VZ = 0.5; // toward the viewer, for a ring standing across x
const head = (f, k) => -2 + 42 * f - k * 7;
const angle = (f) => ((-100 + 110 * f) * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const tips = [0, 0.5, 1].map((f) => [52 * Math.cos(angle(f)), 52 * Math.sin(angle(f)), 74]);
  fit(C, [[-34, -30, 0], [30, 30, 0], [-58, -8, ZC], [44, 8, ZC], [22, 50, 0], [-22, 50, 0], [0, 0, 78]].concat(tips), 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(parent), prism(P, front, o, i, z0, z1)); };
  const rot = (ring, a) => ring.map((q) => ({ u: q.u * Math.cos(a) - q.v * Math.sin(a), v: q.u * Math.sin(a) + q.v * Math.cos(a), nu: q.nu * Math.cos(a) - q.nv * Math.sin(a), nv: q.nu * Math.sin(a) + q.nv * Math.cos(a) }));
  const ringX = (x, y, n = 20) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x, y + RC * Math.cos(t), ZC + RC * Math.sin(t)); });
  const halfX = (x, y) => Array.from({ length: 13 }, (_, i) => { const t = Math.atan2(VZ, VX) - Math.PI / 2 + (i / 12) * Math.PI; return P(x, y + RC * Math.cos(t), ZC + RC * Math.sin(t)); });

  block(-34, -30, 30, 30, 5, 1.8, 0, 5);
  block(-5, -28, 5, -22, 2, 1, 5, ZB + 2);
  // a roller with a seam that turns, and a cane between each pair
  const rollers = [], canes = [];
  YS.forEach((y, k) => {
    const s = solid(g);
    put(s, prism(P, front, circ(R, 28).map((q) => ({ ...q, v: q.v + y })), circ(R - 1.2, 28).map((q) => ({ ...q, v: q.v + y })), 5, ZB));
    rollers.push({ y, dir: k === 1 ? -1 : 1, off: k * 1.3, seam: mk("path", { class: "nf lo" }, s.g) });
    if (k < 2) {
      const cg = mk("g", {}, g);
      canes.push({ k, y: y + 8, round: mk("path", { class: "sil" }, cg), nodes: mk("path", { class: "nf lo" }, cg), flat: mk("path", { class: "sil" }, cg), edge: mk("path", { class: "nf lo" }, cg) });
    }
  });
  block(-5, 22, 5, 28, 2, 1, 5, ZB + 2);
  // the trough: an open box, its inner rim whole, the waterline bright inside
  const [to, ti] = rings(-22, 31, 22, 50, 3.5, 1.6);
  const trough = solid(g);
  put(trough, { sil: prism(P, front, to, ti, 0, 7).sil, crease: poly(ringAt(P, ti, 7)) });
  const rim = ringAt(P, ti, 7), juice = mk("path", { class: "nf hi" }, trough.g);
  const inside = ([x, y]) => rim.every((a, i) => { const b = rim[(i + 1) % rim.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -0.01; }) || rim.every((a, i) => { const b = rim[(i + 1) % rim.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) <= 0.01; });
  block(-6, -29, 6, 29, 2.5, 1.2, ZB + 2, ZB + 8);
  put(solid(g), prism(P, front, circ(3.4, 24), circ(2.4, 24), ZB + 8, 70));
  const arm = solid(g), cap = solid(g);
  put(cap, prism(P, front, circ(2.4, 20), circ(1.4, 20), 74, 77));

  const feed = spring(FREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function drawCane(c, f) {
    const xh = head(f, c.k), xt = xh - LEN, xr = Math.min(xh, -2);
    c.round.setAttribute("d", xr > xt ? poly(hull(ringX(xt, c.y).concat(ringX(xr, c.y)))) : "");
    let nd = "";
    for (let x = xt + 7; x < xr - 2; x += 9) nd += open(halfX(x, c.y));
    c.nodes.setAttribute("d", nd);
    if (xh <= -1) { c.flat.setAttribute("d", ""); c.edge.setAttribute("d", ""); return; }
    const prof = (y) => fillet([[-2, ZC - 4.5], [xh, ZC - 4], [xh + 1.5, ZC + 3.5], [-2, ZC + 4.5]], [0, 1.5, 1.5, 0], 3).map(([x, z]) => [x, y, z]);
    const near = prof(c.y + 0.7), far = prof(c.y - 0.7);
    c.flat.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    c.edge.setAttribute("d", open(near.filter((p) => p[2] > ZC).map((p) => P(...p))));
  }
  function draw() {
    const f = Math.round(feed.x * 1000) / 1000;
    if (f === last) return;
    last = f;
    canes.forEach((c) => drawCane(c, f));
    rollers.forEach((r) => {
      const a = r.dir * f * 5 + r.off, ca = Math.cos(a), sa = Math.sin(a);
      r.seam.setAttribute("d", ca + sa > 0.3 ? seg(P(R * ca, r.y + R * sa, 6), P(R * ca, r.y + R * sa, ZB - 1)) : "");
    });
    const zj = lerp(1.5, 6.2, f), far = run(ti, (q) => !front(q));
    const wl = far.flatMap((q, i) => { const n = far[i + 1] || q; return [0, 0.25, 0.5, 0.75].map((t) => P(lerp(q.u, n.u, t), lerp(q.v, n.v, t), zj)); }).filter(inside);
    juice.setAttribute("d", open(wl));
    const th = angle(f);
    put(arm, prism(P, front, rot(rrect(-5, -2.4, 52, 2.4, 2.4, 4), th), rot(rrect(-4.2, -1.6, 51.2, 1.6, 1.6, 4), th), 70, 74));
  }

  const B = register(stage, (dt) => { const m = stepS(feed, dt); draw(); return m; });
  bag.add(B.unregister);

  let lastRead = "";
  function aim(f) {
    feed.t = f ?? FREST;
    const r = f == null ? "rest" : (f * 4).toFixed(1) + " L";
    if (r !== lastRead) read.textContent = lastRead = r;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZC);
      if (x < -66 || x > 56 || y < -44 || y > 48) return aim(null);
      aim(Math.round(clamp((x + 42) / 84, 0, 1) * 100) / 100);
    },
    leave: () => aim(null),
  }));
  aim(null);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { feed.k = 100 * v; feed.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sugarcane",
  means: "A three-roller cane crusher: the pointer feeds the canes through the rollers, they come out flat and the juice trough fills.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 160], [216, 202], [244, 216], null],
  mount,
});
