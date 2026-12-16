/**
 * Recloser: a pole-top recloser tank with three bushings on its lid and the
 * trip handle hung on its side, ending in a hook-stick eye. The pointer is the
 * lineman's hook: the handle swings round toward it, down to lock out, back up
 * to reset, and lights. At rest the handle sits just below level and the
 * counter window is bright. The slider is how quickly it follows (the spring).
 *
 * The pattern: a continuous aim on one angle, picked from the screen direction
 * between the pointer and the pivot, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 20, RY = 12, H = 34, PV = [RX + 0.4, -4, 25], LEN = 19, REST = 18;
const obox = (P, o, u, v, w, L, W, T) => {
  const p = [];
  for (const a of [0, L]) for (const b of [-W / 2, W / 2]) for (const c of [0, T]) {
    p.push(P(o[0] + u[0] * a + v[0] * b + w[0] * c, o[1] + u[1] * a + v[1] * b + w[1] * c, o[2] + u[2] * a + v[2] * b + w[2] * c));
  }
  const h = hull(p);
  return poly(fillet(h, h.map(() => 1), 3));
};
const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const yz = (P, x, y, z, r) => Array.from({ length: 16 }, (_, i) => P(x, y + r * Math.cos(i * Math.PI / 8), z + r * Math.sin(i * Math.PI / 8)));
const dir = (th) => [0, Math.cos(rad(th)), -Math.sin(rad(th))];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.5);
  const end = (th) => { const d = dir(th); return [PV[0] + 2, PV[1] + d[1] * (LEN + 3), PV[2] + d[2] * (LEN + 3)]; };
  fit(C, [[-RX, -RY, 0], [RX, RY, 0], [RX, -RY, 0], [-RX, RY, 0], [-RX, -RY, H + 16], [RX, -RY, H + 16], end(0), end(45), end(90)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ring, inner] = rings(-RX, -RY, RX, RY, 5, 1.4);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  const [lr, li] = rings(-RX - 1.5, -RY - 1.5, RX + 1.5, RY + 1.5, 6, 1.2);
  put(solid(g), prism(P, front, lr, li, H - 3, H));
  for (const x of [-11, 0, 11]) {
    put(solid(g), prism(P, front, disc(x, -3, 3.4), disc(x, -3, 2.5), H, H + 4));
    put(solid(g), prism(P, front, disc(x, -3, 1.9), null, H + 4, H + 13));
    put(solid(g), prism(P, front, disc(x, -3, 2.8), disc(x, -3, 2), H + 13, H + 15.5));
  }
  // the counter window on the near face: three dots, the rest mark
  const win = [-10, -7, -4].map((x) => {
    const c = P(x, RY + 0.3, 20);
    return poly(Array.from({ length: 10 }, (_, i) => [c[0] + 1.3 * Math.cos(i * 0.628), c[1] + 1.3 * Math.sin(i * 0.628)]));
  }).join("");
  const dots = mk("path", { class: "dot", d: win }, g);
  const lever = mk("path", { class: "sil" }, g);
  const eye = mk("path", { class: "sil" }, g), hole = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf", d: poly(yz(P, PV[0] + 2, PV[1], PV[2], 2)) }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const u = dir(sp.x), v = [0, -u[2], u[1]];
    lever.setAttribute("d", obox(P, PV, u, v, [1, 0, 0], LEN, 4.4, 2.2));
    const e = [PV[0] + 2, PV[1] + u[1] * (LEN + 1.5), PV[2] + u[2] * (LEN + 1.5)];
    eye.setAttribute("d", poly(yz(P, e[0], e[1], e[2], 3.6)));
    hole.setAttribute("d", poly(yz(P, e[0], e[1], e[2], 1.6)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const pv = P(...PV);
  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    lever.classList.toggle("hi", on);
    eye.classList.toggle("hi", on);
    dots.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? "ops " + (1 + Math.round(over / 30)) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      if (Math.hypot(p[0] - 200, p[1] - 166) > 150) { over = null; retarget(); return; }
      const dx = p[0] - pv[0], dy = p[1] - pv[1], n = Math.hypot(dx, dy);
      if (n < 6) return;
      let best = REST, bd = -2;
      for (let th = 0; th <= 90; th += 1) {
        const d = dir(th), q = P(PV[0], PV[1] + d[1] * 10, PV[2] + d[2] * 10), sx = q[0] - pv[0], sy = q[1] - pv[1];
        const c = (sx * dx + sy * dy) / (Math.hypot(sx, sy) * n);
        if (c > bd) { bd = c; best = th; }
      }
      over = clamp(best, 0, 90);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "recloser",
  means: "A recloser tank with its trip handle: the handle swings down toward the pointer to lock out, and back up to reset.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 215], [232, 212], [264, 255], null],
  mount,
});
