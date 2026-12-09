/**
 * Hibachi: a square wooden brazier with a liner, a bed of coal lumps and a
 * pair of fire tongs standing in the ash. The pointer is a breath of air:
 * the coals nearest it swell and glow, their ember dots going bright, and
 * the glow falls off with distance. At rest the coals smoulder unevenly, one
 * lump bright. The slider is how far the glow reaches.
 *
 * The pattern: a falloff field over parts (terrain's springs); the hit is on
 * the ash plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, clamp, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZT = 30, FAV = 3;
const COALS = [[-18, -10, 7], [-3, -14, 6], [13, -9, 7], [-10, 4, 6.5], [6, 5, 7.5], [20, 7, 6], [-20, 13, 5.5], [-2, 15, 6]];
const REST = [0.2, 0.5, 0.15, 0.9, 0.35, 0.1, 0.25, 0.45];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-36, -28, 0], [36, 28, 0], [36, -28, 0], [-36, 28, 0], [-30, -30, 58], [0, 0, ZT + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-36, -28, 36, 28, 9, 2.2);
  put(solid(g), prism(P, front, br, bi, 0, ZT));
  const [lr] = rings(-30, -22, 30, 22, 6, 1);
  mk("path", { class: "nf lo", d: poly(ringAt(P, lr, ZT)) }, g);
  // the tongs, standing in the far corner of the ash
  mk("path", { class: "nf sil", d: seg(P(-24, -14, ZT), P(-31, -27, 58)) + seg(P(-21, -16, ZT), P(-26, -30, 58)) }, g);

  const coals = COALS.map(([x, y, r], k) => ({ k, x, y, r, h: spring(REST[k]), drawn: NaN }))
    .sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const c of coals) {
    c.s = solid(g);
    c.dot = flatDot(g, C, 1.3, "dot off");
  }
  function draw(c) {
    const h = c.h.x;
    if (Math.abs(h - c.drawn) < 1e-3) return;
    c.drawn = h;
    const top = 2.5 + 9 * h, pts = [];
    for (const [f, z] of [[1, 0], [0.8, top * 0.6], [0.4, top]]) pts.push(...ringAt(P, disc(c.x, c.y, c.r * f), ZT - 0.5 + z));
    put(c.s, { sil: poly(hull(pts)), crease: "" });
    place(c.dot, P(c.x, c.y, ZT - 0.5 + top));
    c.dot.setAttribute("class", h > 0.62 ? "dot" : h > 0.3 ? "dot m" : "dot off");
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of coals) { if (stepS(c.h, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const c of coals) {
      if (!over) { c.h.t = REST[c.k]; continue; }
      const d = Math.hypot(over[0] - c.x, over[1] - c.y);
      if (d < bd) { bd = d; near = c; }
      const f = d / reach;
      c.h.t = f < 1 ? 1 - 0.69 * f : Math.max(0.09, 0.31 - 0.22 * (f - 1));
    }
    for (const c of coals) c.s.sil.classList.toggle("hi", near ? c === near : c.k === FAV);
    read.textContent = near ? Math.round(400 + 500 * near.h.t) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      over = Math.abs(x) > 46 || Math.abs(y) > 38 ? null : [clamp(x, -30, 30), clamp(y, -22, 22)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  retarget();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hibachi",
  means: "A wooden hibachi of coals: the lumps nearest the pointer swell and glow bright, and the glow falls off with distance.",
  rules: [1, 2, 3, 4],
  range: [14, 26, 44],
  tour: [[140, 150], [202, 159], [270, 168], null],
  mount,
});
