/**
 * Pizza kitchen: two walls on a slab, a domed oven with its arched mouth and
 * flue, a counter in line with it and a bench of dough. The pointer's place
 * along that line is where the peel goes: it slides the pizza off the counter
 * and through the mouth. At rest the pizza waits on the counter and the mouth
 * is bright. The slider is how quickly the peel follows.
 *
 * The pattern: one continuous slide (a spring); the hit is on the counter's
 * plane, which never moves. The oven's front is painted over the pizza, with
 * the mouth left open in it.
 */
const {
  Cam, circ, clamp, facing, fit, hull, mk, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const W = 108, WALL = 58, TOP = 22, OY = 31, MX = 54, REST = 79, IN = 37;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const arch = (c, w, z0, zs, h) => {
  const p = [[c - w, z0]];
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); p.push([c + w * Math.cos(a), zs + h * Math.sin(a)]); }
  return [...p, [c + w, z0]];
};
const wind = (pts, s) => {
  let a = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; });
  return a * s > 0 ? pts : [...pts].reverse();
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[14, OY, 98], [W, -4, 0], [-4, W, 0], [W, W, -3], [W, -4, WALL], [-4, W, WALL]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const can = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const onX = (x, pts) => pts.map(([y, z]) => P(x, y, z)), onY = (y, pts) => pts.map(([x, z]) => P(x, y, z));
  const dome = (p, x, y, r, z0, h) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pts.push(...ringAt(P, disc(x, y, Math.max(0.1, r * Math.cos(a))), z0 + h * Math.sin(a))); }
    return line(p, poly(hull(pts)), "sil");
  };

  box(g, -4, -4, W, W, -3, 0, 2, 1);
  box(g, -4, -4, 0, W, 0, WALL);
  box(g, 0, -4, W, 0, 0, WALL);
  // pans hung from a rail on the right wall, a window on the left one
  line(g, seg(P(62, 0, 50), P(102, 0, 50)));
  for (const [x, r] of [[68, 5], [82, 6.5], [96, 4.5]]) {
    const c = circ(r, 28).map((q) => [x + q.u, 42 - r + q.v]);
    line(g, seg(P(x, 0, 50), P(x, 0, 42)));
    line(g, poly(onY(1, c)), "");
  }
  line(g, poly(onX(0, arch(84, 12, 24, 38, 10))), "");
  line(g, seg(P(0, 84, 24), P(0, 84, 48)) + seg(P(0, 72, 36), P(0, 96, 36)));

  // the oven: flue, plinth with its log store, dome, the dark of the mouth
  can(g, 14, OY, 5, 30, 70);
  box(g, 3, 3, MX, 59, 0, TOP, 3, 1.2);
  line(g, poly(onX(MX, arch(OY, 13, 0, 8, 8))), "");
  dome(g, 28, OY, 26, TOP, 31);
  const mouth = onX(MX, arch(OY, 16, TOP, TOP + 7, 13));
  const outer = arch(OY, 20.5, TOP, TOP + 8, 16.5);
  line(g, poly(mouth), "lo");
  box(g, 62, 11, 100, 51, 0, TOP, 2, 1.1);

  // the peel and its pizza
  const steam = [0, 1, 2].map(() => line(g, "", "nf sil"));
  const peel = mk("g", {}, g), handle = solid(peel), blade = solid(peel), pie = solid(peel), tops = line(peel, "");
  // the oven's front over them, with the mouth open in it
  const shell = wind(hull([...onX(MX, outer), ...onX(34, outer)]), 1);
  line(g, poly(shell) + poly(wind(mouth, -1)), "sil");
  line(g, open(onX(MX, outer)));
  const rim = line(g, open(mouth), "nf sil");

  // the dough bench
  box(g, 8, 74, 56, 100, 0, 20, 2, 1.1);
  for (const [x, y] of [[16, 81], [28, 81], [16, 92], [28, 92]]) dome(g, x, y, 4.4, 20, 5);
  can(g, 45, 86, 6.5, 20, 27, 1.2);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(x) {
    if (Math.abs(x - drawn) < 0.01) return;
    drawn = x;
    let [a, i] = rings(x + 13, OY - 1.7, x + 50, OY + 1.7, 1.6, 0.5);
    put(handle, prism(P, front, a, i, TOP + 0.4, TOP + 2));
    [a, i] = rings(x - 15, OY - 15, x + 15, OY + 15, 8, 0.9);
    put(blade, prism(P, front, a, i, TOP, TOP + 1));
    put(pie, prism(P, front, disc(x, OY, 13.8), disc(x, OY, 11.4), TOP + 1, TOP + 3));
    let d = poly(ringAt(P, disc(x, OY, 11.4), TOP + 3));
    for (let k = 0; k < 6; k++) { const t = k * 1.257 + 0.4, r = k === 5 ? 0 : 7.2; d += poly(ringAt(P, disc(x + r * Math.cos(t), OY + r * Math.sin(t), 2.2, 14), TOP + 3)); }
    tops.setAttribute("d", d);
    // the flue smokes as the pizza goes in
    const heat = clamp((REST - x) / (REST - IN), 0, 1);
    steam.forEach((s, k) => s.setAttribute("d", heat < 0.02 ? "" : open(Array.from({ length: 17 }, (_, i) => { const t = i / 16, o = (k - 1) * 3.2, w = 3 * heat * Math.sin(t * 6 + k); return P(14 + o + w, OY - o - w, 73 + (k === 1 ? 3 : 0) + t * 22 * heat); }))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(x) {
    sp.t = x === null ? REST : clamp(x, IN, REST + 6);
    rim.classList.toggle("hi", x === null);
    pie.sil.classList.toggle("hi", x !== null);
    read.textContent = x === null ? "rest" : Math.round((REST + 6 - sp.t) * 3) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(unproj(C, p[0], p[1], TOP)[0]), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pizzakitchen",
  means: "A pizza kitchen: the peel follows the pointer and slides the pizza off the counter into the domed oven.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[255, 188], [232, 176], [212, 165], null],
  mount,
});
