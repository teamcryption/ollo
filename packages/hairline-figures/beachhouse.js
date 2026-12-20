/**
 * Beach house: a hipped house raised on timber posts above a dune, with an
 * open deck at its end, a flight of steps to the sand and tufts of dune
 * grass. The storm shutters hang from the tops of the windows: the pointer
 * picks one and it lifts on its hinge, the ones beside it lifting less and
 * later. At rest they hang unevenly ajar, one bright. The slider is the lift.
 *
 * The pattern: one of many along two faces; the hit takes the window whose
 * resting middle is nearest the pointer.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 70, Y = 40, F = 20, T = 53, HZ = 48, LEN = 23, FAV = 1, REST = [3, 18, 2, 5], FALL = [1, 0.86, 0.7, 0.55], STEP = 55;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.14);
  fit(C, [[-14, -10, 0], [106, -10, 0], [104, 68, -4], [-14, 66, -4], [20, 20, T + 18]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8, par = g) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (pts, cls = "nf", r = 0.8, par = g) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (list, cls = "nf lo", par = g) => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);

  // the dune: an uneven round of sand with a low step in it
  const dune = (s, z) => Array.from({ length: 72 }, (_, i) => {
    const t = i * Math.PI / 36, k = s * (1 + 0.05 * Math.sin(3 * t + 0.6) + 0.035 * Math.sin(5 * t)), c = Math.cos(t), n = Math.sin(t);
    const e = (Math.abs(c) ** 3 + Math.abs(n) ** 3) ** (-1 / 3);
    return P(45 + 59 * k * e * c, 29 + 39 * k * e * n, z);
  });
  const d0 = dune(1, 0);
  mk("path", { class: "sil", d: poly([...dune(1, -4)]) }, g);
  mk("path", { class: "sil", d: poly(d0) }, g);
  const tuft = (x, y, h) => mk("path", { class: "nf", d: [-3.4, -1.6, 0.2, 1.8, 3.4].map((b, i) => {
    const a = P(x + b * 0.25, y - b * 0.25, 0), m = P(x + b * 0.35, y - b * 0.35, h * 0.6), t = P(x + b, y - b, h * (1 - Math.abs(b) * 0.09 + (i % 2) * 0.1));
    return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${t[0].toFixed(1)} ${t[1].toFixed(1)}`;
  }).join("") }, g);
  tuft(98, 2, 13); tuft(101, 9, 9);

  // the posts with their braces, then the platform they carry
  for (const y of [2, 20, 38]) for (const x of [0, 30, 60, 89]) box(x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, F - 3, 0.8, 0.5);
  lines([[[2, 38, 2], [28, 38, F - 4]], [[28, 38, 2], [2, 38, F - 4]], [[32, 38, 2], [58, 38, F - 4]], [[58, 38, 2], [32, 38, F - 4]]], "nf");
  box(-4, -3, 94, Y + 3, F - 3, F, 0.8, 0.9);
  lines([75, 79, 83, 87].map((x) => [[x, -2, F], [x, Y + 2, F]]));

  // the walls, their boards and the windows the shutters cover
  box(0, 0, X, Y, F, T, 0.8, 0.8);
  lines([6, 12, 18, 24].flatMap((z) => [[[0.5, Y, F + z], [X - 0.5, Y, F + z]], [[X, Y - 0.5, F + z], [X, 0.5, F + z]]]));
  const wins = [[5, 21], [27, 43], [49, 65], [4, 20]].map(([a, b], k) => ({ k, at: k < 3 ? (u, o, z) => P(u, Y + o, z) : (u, o, z) => P(X + o, u, z), a, b, t: tween(REST[k]), last: NaN }));
  for (const w of wins) {
    const { at, a, b } = w, z0 = HZ - LEN + 0.6, m = (a + b) / 2, q = (u, z) => at(u, 0, z);
    mk("path", { class: "", d: poly(fillet([q(a, z0), q(b, z0), q(b, HZ), q(a, HZ)], [1, 1, 1, 1])) }, g);
    mk("path", { class: "nf lo", d: poly([q(a + 1.6, z0 + 1.6), q(b - 1.6, z0 + 1.6), q(b - 1.6, HZ - 1), q(a + 1.6, HZ - 1)]) + seg(q(m, z0 + 1.6), q(m, HZ - 1)) + seg(q(a + 1.6, z0 + 12), q(b - 1.6, z0 + 12)) }, g);
    w.mid = at(m, 2, HZ - LEN / 2);
  }
  face([[X, 25, F], [X, 36, F], [X, 36, HZ], [X, 25, HZ]], "");
  face([[X, 26.6, F + 2], [X, 34.4, F + 2], [X, 34.4, HZ - 1.6], [X, 26.6, HZ - 1.6]], "nf lo");
  for (const w of wins) {
    w.g = mk("g", {}, g);
    w.stay = mk("path", { class: "nf" }, w.g);
    w.sil = mk("path", { class: "sil" }, w.g);
    w.cr = mk("path", { class: "nf lo" }, w.g);
  }
  function draw(w, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), { at, a, b } = w;
    const q = (u, l) => at(u, 1 + l * s, HZ - l * c), u0 = a - 1, u1 = b + 1;
    w.sil.setAttribute("d", poly(fillet([q(u0, 0), q(u1, 0), q(u1, LEN), q(u0, LEN)], [1, 1, 1.6, 1.6])));
    let d = "";
    for (let l = 2.4; l < LEN - 1; l += 3.2) d += seg(q(u0 + 1.8, l), q(u1 - 1.8, l));
    w.cr.setAttribute("d", d);
    w.stay.setAttribute("d", [u0 + 1, u1 - 1].map((u) => seg(at(u, 0, HZ - LEN + 2), q(u, LEN - 2))).join(""));
  }

  // the deck's rail and the steps down to the sand
  const post = (x, y) => [[x, y, F], [x, y, F + 11]];
  lines([post(93, -2), post(93, 8), post(93, 19), post(93, 30), post(93, 42), [[93, -2, F + 11], [93, 42, F + 11]], [[93, -2, F + 6], [93, 42, F + 6]], [[72, 42, F], [72, 42, F + 11]]], "nf");
  for (let i = 0; i < 6; i++) box(75, Y + 3, 90, Y + 24 - i * 3.6, i * 3.1, (i + 1) * 3.1, 0.5, 0.6);

  // the roof: four slopes from wide eaves to a short ridge
  const e = rrect(-6, -6, X + 6, Y + 6, 1.4), r = rrect(20, 19.4, X - 20, 20.6, 0.5), ze = T - 1, zr = T + 17;
  mk("path", { class: "sil", d: poly(hull([...ringAt(P, e, ze), ...ringAt(P, e, ze + 2), ...ringAt(P, r, zr)])) }, g);
  mk("path", { class: "nf lo", d: open([P(-5.5, Y + 6, ze + 2), P(X + 6, Y + 6, ze + 2), P(X + 6, -5.5, ze + 2)]) }, g);
  lines([[[X + 6, Y + 6, ze + 2], [X - 20, 20, zr]], [[-6, Y + 6, ze + 2], [20, 20, zr]], [[X + 6, -6, ze + 2], [X - 20, 20, zr]], [[20, 20, zr], [X - 20, 20, zr]]], "nf");
  lines([0.25, 0.5, 0.75].flatMap((t) => [[[-6 + 26 * t, Y + 6 - 26 * t, ze + 2 + 15 * t + t], [X + 6 - 26 * t, Y + 6 - 26 * t, ze + 2 + 15 * t]], [[X + 6 - 26 * t, Y + 6 - 26 * t, ze + 2 + 15 * t], [X + 6 - 26 * t, -6 + 26 * t, ze + 2 + 15 * t]]]));
  tuft(-5, 46, 12); tuft(2, 54, 15); tuft(10, 58, 10); tuft(40, 58, 12); tuft(48, 61, 9); tuft(99, 50, 11);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const w of wins) {
      const v = tval(w.t, now);
      if (v !== w.last) { w.last = v; draw(w, v); }
      if (!tdone(w.t, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  function hit([x, y]) {
    if (x < 30 || x > 375 || y < 40 || y > 300) return -1;
    let best = -1, dist = 1e9;
    for (const w of wins) { const d = Math.hypot(x - w.mid[0], y - w.mid[1]); if (d < dist) { dist = d; best = w.k; } }
    return dist < 110 ? best : -1;
  }
  let act = -2;
  function set(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const w of wins) {
      tset(w.t, a < 0 ? REST[w.k] : Math.max(6, lift * FALL[Math.abs(w.k - a)]), now, from < 0 ? 0 : Math.abs(w.k - from) * STEP);
      w.sil.classList.toggle("hi", w.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(lift) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; set(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "beachhouse",
  means: "A beach house on posts above the dune: the storm shutter under the pointer lifts on its hinge, the ones beside it lifting less.",
  rules: [1, 2, 3, 5],
  range: [55, 84, 96],
  tour: [[117, 117], [162, 139], [261, 143], null],
  mount,
});
