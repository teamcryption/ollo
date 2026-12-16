/**
 * Night market: five stalls in a row under strings of lanterns, their striped
 * awnings hung as shutters over the counters, tables set out before them. The
 * pointer swings the nearest awning up over its counter, the neighbours less,
 * and the food behind comes into sight. At rest one stall, bright, is open
 * and the others wait half shut. The slider is how far an awning may open.
 *
 * The pattern: a falloff along a row (terrain), one hinge per stall.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rad, rings, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, PITCH = 37, WIDE = 33, L = N * PITCH - 4, HY = 38, HZ = 44, LONG = 27, LY = 72;
const REST = [0.12, 0.3, 0.16, 0.9, 0.34], FAV = 3;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-9, 98, -4], [L + 9, 2, -4], [L + 9, 98, -4], [0, 6, 48], [-4, LY, 104], [L / 2, LY, 104]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); };
  const ball = (p, x, y, z, r, k = 1) => { const c = P(x, y, z); line(p, poly(circ(r * C.S, 20).map((q) => [c[0] + q.u, c[1] + q.v * k])), ""); };

  box(g, -9, 2, L + 9, 98, -4, 0, 4, 1.5);

  // what each counter sells
  const goods = [
    (p, x) => { for (const [u, n] of [[8, 3], [23, 2]]) for (let k = 0; k < n; k++) cyl(p, x + u, 29, 5.6, 20 + k * 4.6, 24.6 + k * 4.6); },
    (p, x) => { for (let r = 0; r < 2; r++) for (let u = 0; u < 4; u++) ball(p, x + 6 + u * 7, 26 + r * 6, 23, 3.3); },
    (p, x) => { cyl(p, x + 11, 29, 7, 20, 30); line(p, seg(P(x + 12, 28, 30), P(x + 20, 24, 38)), "nf sil"); cyl(p, x + 25, 30, 3.6, 20, 24); },
    (p, x) => { for (const u of [5, 12.6, 20.2, 27.8]) { cyl(p, x + u, 29, 2.7, 20, 28); cyl(p, x + u, 29, 1.2, 28, 32, 0.4); } },
    (p, x) => { for (const u of [8, 24]) { box(p, x + u - 6, 25, x + u + 6, 34, 20, 23.6, 1); for (const v of [-3, 3]) ball(p, x + u + v, 29, 25.6, 2.6); } },
  ];
  const stalls = REST.map((q, k) => {
    const x = k * PITCH, p = mk("g", {}, g), x1 = x + WIDE;
    box(p, x, 8, x1, 11, 0, HZ, 0.8, 0.5);
    line(p, seg(P(x + 3, 11, 33), P(x1 - 3, 11, 33)));
    box(p, x, 11, x + 2.4, 24, 0, HZ, 0.8, 0.4);
    box(p, x, 21, x1, 36, 0, 18, 1.6);
    box(p, x - 1, 20, x1 + 1, 37.4, 18, 20, 1.2, 0.8);
    goods[k](p, x);
    for (const u of [x + 1.4, x1 - 1.4]) box(p, u - 1.2, 34.6, u + 1.2, 37, 20, HZ, 0.6, 0.3);
    box(p, x - 1, 6, x1 + 1, HY, HZ, HZ + 3.4, 1.6, 1);
    return { x, q: spring(q), last: NaN, stay: line(p, "", "nf"), top: line(p, "", "sil"), stripes: line(p, ""), lip: line(p, "", "sil") };
  });

  // tables and stools out front
  for (const [x, s] of [[22, [[-11, 3], [4, 11]]], [92, [[-10, 6], [11, -1]]], [158, [[-10, -2], [3, 11]]]]) {
    const y = 80, seat = ([u, v]) => { cyl(g, x + u, y + v, 3.4, 0, 8); };
    s.filter(([u, v]) => u + v <= 0).forEach(seat);
    cyl(g, x, y, 1.4, 0, 13, 0.4); cyl(g, x, y, 7.4, 13, 14.8, 1);
    s.filter(([u, v]) => u + v > 0).forEach(seat);
  }
  // poles and the lantern strings between them
  const pole = [-4, L / 2, L + 4], sag = (t) => 102 - 10 * 4 * t * (1 - t);
  for (const x of pole) { box(g, x - 3, LY - 3, x + 3, LY + 3, 0, 2, 3, 0.8); box(g, x - 1.1, LY - 1.1, x + 1.1, LY + 1.1, 2, 104, 1.1, 0.4); }
  for (let s = 0; s < 2; s++) {
    const at = (t) => [pole[s] + (pole[s + 1] - pole[s]) * t, LY, sag(t)];
    line(g, open([...Array(21)].map((_, i) => P(...at(i / 20)))), "nf");
    for (let k = 0; k < 5; k++) {
      const [x, y, z] = at((k + 1) / 6);
      ball(g, x, y, z - 6, 4.3, 1.08);
      const c = P(x, y, z - 6), w = 2 * C.S, h = 4.3 * C.S;
      line(g, seg([c[0] - w, c[1] - h], [c[0] + w, c[1] - h]) + seg([c[0] - w, c[1] + h], [c[0] + w, c[1] + h]), "nf");
      line(g, seg([c[0] - w, c[1] - h * 0.8], [c[0] - w, c[1] + h * 0.8]) + seg([c[0] + w, c[1] - h * 0.8], [c[0] + w, c[1] + h * 0.8]));
    }
  }

  function draw(s) {
    if (s.q.x === s.last) return;
    const a = rad((s.last = s.q.x) * 100), c = Math.cos(a), n = Math.sin(a), x0 = s.x - 1, x1 = s.x + WIDE + 1;
    const at = (x, v, drop = 0) => P(x, HY + 0.6 + v * n, HZ + 2 - v * c - drop);
    s.stay.setAttribute("d", seg(P(s.x + 1.4, 37, 24), at(s.x + 1.4, LONG * 0.8)) + seg(P(s.x + WIDE - 1.4, 37, 24), at(s.x + WIDE - 1.4, LONG * 0.8)));
    s.top.setAttribute("d", poly(rrect(x0, 0, x1, LONG, 1, 3).map((q) => at(q.u, q.v))));
    const w = (x1 - x0) / 5;
    s.stripes.setAttribute("d", [1, 2, 3, 4].map((k) => seg(at(x0 + k * w, 0.6), at(x0 + k * w, LONG - 0.6))).join(""));
    // the scalloped lip hangs straight down whatever the hinge does
    const scallop = [];
    for (let k = 4; k >= 0; k--) for (let i = 0; i <= 8; i++) scallop.push(at(x0 + (k + 1 - i / 8) * w, LONG, 2 + 3 * Math.sin(i * Math.PI / 8)));
    s.lip.setAttribute("d", poly([at(x0, LONG), at(x1, LONG), ...scallop]));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of stalls) { if (stepS(s.q, dt)) m = true; draw(s); } return m; });
  bag.add(B.unregister);

  function set(at) {
    const u = at === null ? 0 : clamp((at - WIDE / 2) / PITCH, 0, N - 1), act = at === null ? FAV : Math.round(u);
    stalls.forEach((s, k) => {
      s.q.t = at === null ? REST[k] : reach * clamp(1.12 - Math.max(0, Math.abs(k - u) - 0.3) * 0.42, 0.04, 1);
      for (const el of [s.top, s.lip]) el.classList.toggle("hi", k === act);
    });
    const n = stalls.filter((s) => s.q.t > 0.5).length;
    read.textContent = at === null ? "rest" : n + (n === 1 ? " stall" : " stalls");
    B.wake();
  }
  stalls.forEach(draw); set(null);
  bag.add(pointer(stage, { move: (p) => set(unproj(C, p[0], p[1], 20)[0] - unproj(C, p[0], p[1], 20)[1] + 40), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "nightmarket",
  means: "A night market under lantern strings: the awning nearest the pointer swings open, its neighbours less.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.08],
  tour: [[110, 140], [200, 180], [290, 220], null],
  mount,
});
