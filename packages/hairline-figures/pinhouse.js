/**
 * Property pin: a map folded in four panels, with roads, plots and a river,
 * and a tall location pin standing on it, a house cut clean through its
 * round head. The pointer takes the pin across the map: it glides to the
 * place under the pointer and rises, higher the farther it has come, over a
 * ring and a dashed drop that mark the spot. At rest the pin stands with its
 * tip in the map, bright. The slider is how high it may rise.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, X1 = 4 * W, Y1 = 84, FOLD = 8, HOME = [68, 46], R = 21, HZ = 44, T = 9;
const mz = (x) => { const k = clamp(x / W, 0, 4), i = Math.min(3, Math.floor(k)), f = k - i; return FOLD * (i % 2 ? 1 - f : f); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [X1, 0, 0], [0, Y1, 0], [X1, Y1, -2], [40, 30, HZ + R + 30], [90, 60, HZ + R + 36]], 200, 164);
  const P = proj(C), g = mk("g", {}, svg);
  const on = (x, y) => P(x, y, mz(x));

  // the map: four panels, folded up and down, each a thin sheet
  for (let k = 0; k < 4; k++) {
    const x0 = k * W, x1 = x0 + W, z0 = mz(x0), z1 = mz(x1);
    const pts = [];
    for (const dz of [0, -2]) for (const [x, y, z] of [[x0, 0, z0], [x1, 0, z1], [x1, Y1, z1], [x0, Y1, z0]]) {
      pts.push(P(x, y, z + dz));
    }
    mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  }
  // what is printed on it: two roads, a river and a few plots
  const line = (f, a, b) => { const p = []; for (let i = 0; i <= 40; i++) { const x = lerp(a, b, i / 40); p.push(on(x, f(x))); } return open(p); };
  const river = (x) => 18 + 7 * Math.sin(x / 17);
  const plot = (x0, y0, x1, y1) => poly([on(x0, y0), on(x1, y0), on(x1, y1), on(x0, y1)]);
  mk("path", {
    class: "nf lo",
    d: line(river, 1, X1 - 1) + line((x) => river(x) + 6, 1, X1 - 1) + line((x) => 58 - x * 0.06, 1, X1 - 1) + line((x) => 64 - x * 0.06, 1, X1 - 1)
      + seg(on(42, 31), on(42, 55)) + seg(on(47, 31), on(47, 55))
      + plot(6, 36, 24, 50) + plot(6, 68, 24, 79) + plot(36, 68, 54, 78) + plot(66, 66, 84, 77) + plot(96, 34, 114, 46) + plot(96, 64, 114, 77),
  }, g);

  const ring = mk("path", { class: "nf" }, g), drop = mk("path", { class: "nf dash" }, g);
  const pin = solid(g), hole = mk("path", { class: "nf" }, pin.g), deep = mk("path", { class: "nf lo" }, pin.g);

  // the pin in its own plane: a round head running down to a small round tip
  const drop2 = (r, tip) => {
    const a = Math.asin((r - tip) / (HZ - tip)), p = [];
    for (let i = 0; i <= 44; i++) { const t = -a + (i / 44) * (Math.PI + 2 * a); p.push([r * Math.cos(t), HZ + r * Math.sin(t)]); }
    for (let i = 0; i <= 6; i++) { const t = Math.PI + a + (i / 6) * (Math.PI - 2 * a); p.push([tip * Math.cos(t), tip + R - r + tip * Math.sin(t)]); }
    return p;
  };
  const OUT = drop2(R, 1.6), IN = drop2(R - 1.8, 1);
  const HW = 10, B0 = HZ - 11, EV = HZ + 2, AP = HZ + 14, EX = 13.5;
  const HOUSE = [[-HW, B0], [-2.6, B0], [-2.6, B0 + 7], [2.6, B0 + 7], [2.6, B0], [HW, B0], [HW, EV], [EX, EV], [0, AP], [-EX, EV], [-HW, EV]];

  let last = "";
  function draw(x, y, up) {
    const key = [x, y, up].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const z = mz(x) + up, at = (yy) => ([u, v]) => P(x + u, yy, z + v), near = at(y + T / 2), far = at(y - T / 2);
    put(pin, { sil: poly(hull(OUT.map(near).concat(OUT.map(far)))), crease: poly(IN.map(near)) });
    hole.setAttribute("d", poly(HOUSE.map(near)));
    // the cut's own thickness: its left wall and sill, seen through the opening
    const d = 3, lift = d * 0.816, bk = ([u, v]) => near([u + d, v + lift]);
    deep.setAttribute("d", open([near([-HW, B0]), bk([-HW, B0]), near([-2.6, B0 + lift])]) + seg(bk([-HW, B0]), near([-HW + d, EV + 4]))
      + open([near([2.6, B0]), bk([2.6, B0]), near([HW, B0 + lift])]) + open([bk([2.6, B0]), near([2.6 + d, B0 + 7]), near([2.6 + d, B0 + 11])]));
    const c = [], r = 6 + up * 0.22;
    for (const q of [r, r * 0.5]) { const a = []; for (let i = 0; i < 36; i++) { const t = (i / 36) * Math.PI * 2; a.push(on(x + q * Math.cos(t), y + q * Math.sin(t))); } c.push(poly(a)); }
    ring.setAttribute("d", c.join(""));
    drop.setAttribute("d", seg(P(x, y, mz(x)), P(x, y, z)));
  }

  const sx = spring(HOME[0]), sy = spring(HOME[1]), su = spring(0);
  const B = register(stage, (dt) => {
    const a = stepS(sx, dt), b = stepS(sy, dt), c = stepS(su, dt);
    draw(sx.x, sy.x, Math.max(0, su.x));
    return a || b || c;
  });
  bag.add(B.unregister);

  function aim(p) {
    let q = null;
    if (p) { q = unproj(C, p[0], p[1], FOLD / 2); if (q[0] < -14 || q[1] < -30 || q[0] > X1 + 14 || q[1] > Y1 + 14) q = null; }
    if (q) {
      sx.t = clamp(q[0], 24, 98); sy.t = clamp(q[1], 22, 66);
      su.t = max * (0.55 + 0.45 * clamp(Math.hypot(sx.t - HOME[0], sy.t - HOME[1]) / 40, 0, 1));
    } else { sx.t = HOME[0]; sy.t = HOME[1]; su.t = 0; }
    read.textContent = q ? Math.round(su.t) + " cm" : "rest";
    B.wake();
  }
  pin.sil.classList.add("hi");
  draw(HOME[0], HOME[1], 0);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "pinhouse",
  means: "A location pin with a house cut through its head, on a folded map: it glides to the pointer and rises over the spot.",
  rules: [1, 3, 5, 6],
  range: [14, 24, 32],
  tour: [[131, 205], [181, 177], [277, 225], null],
  mount,
});
