/**
 * Meat cuber: a rounded housing with two bladed rollers lying in its top, a
 * feed shelf on its far side carrying a steak, and a crank on its side. The
 * pointer is the crank: the nearer it comes, the faster it turns, the
 * further the arm swings round and the further the steak is drawn in under
 * the rollers. At rest the crank arm stands raised, bright. The slider is
 * how quickly it answers.
 *
 * The pattern: a continuous value on a spring (terrain); the hit is on a
 * fixed plane through the housing, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -18, X1 = 18, Y0 = -14, Y1 = 14, ZT = 30, AX = 0, AZ = 15, ARM = 12, REST = 0.35;
// points of a circle in the x–z plane at depth y
const xz = (P, cx, cz, r, y, a0 = 0, a1 = Math.PI * 2, n = 20) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push(P(cx + r * Math.cos(a), y, cz + r * Math.sin(a))); } return o; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[-42, -12, 0], [X1, Y1, 0], [X1, Y0, 0], [-42, Y1, 0], [0, 0, ZT + 8], [AX, Y1 + 10, AZ + ARM + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-42, -10, X0 + 2, 10, 3, 1, ZT - 4, ZT - 2.4);
  const steak = solid(g);
  box(X0, Y0, X1, Y1, 6, 1.8, 0, ZT);
  // the rollers: half-buried cylinders along y, a blade ring every few units
  for (const cx of [-6, 6]) {
    const rg = mk("g", {}, g);
    mk("path", { class: "sil", d: poly(hull(xz(P, cx, ZT, 5.5, Y0 + 3, 0, Math.PI).concat(xz(P, cx, ZT, 5.5, Y1 - 3, 0, Math.PI)))) }, rg);
    const d = [];
    for (let y = Y0 + 5; y <= Y1 - 4; y += 3.5) d.push(open(xz(P, cx, ZT, 5.5, y, 0.15, 2.0, 10)));
    mk("path", { class: "nf lo", d: d.join("") }, rg);
  }
  // the crank: axle boss, arm, handle
  const boss = mk("path", { class: "sil", d: poly(hull(xz(P, AX, AZ, 3.4, Y1).concat(xz(P, AX, AZ, 3.4, Y1 + 2)))) }, g);
  const arm = mk("path", { class: "sil hi" }, g), knob = mk("path", { class: "sil" }, g);

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(h.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const sx = -40 + v * 16;
    const [so, si] = rings(sx, -8, sx + 20, 7, 6, 1.4);
    put(steak, prism(P, front, so, si, ZT - 2.4, ZT + 0.4));
    const a = Math.PI / 2 + 0.5 - v * 5.2, ex = AX + ARM * Math.cos(a), ez = AZ + ARM * Math.sin(a);
    arm.setAttribute("d", poly(hull([2, 4].flatMap((y) => xz(P, AX, AZ, 2.4, Y1 + y).concat(xz(P, ex, ez, 1.8, Y1 + y))))));
    knob.setAttribute("d", poly(hull(xz(P, ex, ez, 1.7, Y1 + 4).concat(xz(P, ex, ez, 1.7, Y1 + 11)))));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);
  void boss;

  function set(s) {
    h.t = s == null ? REST : 0.45 + s * 0.55;
    read.textContent = s == null ? "rest" : `${Math.round(10 + s * 50)} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 20), d = Math.hypot(x, y);
      set(d > 72 ? null : clamp(1 - d / 58, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cuberroller",
  means: "A hand-cranked meat cuber: the nearer the pointer, the faster the crank turns and the further the steak is drawn under its rollers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 150], [231, 127], [260, 180], null],
  mount,
});
