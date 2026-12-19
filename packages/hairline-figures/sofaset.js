/**
 * Corner sofa: an L-shaped sectional in three modules round a low coffee
 * table. The corner stays where it is; the module under the pointer, the
 * chaise or the arm end, slides away from it, farther the farther out the
 * pointer is, and the other follows a little. At rest the chaise stands a
 * hand's width off, bright. The slider is how far the modules slide.
 *
 * The pattern: a continuous reach, one spring per module; the hit is on the
 * seats' resting plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 38, SEAT = 22, BACK = 40, REST = [11, 3], FAR = 40;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[0, 0, BACK], [112, 0, 30], [112, D, 0], [0, 140, 0], [D, 140, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 2.5, b = 1) => {
    const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s.sil;
  };
  const disc = (x, y, r) => circ(r, 48).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  box(g, 26, 26, 112, 112, 0, 1, 5, 2.5);                  // the rug

  // the corner: backs on both far sides, one square cushion
  const corner = mk("g", {}, g);
  box(corner, 0, 0, D, D, 4, 15);
  box(corner, 0, 0, 7, D, 4, 33); box(corner, 7, 0, D, 7, 4, 33);
  box(corner, 7, 14, 14, D, SEAT, BACK, 3); box(corner, 10, 7, D, 14, SEAT, BACK, 3);
  box(corner, 13, 13, D, D, 15, SEAT, 3, 1.4);

  // the arm end: two seats along the back, closed by an arm
  const arm = mk("g", {}, g), hiA = [];
  box(arm, D + 1, 0, 92, D, 4, 15);
  box(arm, D + 1, 0, 92, 7, 4, 33);
  for (const x of [D + 1, 65.5]) box(arm, x, 7, x + 26, 14, SEAT, BACK, 3);
  for (const x of [D + 1, 65.5]) hiA.push(box(arm, x, 13, x + 26, D + 1, 15, SEAT, 3, 1.4));
  // a scatter cushion leaning on the back
  const pil = (y, dy) => fillet([[70, SEAT], [87, SEAT], [87, SEAT + 15], [70, SEAT + 15]], [3, 3, 3, 3], 4).map(([x, z]) => P(x, y - (z - SEAT) * dy, z));
  const near = pil(22, 0.4);
  mk("path", { class: "sil", d: poly(hull(near.concat(pil(18, 0.4)))) }, arm);
  mk("path", { class: "nf lo", d: open(near.slice(8, 19)) }, arm);
  box(arm, 92, 0, 101, D + 1, 4, 29, 3.5, 1.4);

  // the chaise: a seat with a back, and a long open end to put the feet on
  const chaise = mk("g", {}, g), hiC = [];
  box(chaise, 0, D + 1, D, 104, 4, 15);
  box(chaise, 0, D + 1, 7, 70, 4, 33);
  box(chaise, 7, D + 1, 14, 69, SEAT, BACK, 3);
  hiC.push(box(chaise, 0, 70, D + 1, 105, 15, SEAT, 3.5, 1.4));
  hiC.unshift(box(chaise, 13, D + 1, D + 1, 70, 15, SEAT, 3, 1.4));
  chaise.append(hiC[1].parentNode);

  // the coffee table on three legs, in the arms of the L
  const table = mk("g", {}, g);
  for (const [x, y] of [[60, 70], [78, 60], [80, 82]]) put(solid(table), prism(P, front, disc(x, y, 1.2), null, 1, 14));
  put(solid(table), prism(P, front, disc(73, 72, 18), disc(73, 72, 16.6), 14, 16.5));
  put(solid(table), prism(P, front, disc(70, 68, 5), disc(70, 68, 3.8), 16.5, 19));

  const mods = [
    { el: chaise, hi: hiC, sp: spring(REST[0]), dx: 0, dy: 1, last: NaN },
    { el: arm, hi: hiA, sp: spring(REST[1]), dx: 1, dy: 0, last: NaN },
  ];
  const o = P(0, 0, 0);
  const B = register(stage, (dt) => {
    let m = false;
    for (const k of mods) {
      if (stepS(k.sp, dt)) m = true;
      if (k.sp.x === k.last) continue;
      k.last = k.sp.x;
      const p = P(k.dx * k.last, k.dy * k.last, 0);
      k.el.setAttribute("transform", `translate(${(p[0] - o[0]).toFixed(2)} ${(p[1] - o[1]).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let a = -1;
    if (over) {
      const [x, y] = over;
      a = y > x ? 0 : 1;
      const gap = clamp((Math.max(x, y) - 22) / 50, 0.1, 1) * FAR * reach;
      mods[a].sp.t = a ? gap * 0.8 : gap;
      mods[1 - a].sp.t = gap * 0.2;
    } else mods.forEach((k, i) => { k.sp.t = REST[i]; });
    mods.forEach((k, i) => k.hi.forEach((s) => s.classList.toggle("hi", i === (a < 0 ? 0 : a))));
    read.textContent = a < 0 ? "rest" : Math.round(mods[a].sp.t * 2.4) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const q = unproj(C, p[0], p[1], SEAT);
      over = q[0] < -22 || q[1] < -22 || q[0] > 135 || q[1] > 150 ? null : q;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "sofaset",
  means: "A corner sofa in three modules: the chaise or the arm end under the pointer slides away from the corner, and the other follows a little.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.85, 1],
  tour: [[110, 180], [250, 140], [150, 160], null],
  mount,
});
