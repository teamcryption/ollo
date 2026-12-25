/**
 * Jungle ruins: a stepped temple with broken stairs, vines over its ledges, a
 * tree rooted on its roof and a great stone head on the ground beside it. A
 * carved slab closes the doorway. The pointer slides the slab: the farther
 * right it goes, the wider the doorway opens on the steps inside. At rest the
 * slab stands a little ajar, bright. The slider is how far the slab can go.
 *
 * The pattern: a continuous slide (a spring on one distance).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.56, F = 74, DX0 = 22, DX1 = 50, DZ0 = 31, DZ1 = 69, REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 50], [128, 0, 0], [0, 122, 0], [128, 122, 0], [40, 40, 116]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.6, b = 1.2, to = g) => { const s = solid(to); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const line = (pts, cls = "nf lo", to = g) => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, to);
  const face = (pts, cls, to = g) => mk("path", { d: poly(pts.map((p) => P(...p))), class: cls }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 20).map((q) => [a + q.u, b + q.v]); };

  box(0, 0, 128, 122, 0, 4, 8, 2);
  box(4, 4, 104, 102, 4, 17, 2.5, 1.6);
  box(12, 12, 90, 88, 17, 30, 2.5, 1.6);
  box(19, 19, 79, F, 30, 74, 2, 1.4);

  // the doorway, what is inside it, and the slab on its rail
  face([[DX0, F, DZ0], [DX1, F, DZ0], [DX1, F, DZ1], [DX0, F, DZ1]], "sil");
  // a smaller idol on a plinth, inside, between two set-back frames
  for (const k of [2.5, 5]) line([[DX0 + k, F, DZ0], [DX0 + k, F, DZ1 - k], [DX1 - k, F, DZ1 - k], [DX1 - k, F, DZ0]], "nf");
  const idol = (u, v) => [36 + u, F, DZ0 + v];
  face([idol(-8, 0), idol(8, 0), idol(6, 6), idol(-6, 6)], "");
  face([idol(-4, 6), idol(4, 6), idol(5.5, 17), idol(-5.5, 17)], "");
  face([idol(-5, 17), idol(5, 17), idol(6.5, 27), idol(0, 31), idol(-6.5, 27)], "");
  line([idol(-3, 22.5), idol(-1, 22.5)], "nf"); line([idol(1, 22.5), idol(3, 22.5)], "nf"); line([idol(-2, 19.5), idol(2, 19.5)], "nf");
  const slab = mk("g", {}, g), body = solid(slab), carve = mk("path", { class: "nf" }, slab);

  // the stairs, worn and broken at one end
  const ends = [54, 48, 54, 54, 45, 53];
  ends.forEach((x1, k) => box(26 + (k === 2 ? 5 : 0), F + 4, x1, 110 - k * 5.2, 4 + k * 4.4, 8.4 + k * 4.4, 1, 0.8));
  box(58, 107, 67, 115, 4, 10); box(16, 108, 23, 114, 4, 8);

  // the roof, its broken comb and the tree that took root on it
  box(14, 14, 84, 81, 74, 80, 2, 1.4);
  box(26, 24, 70, 34, 80, 88, 1.5, 1);
  box(26, 24, 44, 34, 88, 95, 1.5, 1);
  const trunk = [[58, 54, 81], [57, 54, 90], [60, 53, 99]].flatMap((p, k) => ball(p, 4 - k * 0.7));
  mk("path", { d: poly(hull(trunk)), class: "sil" }, g);
  for (const [x, y, z, r] of [[46, 61, 101, 10], [74, 45, 101, 10], [60, 53, 109, 13]]) {
    const [a, b] = P(x, y, z);
    mk("path", { d: poly(Array.from({ length: 60 }, (_, i) => { const t = i / 60 * Math.PI * 2, q = r * S * (1 + 0.07 * Math.sin(8 * t)); return [a + q * 1.15 * Math.cos(t), b + q * 0.8 * Math.sin(t)]; })), class: "sil" }, g);
  }
  // roots and vines, hung over the ledges of the near face, with leaves
  const vine = (y, zs, x = (z) => (z > 74 ? 84 : z > 30 ? 79.4 : z > 17 ? 90.4 : 104.4)) => {
    const pts = []; for (let k = 0; k <= 16; k++) { const z = zs[0] + (zs[1] - zs[0]) * k / 16; pts.push([x(z), y + 1.5 * Math.sin(k * 0.8), z]); }
    line(pts, "nf");
    for (let k = 3; k < 16; k += 4) {
      const [a, b] = P(...pts[k]), s = k % 8 === 3 ? 1 : -1;
      mk("path", { d: poly(Array.from({ length: 14 }, (_, i) => { const t = i / 14 * Math.PI * 2, u = 4.2 * (1 - Math.cos(t)), v = 2.6 * Math.sin(t) * (1 - 0.3 * Math.cos(t)); return [a + s * u * 0.85, b + u * 0.55 + v]; })) }, g);
    }
  };
  line([[60, 56, 81], [72, 60, 80], [84, 63, 80], [84, 64, 75]], "nf");
  vine(64, [79, 38]); vine(48, [79, 54]); vine(28, [79, 44]); vine(72, [29, 18]); vine(84, [16, 6]);

  // the stone head, looking out to the near side
  box(106, 14, 126, 58, 4, 9, 3, 1.4);
  box(106, 18, 123, 54, 9, 42, 4, 1.8);
  box(105, 15.5, 124.8, 56.5, 37, 50, 5, 2.4);
  box(116, 33, 125.2, 39, 41, 48, 1.5, 0.8);
  const hx = 123.2;
  const lens = (y, z, a, b) => { const q = Array.from({ length: 24 }, (_, i) => { const t = i / 24 * Math.PI * 2; return [hx, y + a * Math.cos(t), z + b * Math.sin(t) * Math.abs(Math.sin(t)) ** 0.4]; }); face(q, "nf"); };
  for (const y of [27, 45]) { lens(y, 30.5, 5, 2.6); line([[hx, y - 5.5, 34], [hx, y, 35.4], [hx, y + 5.5, 34]], "nf"); }
  face([[hx, 34.4, 33], [hx, 37.6, 33], [hx, 41, 21.5], [hx, 36, 20], [hx, 31, 21.5]], "");
  lens(36, 14.5, 9, 3.2); line([[hx, 27, 14.5], [hx, 45, 14.5]], "nf");
  // ferns at the foot
  for (const [x, y, n] of [[117, 82, 9], [84, 112, 8], [8, 112, 6]]) for (let k = 0; k < 5; k++) {
    const s = (k - 2) / 2, o = [x, y, 4], m = [x + s * n * 0.55, y - s * n * 0.55, 4 + n * 1.1], t = [x + s * n, y - s * n, 4 + n * (1.3 - 0.9 * Math.abs(s))];
    const [a, b, c] = [o, m, t].map((p) => P(...p)), arc = (w) => Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [0, 1].map((j) => (1 - q) ** 2 * a[j] + 2 * q * (1 - q) * b[j] + q * q * c[j] + (j ? w * 0.5 : w) * Math.sin(q * Math.PI)); });
    mk("path", { d: poly(arc(2.4).concat(arc(-2.4).reverse())) }, g);
  }

  const x = spring(REST);
  let last = NaN;
  function draw() {
    if (x.x === last) return;
    last = x.x;
    const a = DX0 + x.x, b = DX1 + x.x, y = F + 4;
    put(body, prism(P, front, ...rings(a, F, b, y, 0.8, 0.6), DZ0 - 1, DZ1 + 1));
    const m = (a + b) / 2, z = (DZ0 + DZ1) / 2, ring = (r, n = 40) => poly(Array.from({ length: n }, (_, i) => P(m + r * Math.cos(i / n * Math.PI * 2), y, z + r * Math.sin(i / n * Math.PI * 2))));
    carve.setAttribute("d", ring(9.5) + ring(4.5) + Array.from({ length: 8 }, (_, i) => { const t = i * Math.PI / 4; return open([5.6, 8.4].map((r) => P(m + r * Math.cos(t), y, z + r * Math.sin(t)))); }).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(x, dt); draw(); return m; });
  bag.add(B.unregister);
  body.sil.classList.add("hi");

  function aim(p) {
    x.t = p ? clamp((p[0] - 90) / 130, 0, 1) * reach : REST;
    read.textContent = p ? Math.round(x.t * 5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "jungleruins",
  means: "A stepped ruin under vines, with a stone head beside it: the pointer slides the carved slab off the doorway.",
  rules: [3, 5, 6, 8],
  range: [16, 26, 28],
  tour: [[130, 150], [240, 150], [190, 160], null],
  mount,
});
