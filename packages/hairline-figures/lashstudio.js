/**
 * Lash studio: a treatment bed with a raised back and a pillow, on a pedestal,
 * a stool at its head and a ring lamp on a tall stand reaching over the
 * pillow. The pointer's place along the bed lowers the ring lamp down its
 * stand toward the face. At rest the lamp hangs part way, its ring bright.
 * The slider is how far the lamp can drop.
 *
 * The pattern: one continuous value on a spring, read from the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 96, BY = 34, ZB = 22, PX = -14, PY = 17, TOP = 92, RX = 12, R = 13, HI = 88, REST = 74;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[PX - 10, -6, -3], [BX + 6, BY + 30, -3], [BX + 6, -6, -3], [PX - 10, BY + 30, -3], [PX, PY, TOP + 2], [RX + R, PY + R, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(PX - 10, -6, BX + 6, BY + 30, 6, 2); put(solid(g), prism(P, front, r, i, -3, 0)); }

  // the lamp stand: a round foot and a pole, behind the head of the bed
  put(solid(g), prism(P, front, disc(PX, PY, 8), disc(PX, PY, 6.5), 0, 2));
  put(solid(g), prism(P, front, disc(PX, PY, 1.6, 12), disc(PX, PY, 1, 12), 2, TOP));

  // the bed: pedestal, base, flat cushion and a raised back with a pillow
  { const [r, i] = rings(34, 10, 64, 24, 3, 1); put(solid(g), prism(P, front, r, i, 0, 14)); }
  { const [r, i] = rings(0, 0, BX, BY, 6, 1.6); put(solid(g), prism(P, front, r, i, 14, ZB)); }
  { const [r, i] = rings(32, 1, BX - 1, BY - 1, 6, 1.6); put(solid(g), prism(P, front, r, i, ZB, ZB + 6)); }
  const back = [];
  for (const y of [1, BY - 1]) for (const [x, z] of [[32, ZB], [32, ZB + 6], [4, ZB + 26], [0, ZB + 22], [2, ZB]]) back.push(P(x, y, z));
  mk("path", { class: "sil", d: poly(hull(back)) }, g);
  mk("path", { class: "nf lo", d: seg(P(31, BY - 1, ZB + 6), P(4, BY - 1, ZB + 26)) }, g);
  const pil = [];
  for (const [x, z, r] of [[10, ZB + 22, 5], [14, ZB + 19, 5]]) pil.push(...ringAt(P, disc(x, PY, r, 16).map((q) => ({ ...q, v: PY + (q.v - PY) * 2.2 })), z));
  mk("path", { class: "sil", d: poly(hull(pil)) }, g);
  // a stool by the head
  put(solid(g), prism(P, front, disc(20, BY + 20, 2, 12), disc(20, BY + 20, 1.2, 12), 0, 22));
  put(solid(g), prism(P, front, disc(20, BY + 20, 8), disc(20, BY + 20, 6.5), 22, 26));

  const arm = solid(g), ring = mk("path", { class: "sil hi" }, g), hole = mk("path", { class: "lo" }, g);
  const z = spring(REST);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    const [r, i] = rings(PX - 1, PY - 1.4, RX - R + 2, PY + 1.4, 1, 0.5);
    put(arm, prism(P, front, r, i, h + 1, h + 3.5));
    ring.setAttribute("d", poly(hull(ringAt(P, disc(RX, PY, R, 40), h).concat(ringAt(P, disc(RX, PY, R, 40), h + 3)))));
    hole.setAttribute("d", poly(ringAt(P, disc(RX, PY, R - 4, 40), h + 3)));
  }

  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(z.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < PX - 10 || x > BX + 6 || y < -6 || y > BY + 30) return leave();
    const f = 1 - clamp(x / BX, 0, 1), lo = HI - drop;
    z.t = Math.round(lo + (HI - lo) * f);
    read.textContent = Math.round(z.t - ZB - 22) + " cm";
    B.wake();
  }
  function leave() { z.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drop = v; }, destroy: bag.dispose };
}

hairline({
  name: "lashstudio",
  means: "A lash bed with a raised back and a ring lamp on a stand: along the bed the pointer lowers the lamp toward the pillow.",
  rules: [1, 3, 5, 8],
  range: [10, 32, 34],
  tour: [[165, 164], [205, 212], [242, 259], null],
  mount,
});
