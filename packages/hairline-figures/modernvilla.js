/**
 * Modern villa: a flat-roofed house on a terrace with a pool, a glazed ground
 * floor and a long glazed upper box under a thin roof slab. The upper box
 * slides along the house on one spring, its end coming out over the terrace to
 * the pointer. At rest it stands a little way out, its end window bright. The
 * slider is how far the cantilever may reach.
 *
 * The pattern: a continuous reach (terrain's spring, on one length); the hit is
 * on a fixed plane at the upper floor's level.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 3, F = 19, T = 35, X0 = 4, LEN = 46, Y0 = 4, Y1 = 38, REST = 9, MAX = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3);
  fit(C, [[0, 0, 0], [90, 0, 0], [90, 44, 0], [0, 44, 0], [74, 51, 0], [60, 51, 0], [X0, Y0, T + 7], [X0 + LEN + MAX, Y0, T + 3]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.9, b = 0.9) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const quad = (pts) => poly(fillet(pts.map((p) => P(...p)), [2, 2, 2, 2]));
  const fy = (y, x0, x1, z0, z1) => quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  const fx = (x, y0, y1, z0, z1) => quad([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);
  const vy = (y, xs, z0, z1) => xs.map((x) => seg(P(x, y, z0), P(x, y, z1))).join("");
  const vx = (x, ys, z0, z1) => ys.map((y) => seg(P(x, y, z0), P(x, y, z1))).join("");

  // the terrace, its pool (a rim and the water's edge below it), and the steps up
  box(g, 0, 0, 90, 44, 0, Z, 2.5, 1.2);
  const flat = (x0, y0, x1, y1, z) => quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
  mk("path", { class: "nf", d: flat(60, 8, 84, 34, Z) }, g);
  mk("path", { class: "nf lo", d: flat(62, 10, 82, 32, Z) + seg(P(67, 16, Z), P(67, 25, Z)) + seg(P(72, 18, Z), P(72, 29, Z)) + seg(P(77, 14, Z), P(77, 22, Z)) }, g);
  box(g, 60, 44, 74, 47.5, 0, 2, 0.6, 0.6);
  box(g, 60, 47.5, 74, 51, 0, 1, 0.6, 0.6);

  // the ground floor: a front door, a wall of glass, and a window on the pool
  box(g, 7, 7, 43, 35, Z, F);
  mk("path", { class: "nf lo", d: fy(35, 19, 40, Z, F - 2.5) + vy(35, [26, 33], Z, F - 2.5) + fx(43, 12, 31, Z, F - 2.5) + vx(43, [21.5], Z, F - 2.5) }, g);
  mk("path", { class: "nf", d: fy(35, 9.5, 15.5, Z, F - 2.5) }, g);

  // the upper box and its roof slab, one group that slides along x
  const up = mk("g", {}, g);
  const body = box(up, X0, Y0, X0 + LEN, Y1, F, T), E = X0 + LEN;
  mk("path", { class: "nf lo", d: fy(Y1, X0 + 3, E - 3, F + 3, T - 2) + vy(Y1, [1, 2, 3, 4, 5].map((k) => X0 + 3 + (k * (LEN - 6)) / 6), F + 3, T - 2) + vx(E, [15.3, 26.6], F + 3, T - 2) }, up);
  const end = mk("path", { class: "nf", d: fx(E, Y0 + 3, Y1 - 3, F + 3, T - 2) }, up);
  const roof = box(up, X0 - 2, Y0 - 2, E + 2, Y1 + 2, T, T + 2.4, 1, 1);
  box(up, X0 + 8, 11, X0 + 17, 25, T + 2.4, T + 5, 0.8, 0.8);
  mk("path", { class: "nf lo", d: flat(X0 + 25, 12, X0 + 38, 26, T + 2.4) + seg(P(X0 + 31.5, 12, T + 2.4), P(X0 + 31.5, 26, T + 2.4)) }, up);

  const O = P(0, 0, 0), U = P(1, 0, 0), sp = spring(REST);
  let last = NaN;
  function draw(s) {
    if (Math.abs(s - last) < 0.005) return;
    last = s;
    up.setAttribute("transform", `translate(${((U[0] - O[0]) * s).toFixed(2)} ${((U[1] - O[1]) * s).toFixed(2)})`);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    sp.t = over === null ? REST : clamp(over - E, 0, reach);
    body.sil.classList.toggle("hi", over !== null);
    roof.sil.classList.toggle("hi", over !== null);
    end.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : (sp.t / 5).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], F); over = x < -14 || x > 106 || y < -24 || y > 66 ? null : x; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  aim();
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "modernvilla",
  means: "A flat-roofed villa: its long glazed upper box slides out over the terrace and pool, its end following the pointer.",
  rules: [1, 3, 5, 8],
  range: [18, 28, 32],
  tour: [[290, 190], [110, 130], [230, 170], null],
  mount,
});
