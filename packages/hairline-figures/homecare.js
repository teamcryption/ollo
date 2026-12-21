/**
 * Home care visit: an open-top living room on one slab, two low back walls
 * with a two-pane window and a radiator, a deep wingback armchair, a side
 * table with a cup, and the visiting nurse's doctor bag on the floor, its two
 * jaws hinged along the frame, a handle on each. The nearer the pointer comes
 * to the bag, the wider its jaws open. At rest the bag stands just ajar,
 * bright. The slider is how far the jaws may open.
 *
 * The pattern: a continuous opening on a spring (terrain's falloff on one
 * part); the hit is on the floor plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 96, RY = 78, WT = 4, WH = 40, FZ = 3;
const BX0 = 46, BX1 = 84, BY0 = 46, BY1 = 66, BZ = FZ + 17, BC = [65, 56];
const REST = 6, V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxO = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [RX, RY, 0], [RX, 0, 0], [0, RY, 0], [0, 0, WH], [RX, 0, WH], [0, RY, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  /** A plate in any plane: s along U and w along Wv from O, thickness along N. */
  function plate(el, O, U, Wv, N, s0, s1, w0, w1, t1, r) {
    const at = (s, w, t) => P(O[0] + U[0] * s + Wv[0] * w + N[0] * t, O[1] + U[1] * s + Wv[1] * w + N[1] * t, O[2] + U[2] * s + Wv[2] * w + N[2] * t);
    const ring = rrect(s0, w0, s1, w1, r, 4), inner = rrect(s0 + 0.8, w0 + 0.8, s1 - 0.8, w1 - 0.8, Math.max(0.3, r - 0.8), 4);
    el.sil.setAttribute("d", poly(hull(ring.map((q) => at(q.u, q.v, 0)).concat(ring.map((q) => at(q.u, q.v, t1))))));
    const dot = (q) => [0, 1, 2].reduce((a, k) => a + (U[k] * q.nu + Wv[k] * q.nv) * V[k], 0) > 0;
    el.cr.setAttribute("d", open(run(inner, dot).map((q) => at(q.u, q.v, t1))));
    return at;
  }

  // the slab and the two back walls, the corner joined
  box(-2, -2, RX, RY, 0, FZ, 3, 1.2);
  const wx = box(0, 0, RX - 2, WT, FZ, WH, 1.4, 0.6);
  const wy = box(0, 0, WT, RY - 2, FZ, WH, 1.4, 0.6);
  // a two-pane window in the long wall, a radiator under it; a skirting line on the short wall
  const onX = (q) => P(q.u, WT, q.v);
  mk("path", { class: "nf lo", d: poly(rrect(30, 16, 74, 36, 1.5, 3).map(onX)) + poly(rrect(32, 18, 74 - 2, 34, 1, 3).map(onX)) + seg(P(52, WT, 18), P(52, WT, 34)) }, wx.g);
  const rad = box(34, WT, 70, WT + 3, FZ + 3, FZ + 12, 1.2, 0.5);
  let fins = "";
  for (let x = 38; x <= 66; x += 4) fins += seg(P(x, WT + 3, FZ + 4.5), P(x, WT + 3, FZ + 10.5));
  mk("path", { class: "nf lo", d: fins }, rad.g);
  mk("path", { class: "nf lo", d: poly(rrect(22, FZ + 4, 56, WH - 6, 2, 4).map((q) => P(WT, q.u, q.v))) + seg(P(WT, 24, WH - 10), P(WT, 54, WH - 10)) }, wy.g);

  // the wingback armchair: back, far arm, seat, cushion, near arm
  box(10, 18, 18, 46, FZ, FZ + 34, 4, 1.2);
  box(18, 18, 38, 24, FZ, FZ + 20, 3, 1);
  box(18, 24, 38, 40, FZ, FZ + 12, 3, 1);
  box(19, 25, 36, 39, FZ + 12, FZ + 15, 2.5, 0.9);
  box(18, 40, 38, 46, FZ, FZ + 20, 3, 1);
  // the side table with a cup
  box(44, 12, 56, 24, FZ, FZ + 2, 1.5, 0.6);
  box(48.5, 16.5, 51.5, 19.5, FZ + 2, FZ + 15, 1.2, 0.4);
  box(43, 11, 57, 25, FZ + 15, FZ + 17, 2, 0.6);
  const cup = circ(2.4, 14).map((q) => ({ ...q, u: q.u + 50, v: q.v + 18 }));
  put(solid(g), prism(P, front, cup, cup.map((q) => ({ ...q, u: 50 + (q.u - 50) * 0.7, v: 18 + (q.v - 18) * 0.7 })), FZ + 17, FZ + 21));

  // the doctor bag: body, then the far jaw, then the near jaw
  const body = box(BX0, BY0, BX1, BY1, FZ, BZ, 3, 1.1);
  const inside = mk("path", { class: "nf lo" }, body.g);
  const jawF = solid(g), handF = mk("path", {}, g);
  const jawN = solid(g), handN = mk("path", {}, g);
  const HW = (BY1 - BY0) / 2, JL = HW / Math.cos(0.4);

  function draw(o) {
    const a = 0.4 + (o * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    inside.setAttribute("d", o > 3 ? poly(rrect(BX0 + 2, BY0 + 2, BX1 - 2, BY1 - 2, 1.5, 3).map((q) => P(q.u, q.v, BZ - 0.5))) : "");
    const atF = plate(jawF, [BX0 + 0.5, BY0 + 0.4, BZ], [0, c, s], [1, 0, 0], [0, -s, c], 0, JL, 0, BX1 - BX0 - 1, 1.4, 1.2);
    const atN = plate(jawN, [BX0 + 0.5, BY1 - 0.4, BZ], [0, -c, s], [1, 0, 0], [0, s, c], 0, JL, 0, BX1 - BX0 - 1, 1.4, 1.2);
    const arc = (at) => { const o = [], n = []; for (let i = 0; i <= 14; i++) { const t = (i / 14) * Math.PI, w = 12 + 13 * (1 - Math.cos(t)) / 2, b = at(JL - 1.6, w, 1.4); o.push([b[0], b[1] - 2.05 * 8 * Math.sin(t)]); n.unshift([b[0], b[1] - 2.05 * 6.4 * Math.sin(t)]); } return poly(o.concat(n)); };
    handF.setAttribute("d", arc(atF));
    handN.setAttribute("d", arc(atN));
  }

  const O = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(O, dt);
    if (O.x !== last) { draw(clamp(O.x, 0, 120)); last = O.x; }
    return m;
  });
  bag.add(B.unregister);
  [jawF, jawN, body].forEach((s) => s.sil.classList.add("hi"));

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ);
    if (x < -4 || x > RX + 4 || y < -4 || y > RY + 4) return leave();
    const d = Math.hypot(x - BC[0], y - BC[1]), f = d < 18 ? 1 : d < 48 ? lerp(1, 0.31, (d - 18) / 30) : 0.31;
    O.t = Math.round(REST + (maxO - REST) * f);
    read.textContent = O.t + "°";
    B.wake();
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function leave() { O.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxO = v; }, destroy: bag.dispose };
}

hairline({
  name: "homecare",
  means: "A home care visit: in a living room by the armchair, the nurse's bag opens its jaws wider the nearer the pointer comes.",
  rules: [1, 3, 5, 9],
  range: [60, 100, 130],
  tour: [[250, 150], [200, 191], [160, 200], null],
  mount,
});
