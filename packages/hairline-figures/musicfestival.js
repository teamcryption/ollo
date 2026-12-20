/**
 * Music festival: an arched stage at the back of a field, peaked tents with
 * pennants down both sides, and a fan-shaped crowd with its arms up. The
 * crowd jumps in a wave: highest under the pointer, then a second ring
 * further out. At rest a small swell stands near the front, one fan bright.
 * The slider is how high they jump.
 *
 * The pattern: a continuous field (terrain) over a crowd; the hit is on the
 * ground's plane, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS, r2,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 134, S = 1.5, MID = 66, FAV = [66, 84];
const TENTS = [[14, 78], [14, 108], [118, 20], [118, 50]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 40], [L, 0, -5], [0, L, -5], [L, L, -5], [MID, 8, 88]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(par), prism(P, front, o, i, z0, z1)); };
  const path = (par, cls, d) => mk("path", { class: cls, d }, par);
  const pennant = (par, x, y, z) => {
    path(par, "nf", seg(P(x, y, z), P(x, y, z + 12)));
    path(par, "", poly(fillet([P(x, y, z + 12), P(x + 9, y - 1, z + 9), P(x, y, z + 6)], [0.4, 0.6, 0.4])));
  };

  box(g, 0, 0, L, L, -5, 0, 14, 1.8);
  // the arched stage: a deep shell, its mouth, two ribs running back, a deck
  const arch = (hw, h, y, z0) => Array.from({ length: 31 }, (_, k) => { const a = (k / 30) * Math.PI; return P(MID + hw * Math.cos(a), y, z0 + h * Math.sin(a)); });
  path(g, "sil", poly(hull([...arch(46, 72, 40, 0), ...arch(46, 72, 8, 0)])));
  path(g, "nf lo", open(arch(46, 72, 30, 0).slice(0, 19)) + open(arch(46, 72, 19, 0).slice(0, 19)));
  path(g, "sil", poly(arch(46, 72, 40, 0)));
  path(g, "", poly(arch(38, 62, 40, 0)));
  path(g, "nf lo", open(arch(30, 53, 34, 4)) + open(arch(22, 43, 28, 8)));
  box(g, 26, 36, 106, 50, 0, 9, 2, 1.2);
  box(g, 55, 38, 77, 45, 9, 18, 1.4, 1);
  for (const x of [28, 92]) {
    box(g, x, 38, x + 12, 48, 9, 34, 1.4, 1);
    for (const z of [15.5, 27]) path(g, "nf lo", poly(circ(3.8, 24).map((q) => P(x + 6 + q.u, 48, z + q.v))));
  }
  pennant(g, MID, 24, 72);

  const things = TENTS.map(([x, y]) => ({ x, y, tent: true }));
  for (let j = 0; j < 6; j++) {
    const half = [2, 3, 3, 4, 3, 2][j] + (j % 2 ? 0 : 0.5);
    for (let i = -half; i <= half; i++) things.push({ x: MID + i * 11, y: 62 + j * 12.4 });
  }
  things.sort((a, b) => a.x + a.y - b.x - b.y);
  const fans = [];
  for (const t of things) {
    const G = mk("g", {}, g), { x, y } = t;
    if (t.tent) {
      const w = 11, foot = ringAt(P, rrect(x - w, y - w, x + w, y + w, 1.5, 4), 0), eave = ringAt(P, rrect(x - w - 1, y - w - 1, x + w + 1, y + w + 1, 1.5, 4), 11), top = P(x, y, 30);
      path(G, "sil", poly(hull([...foot, ...eave])));
      path(G, "nf lo", seg(P(x - 4, y + w, 0), P(x - 1, y + w, 9)) + seg(P(x + 4, y + w, 0), P(x - 1, y + w, 9)));
      const mid = (a, b) => P(x + a * w * 0.42, y + b * w * 0.42, 17), end = (a, b) => P(x + a * (w + 0.6), y + b * (w + 0.6), 11);
      path(G, "sil", poly([top, mid(-1, 1), end(-1, 1), end(1, 1), end(1, -1), mid(1, -1)]));
      path(G, "nf lo", open([top, mid(1, 1), end(1, 1)]));
      pennant(G, x, y, 30);
      continue;
    }
    const foot = circ(3.1, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), [hx, hy] = P(x, y, 13.4), ex = 5.2, r = 2.7 * S;
    const arms = path(G, "nf", open([[hx - 2, hy + 5], [hx - ex - 1.5, hy + 1], [hx - ex - 1, hy - 7]]) + open([[hx + 2, hy + 5], [hx + ex + 1.5, hy + 1], [hx + ex + 1, hy - 7]]));
    const body = path(G, "", poly(hull([...ringAt(P, foot, 0), ...ringAt(P, foot, 9)])));
    const head = path(G, "", poly(Array.from({ length: 20 }, (_, k) => [hx + r * Math.cos(k * Math.PI / 10), hy + r * Math.sin(k * Math.PI / 10)])));
    const f = { x, y, G, marks: [arms, body, head], last: NaN };
    f.rest = 5 * Math.exp(-(((x - FAV[0]) / 16) ** 2 + ((y - FAV[1]) / 14) ** 2));
    f.sp = spring(f.rest, { eps: 0.02 });
    fans.push(f);
  }
  const closest = (x, y) => fans.reduce((a, f) => (Math.hypot(f.x - x, f.y - y) < Math.hypot(a.x - x, a.y - y) ? f : a));
  const fav = closest(...FAV);

  const draw = () => { for (const f of fans) if (f.sp.x !== f.last) { f.last = f.sp.x; f.G.setAttribute("transform", "translate(0 " + r2(-Math.max(0, f.sp.x) * S * 0.866) + ")"); } };
  const B = register(stage, (dt) => { let m = false; for (const f of fans) if (stepS(f.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const near = over && closest(...over);
    for (const f of fans) {
      const d = near ? Math.hypot(f.x - near.x, f.y - near.y) : 0;
      f.sp.t = near ? amp * (0.5 + 0.5 * Math.cos(d * 0.15)) * Math.max(0.25, 1 - d / 95) : f.rest;
      for (const m of f.marks) m.classList.toggle("hi", f === (near || fav));
    }
    read.textContent = near ? Math.round(88 + amp * 0.8 + 6 * (1 - Math.min(1, (near.y - 62) / 58))) + " dB" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 8); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { amp = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "musicfestival",
  means: "A music festival field: the crowd before the arched stage jumps in a wave that spreads out from the pointer.",
  rules: [1, 3, 5, 8],
  range: [10, 18, 24],
  tour: [[132, 186], [202, 221], [168, 203], null],
  mount,
});
