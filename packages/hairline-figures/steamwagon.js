/**
 * Steam wagon: an early steam lorry. A cab at the front with an overhanging
 * roof and a tall chimney through it, a long chassis on four spoked wheels,
 * and an open tipper body hinged at the back, a ram beneath it. The pointer's
 * place along the lorry raises the body on a spring, its front lifting about
 * the rear hinge. At rest it is tipped a little, bright. The slider is the
 * highest tip.
 *
 * The pattern: one continuous angle (terrain's spring); the hit is the rest
 * pose's screen box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, seg, open, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VIEW = [0.61, 0.61, 0.5], HX = 46, HZ = 19, X0 = -16, BH = 13, REST = 0.25;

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
  put(solid(g), oprism(P, f, circ(R, 32), circ(R - 2, 32), -2, 2));
  let d = "";
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); d += seg(P(...f(c * 3, s * 3, 2)), P(...f(c * (R - 2), s * (R - 2), 2))); }
  mk("path", { d, class: "nf lo" }, g);
  mk("path", { d: poly(circ(3, 16).map((q) => P(...f(q.u, q.v, 2.2)))), class: "nf" }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.3);
  const top = (a) => { const t = rad(a); return [HX - (HX - X0) * Math.cos(t) + BH * Math.sin(t), HZ + (HX - X0) * Math.sin(t) + BH * Math.cos(t)]; };
  const [tx, tz] = top(60);
  const pts = [[-48, -18, 0], [HX, 18, 0], [-48, 18, 68], [HX, -18, HZ + BH], [tx, -17, tz], [tx, 17, tz], [-48, -18, 68]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const sp = pts.slice(0, 4).map((q) => P(...q)), xs = sp.map((q) => q[0]), ys = sp.map((q) => q[1]);
  const BX = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const g = mk("g", {}, svg);
  wheel(g, P, -32, -16, 11);
  wheel(g, P, 30, -16, 12);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-46, -12, HX, 12, 2, 1, 12, 17);
  box(-46, -15, -20, 15, 3, 1.5, 17, 44);
  mk("path", { d: poly(rrect(-40, 28, -26, 40, 2, 3).map((q) => P(q.u, 15, q.v))) + poly(rrect(-10, 26, 10, 40, 2, 3).map((q) => P(-20, q.u, q.v))), class: "nf lo" }, g);
  box(-49, -17, -17, 17, 3, 1.5, 44, 47);
  put(solid(g), prism(P, front, circ(3.4, 18).map((q) => ({ ...q, u: q.u - 38 })), circ(2.4, 18).map((q) => ({ ...q, u: q.u - 38 })), 47, 64));
  put(solid(g), prism(P, front, circ(5, 20).map((q) => ({ ...q, u: q.u - 38 })), circ(3.8, 20).map((q) => ({ ...q, u: q.u - 38 })), 64, 68));
  const ram = mk("path", { class: "nf" }, g);
  const body = solid(g), floor = mk("path", { class: "nf lo" }, g);
  body.sil.classList.add("hi");
  wheel(g, P, -32, 16, 11);
  wheel(g, P, 30, 16, 12);

  const ang = spring(max * REST);
  let last = NaN;
  function draw() {
    const a = ang.x;
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const ct = Math.cos(rad(a)), st = Math.sin(rad(a));
    const f = (u, v, w) => [HX + (u - HX) * ct + (w - HZ) * st, v, HZ - (u - HX) * st + (w - HZ) * ct];
    put(body, oprism(P, f, rrect(X0, -17, HX, 17, 2.5, 4), rrect(X0 + 2.2, -14.8, HX - 2.2, 14.8, 1.2, 4), HZ, HZ + BH));
    floor.setAttribute("d", open([[HX - 2.2, -14.8], [X0 + 2.2, -14.8], [X0 + 2.2, 14.8]].map(([u, v]) => P(...f(u, v, HZ + 1.5)))));
    ram.setAttribute("d", seg(P(4, 0, 17), P(...f(6, 0, HZ))));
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
  name: "steamwagon",
  means: "A steam wagon: the pointer raises the tipper body about its rear hinge, the ram pushing its front up behind the cab.",
  rules: [1, 3, 5, 6],
  range: [25, 45, 60],
  tour: [[127, 109], [249, 248], [234, 187], null],
  mount,
});
