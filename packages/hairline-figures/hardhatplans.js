/**
 * Excavated basement: a gabled house on a block of earth cut away under it, so
 * the basement shows: its floor, a flight of steps, a boiler and the steel
 * props that carry the house. The pointer digs: the lower it is, the deeper
 * the floor drops, the steps and props growing down to it. At rest the
 * basement is half dug, its floor bright. The slider is the deepest dig.
 *
 * The pattern: one continuous spring; the hit is the pointer's height on the
 * drawing, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 66, Y = 54, M = 16, BOT = -50, DMIN = 9, REST = 23, RUN = 5.6, RISE = 4.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, over = null, drawn = NaN;
  const C = Cam(45, 0.5, 2.06);
  fit(C, [[-M, -M, 0], [X, -M, BOT], [-M, Y, BOT], [X, Y, BOT], [10, 12, 54]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b || 0.1); put(el, prism(P, front, o, b ? i : null, z0, z1)); return el; };

  // the earth behind and beside the dig, then the undug earth under the floor
  block(-M, -M, X, 0, 1.2, 1, BOT, 0);
  block(-M, 0, 0, Y, 1.2, 1, BOT, 0);
  const soil = solid(g), strata = mk("path", { class: "nf lo" }, soil.g);
  const floor = solid(g), boiler = solid(g), pipe = solid(g);
  const steps = Array.from({ length: 9 }, () => solid(g));
  const props = [[X - 3, 4], [3, Y - 3], [X - 3, Y - 3]].map(([x, y]) => ({ x, y, el: solid(g), foot: solid(g) }));
  const tub = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // the house: a floor slab, walls with a gable to the right, a chimney and two roof planes
  block(-1, -1, X + 1, Y + 1, 1, 0.8, -3.5, 0);
  const m = Y / 2, ex = (prof, x0, x1) => poly(hull([x0, x1].flatMap((x) => prof.map(([y, z]) => P(x, y, z)))));
  const walls = mk("g", {}, g);
  mk("path", { class: "sil", d: ex([[1, 0], [Y - 1, 0], [Y - 1, 23], [m, 43], [1, 23]], 1, X - 1) }, walls);
  const onY = (a, b, z0, z1) => poly([[a, z0], [b, z0], [b, z1], [a, z1]].map(([x, z]) => P(x, Y - 1, z)));
  const onX = (a, b, z0, z1) => poly([[a, z0], [b, z0], [b, z1], [a, z1]].map(([y, z]) => P(X - 1, y, z)));
  mk("path", {
    class: "nf lo",
    d: seg(P(X - 1, Y - 1, 0.5), P(X - 1, Y - 1, 20)) + onY(8, 20, 6, 15) + seg(P(14, Y - 1, 6), P(14, Y - 1, 15)) + onY(46, 58, 6, 15) + seg(P(52, Y - 1, 6), P(52, Y - 1, 15))
      + onX(9, 21, 6, 16) + seg(P(X - 1, 15, 6), P(X - 1, 15, 16)) + onX(33, 45, 6, 16) + seg(P(X - 1, 39, 6), P(X - 1, 39, 16)) + onX(m - 4, m + 4, 23, 32),
  }, walls);
  mk("path", { class: "", d: onY(28, 38, 0, 16) }, walls);
  block(26, Y - 1, 40, Y + 5, 0.8, 0.6, -2, 0.6);
  mk("path", { class: "sil", d: ex([[m, 42.5], [m, 45.5], [-4, 21.5], [-4, 18.5]], -3, X + 3) }, g);
  block(12, 12, 21, 20, 0.8, 0.8, 30, 53);
  const roof = mk("g", {}, g);
  mk("path", { class: "sil", d: ex([[m, 42.5], [m, 45.5], [Y + 4, 21.5], [Y + 4, 18.5]], -3, X + 3) }, roof);
  mk("path", { class: "nf lo", d: [0.25, 0.5, 0.75].map((t) => seg(P(-1.5, m + (m + 4) * t, 45.5 - 24 * t), P(X + 1.5, m + (m + 4) * t, 45.5 - 24 * t))).join("") + seg(P(X + 3, m, 45), P(X + 3, Y + 3.6, 21.4)) }, roof);

  function draw(d) {
    if (d === drawn) return;
    drawn = d;
    block(0, 0, X, Y, 1.2, 0, BOT, -d - 2.5, soil);
    let s = "";
    for (const [z, off] of [[-18, 0], [-25, 9], [-32, 3], [-39, 12], [-46, 5]]) {
      if (z > -d - 5) continue;
      for (let t = off; t + 8 < X; t += 19) s += seg(P(t + 2, Y, z), P(t + 9, Y, z));
      for (let t = off; t + 8 < Y; t += 19) s += seg(P(X, t + 2, z), P(X, t + 9, z));
    }
    strata.setAttribute("d", s);
    block(0, 0, X, Y, 1.2, 1.2, -d - 2.5, -d, floor);
    const h = Math.min(15, d - 4);
    put(boiler, prism(P, front, tub(X - 14, 24, 6), tub(X - 14, 24, 4.8), -d, -d + h));
    put(pipe, prism(P, front, tub(X - 14, 24, 1.2), null, -d + h, -3));
    steps.forEach((el, k) => {
      const z = -3.5 - RISE * (k + 0.6), x = 7 + k * RUN;
      if (z - 0.4 < -d) { put(el, { sil: "", crease: "" }); return; }
      block(x, Y - 18, x + RUN, Y - 7, 0.5, 0.5, -d, z, el);
    });
    for (const p of props) {
      put(p.foot, prism(P, front, tub(p.x, p.y, 2.6), null, -d, -d + 1));
      put(p.el, prism(P, front, tub(p.x, p.y, 1.3), null, -d + 1, -3.5));
      p.foot.g.after(p.el.g);
    }
  }
  const sp = spring(REST, { eps: 0.02 });
  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(sp.x); return mv; });
  bag.add(B.unregister);
  floor.sil.classList.add("hi");

  const top = P(X, Y, 12)[1], low = P(X, Y, BOT + 12)[1];
  function retarget() {
    sp.t = over === null ? REST : DMIN + (max - DMIN) * clamp((over - top) / (low - top), 0, 1);
    read.textContent = over === null ? "rest" : (sp.t / 10).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] > 70 && p[0] < 330 && p[1] > 8 && p[1] < 316 ? p[1] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hardhatplans",
  means: "A house over a cutaway basement: the lower the pointer, the deeper the basement floor is dug.",
  rules: [1, 3, 5, 6],
  range: [28, 42, 44],
  tour: [[209, 274], [209, 180], [240, 235], null],
  mount,
});
