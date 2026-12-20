/**
 * Juice bar: a bar with three blenders, each under its own glass hopper of
 * fruit set in a striped canopy, a tall cup with a straw by each and stools in
 * front. The pointer picks a blender: the fruit drops out of its hopper into
 * the jug, one after another, and the juice comes up; the others let fall
 * less, staggered from it. At rest one jug is part filled, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row, picked by screen x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, STEP = 44, X0 = 24, X1 = 136, BY = 34, BT = 32, SH = 88, REST = [0.05, 0.4, 0], FAV = 1, NF = 5;
const JUG = [BT + 8, BT + 30];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const jugR = (z) => lerp(6.5, 10.5, (z - JUG[0]) / (JUG[1] - JUG[0]));
const NEST = [[-5, 99], [5, 99.5], [0, 95], [-3.5, 105], [4.5, 106]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[0, 0, 0], [X1, 0, 0], [0, 82, 0], [X1, 82, -4], [X0, 24, 114], [X1, 10, SH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const can = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const turn = (x, y, prof) => poly(hull(prof.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z))));

  box(g, -2, 0, X1 + 2, 82, -4, 0, 8, 2);
  for (const x of [4, X1 - 8]) box(g, x, 10, x + 4, 14, 0, SH, 1, 0.6);
  // the bar, its planks and its top
  box(g, 4, 20, X1 - 4, 46, 0, BT - 3, 2, 1.2);
  let d = "";
  for (let x = 14; x < X1 - 8; x += 9) d += open([P(x, 46, 3), P(x, 46, BT - 6)]);
  line(g, d);
  box(g, 0, 16, X1, 52, BT - 3, BT, 3, 1.4);

  const jugs = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, p = mk("g", {}, g);
    box(p, x - 8, BY - 8, x + 8, BY + 8, BT, BT + 8, 3, 1);
    mk("circle", { class: "dot m", r: 1.6, cx: P(x, BY + 8, BT + 4)[0], cy: P(x, BY + 8, BT + 4)[1] }, p);
    // the handle behind, then the jug
    const h = [[8, 12], [17, 12], [17, 25], [9, 26]].map(([u, z]) => P(x + u, BY, BT + z));
    line(p, open(fillet(h, [0, 4, 4, 0], 5)), "nf sil");
    const sil = line(p, turn(x, BY, JUG.map((z) => [jugR(z), z])), "sil");
    line(p, poly(ringAt(P, disc(x, BY, jugR(JUG[1]) - 1), JUG[1])));
    jugs.push({ k, x, sil, juice: line(p, "", ""), top: line(p, ""), fruit: [], t: tween(REST[k]), last: NaN });
    // the cup and its straw
    line(p, open([P(x + 20, 45, BT + 6), P(x + 21, 44, BT + 21), P(x + 25, 44, BT + 23)]), "nf");
    line(p, turn(x + 20, 45, [[2.8, BT], [4.2, BT + 13]]), "");
    line(p, poly(ringAt(P, disc(x + 20, 45, 3.4), BT + 13)));
  }
  // the fruit falls in front of the jugs' rims and behind the canopy
  const falls = mk("g", {}, g);
  // the canopy: a deep board with a scalloped hem
  box(g, 0, 8, X1, 42, SH - 2, SH + 1, 3, 1.4);
  const hem = (f, n) => {
    const pts = [f(0, SH - 2)];
    for (let i = 0; i < n; i++) for (let j = 1; j <= 8; j++) pts.push(f((i + j / 8) / n, SH - 8 - 3.5 * Math.sin((j / 8) * Math.PI)));
    line(g, poly([...pts, f(1, SH - 2)]), "");
    let s = "";
    for (let i = 1; i < n; i++) s += open([f(i / n, SH - 2), f(i / n, SH - 8)]);
    line(g, s);
  };
  hem((t, z) => P(2 + t * (X1 - 4), 42, z), 12);
  hem((t, z) => P(X1, 41 - t * 32, z), 4);
  // the hoppers stand through it, each full of one fruit
  for (const j of jugs) {
    line(g, turn(j.x, 27, [[5, SH + 1], [12, SH + 11], [12, SH + 22]]), "sil");
    line(g, poly(ringAt(P, disc(j.x, 27, 11), SH + 22)));
    const r = [3.9, 3.2, 4.2][j.k];
    for (let i = 0; i < NF; i++) {
      const up = mk("ellipse", { rx: r * 1.5, ry: r * 1.5 }, g), dn = mk("ellipse", { rx: r * 1.5, ry: r * 1.5 }, falls);
      j.fruit.push({ up, dn, i });
    }
  }
  // stools along the front
  for (const x of [26, 68, 110]) { can(g, x, 68, 6, 0, 1.6); can(g, x, 68, 1.2, 1.6, 17, 0.4); can(g, x, 68, 8, 17, 20.5, 1.1); }

  const set = (c, p, on) => { c.setAttribute("cx", p[0].toFixed(2)); c.setAttribute("cy", p[1].toFixed(2)); c.setAttribute("visibility", on ? "visible" : "hidden"); };
  function draw(j, t) {
    if (t === j.last) return;
    j.last = t;
    const z = JUG[0] + 1 + 11 * t, low = disc(j.x, BY, jugR(JUG[0]) - 1.2), top = disc(j.x, BY, jugR(z) - 1.2);
    j.juice.setAttribute("d", t < 0.02 ? "" : poly(hull([...ringAt(P, low, JUG[0] + 1), ...ringAt(P, top, z)])));
    j.top.setAttribute("d", t < 0.02 ? "" : poly(ringAt(P, disc(j.x, BY, jugR(z) - 2), z)));
    for (const f of j.fruit) {
      // each fruit leaves in its turn and lands in the juice, where it stays afloat
      const [u, h] = NEST[f.i], q = clamp((t - [0.42, 0.22, 0.1, 0.62, 0.82][f.i]) / 0.17, 0, 1), e = q * q;
      const zz = lerp(h, z + 2 + [0, 0.5, -2, 4, 4.6][f.i], e), below = q > 0.12, s = 1 - 0.1 * e;
      const at = P(j.x + u * 0.7 * s, lerp(27, BY, e) - u * 0.7 * s, zz);
      set(f.up, at, !below);
      set(f.dn, at, below && zz < SH - 8);
    }
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const j of jugs) { draw(j, tval(j.t, now)); if (!tdone(j.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = jugs.map((j) => P(j.x, BY, BT + 18)[0]);
  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    jugs.forEach((j, k) => {
      const t = a < 0 ? REST[k] : [1, 0.8, 0.6][Math.abs(k - a)];
      tset(j.t, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      j.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "500 ml";
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, {
    move: ([x]) => { const e = mids.map((m) => Math.abs(m - x)), m = Math.min(...e); choose(m < 70 ? e.indexOf(m) : -1); },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "juicebar",
  means: "A juice bar: over a blender, fruit drops from the hopper above it into the jug and the juice rises; the others follow less.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[156, 129], [208, 155], [261, 181], null],
  mount,
});
