/**
 * Shepherd's hut: a cabin on four cast-iron wheels with a curved roof, a
 * stovepipe, a side window and steps up to a stable door in its front end.
 * The pointer walks toward the door: the nearer it comes, the wider the top
 * half of the door swings out on its hinge, on a spring. At rest it stands
 * ajar, bright. The slider is how quickly the door follows.
 *
 * The pattern: one continuous angle; the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 40, Y = 18, Z0 = 16, Z1 = 44, RH = 11, WR = 9.5, DY = 9, DZ = 29, DH = 14, DW = 18, REST = 40, OPEN = 115;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sarea = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-X - 3, -Y - 4, 0], [X + 14, Y + 4, 0], [X + 14, -Y, 0], [-X - 3, Y + 4, 0], [-24, -8, 64], [X + 14, DY, DZ + DH]], 200, 166);
  const P = proj(C), front = facing(C);
  const ref = Math.sign(sarea(rrect(0, 0, 10, 10, 2).map((q) => P(q.u, q.v, 0))));
  const g = mk("g", {}, svg);

  function wheel(cx, y0) {
    const ring = (r, y) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(cx + r * Math.cos(t), y, WR + r * Math.sin(t)); });
    const s = solid(g);
    put(s, { sil: poly(hull(ring(WR, y0).concat(ring(WR, y0 + 3)))), crease: poly(ring(WR - 2, y0 + 3)) });
    const sp = mk("path", { class: "nf lo" }, g), c = P(cx, y0 + 3, WR);
    sp.setAttribute("d", [0, 45, 90, 135].map((a) => { const t = a * Math.PI / 180, dx = (WR - 2) * Math.cos(t), dz = (WR - 2) * Math.sin(t); return seg(P(cx - dx, y0 + 3, WR - dz), P(cx + dx, y0 + 3, WR + dz)); }).join("") + poly(ring(1.8, y0 + 3)));
    return c;
  }
  wheel(-26, -Y - 4); wheel(26, -Y - 4);
  // the body, its window, the curved roof and the stovepipe
  const [br, bi] = rings(-X, -Y, X, Y, 2, 1);
  put(solid(g), prism(P, front, br, bi, Z0, Z1));
  mk("path", { class: "nf lo", d: poly(rrect(-22, Z0 + 12, -4, Z0 + 23, 2).map((q) => P(q.u, Y, q.v))) + seg(P(-13, Y, Z0 + 12), P(-13, Y, Z0 + 23)) }, g);
  const arch = (x, ins) => Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return P(x, (Y + 3 - ins) * Math.cos(t), Z1 + (RH - ins) * Math.sin(t)); });
  put(solid(g), { sil: poly(hull(arch(-X - 3, 0).concat(arch(X + 3, 0), [P(-X - 3, Y + 3, Z1 - 1.5), P(X + 3, Y + 3, Z1 - 1.5), P(-X - 3, -Y - 3, Z1 - 1.5), P(X + 3, -Y - 3, Z1 - 1.5)]))), crease: open(arch(X + 3, 1.5)) });
  const cp = rrect(-2.6, -2.6, 2.6, 2.6, 2.6, 6).map((q) => ({ ...q, u: q.u - 24, v: q.v - 8 }));
  put(solid(g), prism(P, front, cp, rrect(-1.6, -1.6, 1.6, 1.6, 1.6, 6).map((q) => ({ ...q, u: q.u - 24, v: q.v - 8 })), Z1 + 7, Z1 + 20));
  // steps up to the door, and the door's frame on the end face
  for (const [x1, z1] of [[X + 11, 5], [X + 6, 10.5]]) { const [r, i] = rings(X - 1, -6, x1, 6, 1.2, 0.8); put(solid(g), prism(P, front, r, i, 0, z1)); }
  mk("path", { class: "nf lo", d: poly(rrect(-DY, Z0 + 1, DY, DZ, 1).map((q) => P(X, q.u, q.v))) + poly(rrect(-DY, DZ + 0.6, DY, DZ + DH, 1).map((q) => P(X, q.u, q.v))) }, g);
  wheel(-26, Y + 1); wheel(26, Y + 1);

  // the top half of the stable door, hinged on a vertical axis at y = +DY
  const door = solid(g), knob = mk("path", { class: "nf" }, g);
  door.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const t = a * Math.PI / 180, U = [Math.sin(t), -Math.cos(t), 0], W = cross(U, [0, 0, 1]);
    const at = (u, v, w) => P(X + U[0] * u + W[0] * w, DY + U[1] * u + W[1] * w, DZ + 0.6 + v);
    const ring = rrect(0.4, 0, DW - 0.4, DH - 0.6, 1.2), A = ring.map((q) => at(q.u, q.v, 0)), Bk = ring.map((q) => at(q.u, q.v, -1.6));
    const vis = Math.sign(sarea(A)) === ref ? 0 : -1.6, kw = vis === 0 ? 1.2 : -2.8;
    put(door, { sil: poly(hull(A.concat(Bk))), crease: poly(rrect(2, 1.6, DW - 2, DH - 2.2, 0.8).map((q) => at(q.u, q.v, vis))) });
    knob.setAttribute("d", poly(hull([0, 1.2, 2.4, 3.6].flatMap((k) => [at(DW - 3 + Math.cos(k * 1.6), 5 + Math.sin(k * 1.6), vis), at(DW - 3 + Math.cos(k * 1.6), 5 + Math.sin(k * 1.6), kw)]))));
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -X - 25 && x < X + 45 && Math.abs(y) < Y + 30;
      if (over) sp.t = lerp(0, OPEN, clamp((x + X) / (2 * X + 20), 0, 1));
    }
    if (!over) sp.t = REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "shepherdshut",
  means: "A shepherd's hut on iron wheels with a curved roof: the top half of its stable door swings open as the pointer nears it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 150], [254, 172], [266, 222], null],
  mount,
});
