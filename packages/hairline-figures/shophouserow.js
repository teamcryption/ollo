/**
 * Shophouses: four narrow shops sharing party walls, with a covered arcade at
 * the pavement, tall louvred shutters on the floor above and a steep tiled
 * roof each. The pointer picks a house: it steps out of the
 * row as its shutters swing wide, and the rest follow less the farther they
 * stand, staggered from it. At rest one house stands a little proud with its
 * shutters half open, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the nearest resting
 * front by screen x, which never moves.
 */
const {
  Cam, facing, fillet, fit, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, W = 28, L = N * W, D = 42, ARC = 12, Z1 = 27, RY = 17, M = 0.86, FAV = 1;
const EAVE = [60, 54, 63, 56], REST = [0, 62, 8, 0], ANG = [128, 64, 30, 12], OUT = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.96);
  fit(C, [[-3, D + 23, -3], [L + 4, -3, -3], [L + 4, D + 23, -3], [0, RY, 86], [L, RY, 78]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => {
    const s = solid(to), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const face = (to, pts, cls = "", r = 0.8) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r * 2), 3)) }, to);
  const onY = (to, y, x0, z0, x1, z1, cls) => face(to, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);
  // the arcade's opening, as the notch in a wall: up one pier, over, down the other
  const notch = (a, b, round) => {
    const m = (a + b) / 2, r = (b - a) / 2, top = round ? 11 : 19;
    return [[a, 0], ...Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (1 - i / 12); return [m + r * Math.cos(t), top + (round ? r * 0.9 : 3) * Math.sin(t)]; }), [b, 0]];
  };

  box(g, -3, -3, L + 4, D + 23, -3, 0, 3, 1.4);
  const houses = [];
  for (let k = 0; k < N; k++) {
    const x0 = k * W, x1 = x0 + W, h = mk("g", {}, g), E = EAVE[k], R = E + (D + 3 - RY) * M, round = k % 2 === 0, yb = D - ARC;
    // the shopfront at the back of the arcade: a door and a display window
    onY(h, yb, x0, 0, x1, Z1);
    onY(h, yb, x0 + 4, 0, x0 + 11, 17);
    onY(h, yb, x0 + 13, 5, x0 + 25, 17);
    line(h, [[x0 + 19, yb, 5], [x0 + 19, yb, 17]]);
    // goods set out under the arch
    if (k % 2) box(h, x0 + 15, yb + 3, x0 + 23, yb + 8, 0, 5, 0.8);
    else box(h, x0 + 8, yb + 4, x0 + 13, yb + 9, 0, 4, 2);
    // the party wall, showing over a lower neighbour and at the open end
    const gable = [[x1, 0, E - 6], [x1, RY, R + 1.6], [x1, D, E + 4]];
    const side = [[x1, 0, 0], ...notch(yb + 1, D - 3, false).map(([y, z]) => [x1, y, z]), [x1, D, 0]].reverse();
    mk("path", { class: "sil", d: poly([...side, ...gable].map((p) => P(...p))) }, h);
    line(h, [[x1, D - 1, Z1], [x1, 1, Z1]]);
    if (k === N - 1) {
      for (const y of [8, 20]) face(h, [[x1, y, 36], [x1, y + 7, 36], [x1, y + 7, 50], [x1, y, 50]]);
    }
    // the front, one wall with the arch cut out of it, and the pier's thickness
    face(h, [[x0 + 3, D - 3, 0], [x0 + 3, D, 0], [x0 + 3, D, round ? 11 : 19], [x0 + 3, D - 3, round ? 11 : 19]], "", 0.2);
    mk("path", { class: "sil", d: poly([[x0, 0], ...notch(x0 + 3, x1 - 3, round), [x1, 0], [x1, E], [x0, E]].map(([x, z]) => P(x, D, z))) }, h);
    box(h, x0, D, x1, D + 1.8, Z1 - 1.4, Z1 + 0.8, 0.5, 0.4);
    // the tiled roof: a front slope with its eave, tile courses and a ridge
    const at = (x, t) => [x, RY + (D + 4 - RY) * t, R - (D + 4 - RY) * M * t];
    face(h, [at(x0 + 0.6, 0), at(x1 - 0.6, 0), at(x1 - 0.6, 1), at(x0 + 0.6, 1)], "sil", 0.6);
    for (let x = x0 + 4; x < x1 - 2; x += 4) line(h, [at(x, 0.06), at(x, 0.94)]);
    box(h, x0 + 0.6, D + 2, x1 - 0.6, D + 4.6, E - 2.6, E - 0.8, 0.5, 0.4);
    box(h, x0, RY - 1.4, x1, RY + 1.4, R - 1, R + 1.8, 0.6, 0.5);
    // two tall windows, each with a pair of louvred leaves
    const w = 4.2, z0 = Z1 + 5, z1 = E - 7;
    houses.push({ k, h, sx: P(x0 + W / 2, D, 40)[0], t: tween(REST[k]), last: NaN, leaves: [] });
    for (const m of [x0 + 7.4, x1 - 7.4]) {
      onY(h, D, m - w, z0, m + w, z1);
      line(h, [[m, D, z0 + 1], [m, D, z1 - 1]]);
      line(h, [[m - w + 1, D, z1 - 6], [m + w - 1, D, z1 - 6]]);
      box(h, m - w - 1, D, m + w + 1, D + 1.6, z0 - 1.8, z0, 0.4, 0.3);
      for (const s of [1, -1]) houses[k].leaves.push({ hx: m - s * w, s, w, z0, z1, el: mk("path", { class: "sil" }, h), slats: mk("path", { class: "nf lo" }, h) });
    }
  }

  function draw(h, a) {
    if (a === h.last) return;
    h.last = a;
    const c = Math.cos(rad(a)), n = Math.sin(rad(a)), o = P(0, 0, 0), e = P(0, OUT * (a / ANG[0]) ** 1.5, 0);
    h.h.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`);
    for (const f of h.leaves) {
      const q = (u, z) => P(f.hx + f.s * u * f.w * c, D + 0.2 + u * f.w * n, z);
      f.el.setAttribute("d", poly(fillet([q(0, f.z0), q(1, f.z0), q(1, f.z1), q(0, f.z1)], [0.8, 0.8, 0.8, 0.8], 2)));
      f.slats.setAttribute("d", [1, 2, 3, 4, 5].map((i) => f.z0 + (f.z1 - f.z0) * i / 6).map((z) => seg(q(0.2, z), q(0.8, z))).join(""));
    }
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const h of houses) { draw(h, tval(h.t, now)); if (!tdone(h.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    for (const h of houses) {
      tset(h.t, a < 0 ? REST[h.k] : ANG[Math.abs(h.k - a)], now, from < 0 ? 0 : Math.abs(h.k - from) * stag);
      for (const f of h.leaves) f.el.classList.toggle("hi", h.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : ANG[0] + "°";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => pick(houses.reduce((b, h) => (Math.abs(h.sx - p[0]) < Math.abs(houses[b].sx - p[0]) ? h.k : b), 0)),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "shophouserow",
  means: "A row of shophouses over an arcade: the house under the pointer steps out of the row as its louvred shutters swing wide.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[120, 130], [200, 170], [290, 220], null],
  mount,
});
