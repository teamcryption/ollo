/**
 * Glass hearse: a tall carriage with glass walls in slim frames, a heavy
 * cornice roof with a raised crown and an urn finial at each corner, a
 * driver's box at the front and four spoked wheels. The pointer's place along
 * the carriage swings the glass side door open on its rear hinge, on a spring.
 * At rest the door is barely ajar, bright. The slider is how wide it can open.
 *
 * The pattern: one continuous angle (terrain's spring); the hit is the rest
 * pose's screen box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, seg, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VIEW = [0.61, 0.61, 0.5], W = 13, DX = 26, DW = 28, REST = 0.1;

/** A solid along w from w0 to w1, its ring in (u, v), placed by f(u, v, w). */
function oprism(P, f, ring, inner, w0, w1) {
  const a = ring.map((q) => P(...f(q.u, q.v, w0))), b = ring.map((q) => P(...f(q.u, q.v, w1)));
  const n0 = f(0, 0, w0), n1 = f(0, 0, w1);
  const vis = (n1[0] - n0[0]) * VIEW[0] + (n1[1] - n0[1]) * VIEW[1] + (n1[2] - n0[2]) * VIEW[2] > 0 ? w1 : w0;
  return { sil: poly(hull(a.concat(b))), crease: poly(inner.map((q) => P(...f(q.u, q.v, vis)))) };
}
/** A spoked wheel standing in the x–z plane, its outer face toward +y. */
function wheel(g, P, cx, cy, R) {
  const f = (u, v, w) => [cx + u, cy + w, R + v];
  put(solid(g), oprism(P, f, circ(R, 32), circ(R - 1.8, 32), -1.4, 1.4));
  let d = "";
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); d += seg(P(...f(c * 2.4, s * 2.4, 1.4)), P(...f(c * (R - 1.8), s * (R - 1.8), 1.4))); }
  mk("path", { d, class: "nf lo" }, g);
  mk("path", { d: poly(circ(2.4, 16).map((q) => P(...f(q.u, q.v, 1.6)))), class: "nf" }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.4);
  const pts = [[-47, -16, 0], [33, 16, 0], [-47, 16, 66], [33, -16, 66], [33, 16, 66], [-47, -16, 66], [DX, W + DW, 20]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const sp = pts.slice(0, 6).map((q) => P(...q)), xs = sp.map((q) => q[0]), ys = sp.map((q) => q[1]);
  const BX = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const g = mk("g", {}, svg);
  wheel(g, P, -24, -15, 11);
  wheel(g, P, 18, -15, 14);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-46, -11, -34, 11, 2, 1, 32, 37);
  box(-46, -11, -43, 11, 1.2, 0.5, 37, 44);
  box(-34, -W, 30, W, 2.5, 1.4, 18, 50);
  // glass panes in slim frames: the side's fixed pane, the door's opening, the back
  let d = poly(rrect(-30, 22, -2, 46, 1.5, 3).map((q) => P(q.u, W, q.v)));
  d += poly(rrect(DX - DW, 22, DX, 46, 1.5, 3).map((q) => P(q.u, W, q.v)));
  d += poly(rrect(-9, 22, 9, 46, 1.5, 3).map((q) => P(30, q.u, q.v)));
  mk("path", { d, class: "nf lo" }, g);
  box(-37, -16, 33, 16, 3, 1.5, 50, 54);
  const urn = (x, y) => {
    box(x - 1.4, y - 1.4, x + 1.4, y + 1.4, 1.4, 0.5, 54, 59);
    put(solid(g), prism(P, front, circ(2.8, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), circ(1.8, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), 59, 64));
  };
  urn(-34, -13);
  box(-28, -9, 24, 9, 3, 1.4, 54, 58);
  urn(-34, 13); urn(30, -13);
  wheel(g, P, -24, 15, 11);
  wheel(g, P, 18, 15, 14);
  urn(30, 13);
  const door = solid(g);
  door.sil.classList.add("hi");

  const ang = spring(max * REST);
  let last = NaN;
  function draw() {
    const a = ang.x;
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const cb = Math.cos(rad(a)), sb = Math.sin(rad(a));
    const f = (u, v, w) => [DX - u * cb + w * sb, W + 0.6 + u * sb + w * cb, v];
    put(door, oprism(P, f, rrect(0, 21, DW, 47, 1.5, 4), rrect(2.5, 23.5, DW - 2.5, 44.5, 1, 4), -0.6, 0.6));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    ang.t = over === null ? max * REST : over * max;
    read.textContent = over === null ? "rest" : `${Math.round(ang.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      over = x < BX[0] - 10 || x > BX[1] + 10 || y < BX[2] - 10 || y > BX[3] + 10 ? null : clamp((x - BX[0]) / (BX[1] - BX[0]), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "glasshearse",
  means: "A glass hearse: the pointer swings the glass side door open on its rear hinge, from shut to wide.",
  rules: [1, 3, 5, 6],
  range: [50, 95, 120],
  tour: [[134, 125], [241, 261], [210, 166], null],
  mount,
});
