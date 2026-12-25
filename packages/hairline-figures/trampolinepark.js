/**
 * Trampoline park: nine beds in padded frames, sloped bounce walls along the
 * two back sides and a pit of foam cubes. The beds swell up round the pointer
 * and two jumpers cross the park, one to the nearest bed. At rest one is over
 * the middle bed. The slider is how high the beds throw.
 *
 * The pattern: terrain's falloff on a field; the hit is on the beds' own
 * resting plane.
 */
const {
  Cam, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj, put, register, rings, solid, spring, stepS, unproj, disposer,
} = HL;

const S = 2.1, X0 = -48, Y0 = -40, CW = 26, CH = 31, HX = 10.4, HY = 12.9, FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-62, -54, 32], [-62, 54, -6], [62, -54, -6], [62, 54, -6], [-35, -24, 52]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, c] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, c, z0, z1)); return s; };
  const face = (p, pts, cls = "") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, p);
  const line = (p, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, p);
  // a limb: the hull of round joints [x, y, z, r]
  const limb = (js) => poly(hull(js.flatMap(([x, y, z, r]) => { const [a, b] = P(x, y, z); return Array.from({ length: 14 }, (_, i) => [a + r * S * Math.cos(i * 0.4488), b + r * S * Math.sin(i * 0.4488)]); })));
  box(g, -64, -56, 64, 56, -6, 0, 5, 1.6);
  // the bounce walls: a corner piece, then framed panels leaning back along both sides
  const lean = (u, v, along) => (along ? [u, -40 - 14 * v, 30 * v] : [-48 - 14 * v, u, 30 * v]);
  face(g, [[-48, -40, 0], [-48, -54, 30], [-62, -54, 30], [-62, -40, 30]]);
  for (const along of [true, false]) for (let i = 0; i < 4; i++) {
    const a = along ? [-48, -22, 4, 30][i] : [-40, -9, 22][i], b = along ? [-22, 4, 30, 60][i] : [-9, 22, 53][i];
    if (a === undefined) continue;
    const q = (m, n) => [[a + m, n], [b - m, n], [b - m, 1 - n], [a + m, 1 - n]].map(([u, v]) => P(...lean(u, v, along)));
    mk("path", { class: "sil", d: poly(fillet(q(0.4, 0), [3, 3, 3, 3])) }, g);
    mk("path", { class: "", d: poly(fillet(q(4, 0.16), [4, 4, 4, 4])) }, g);
    for (let k = 1; k < 4; k++) { const u = a + 4 + (b - a - 8) * k / 4; line(g, [lean(u, 0.17, along), lean(u, 0.83, along)]); }
    for (const v of [0.39, 0.61]) line(g, [lean(a + 4, v, along), lean(b - 4, v, along)]);
  }

  const beds = [];
  for (let d = 0; d < 5; d++) for (let i = 0; i < 3; i++) {
    const j = d - i;
    if (j < 0 || j > 2) continue;
    const x = X0 + (i + 0.5) * CW, y = Y0 + (j + 0.5) * CH, k = i * 3 + j;
    box(g, x - CW / 2 + 0.3, y - CH / 2 + 0.3, x + CW / 2 - 0.3, y + CH / 2 - 0.3, 0, 3, 2.5, 1);
    mk("path", { class: "lo", d: poly(rings(x - HX, y - HY, x + HX, y + HY, 4, 1)[0].map((q) => P(q.u, q.v, 3))) }, g);
    beds[k] = { k, x, y, sil: mk("path", { class: "" }, g), net: mk("path", { class: "nf lo" }, g), h: spring(0), drawn: NaN };
  }
  // the foam pit, and its cubes tumbled in
  box(g, 32, -39, 62, 54, 0, 7, 3, 1.2);
  face(g, [[35.5, -35.5, 7], [58.5, -35.5, 7], [58.5, 50.5, 7], [35.5, 50.5, 7]], "");
  const cubes = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) cubes.push([41.5 + i * 11 + ((j * 7) % 3) - 1, -28.5 + j * 14.2 + i * 2.5, (i * 5 + j * 3) % 5, i * 0.7 + j * 1.1]);
  cubes.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  for (const [x, y, z, a] of cubes) {
    const c = Math.cos(a), s = Math.sin(a), T = (r) => r.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const [r, n] = rings(-4.6, -4.6, 4.6, 4.6, 1, 0.9);
    put(solid(g), prism(P, front, T(r), T(n), 6, 10.5 + z));
  }
  const jumpers = [FAV, 6].map((k, i) => ({ x: spring(beds[k].x), y: spring(beds[k].y), z: spring(i ? 8 : 14), home: k, fresh: true, body: Array.from({ length: 6 }, () => mk("path", { class: "sil" }, g)) }));
  let over = null, amt = value;

  function drawBed(b) {
    const h = b.h.x;
    if (Math.abs(h - b.drawn) < 0.01) return;
    b.drawn = h;
    const at = (u, v) => P(b.x + u * HX, b.y + v * HY, 3 + h * (1 - u * u) * (1 - v * v)), T = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1], all = rings(b.x - HX, b.y - HY, b.x + HX, b.y + HY, 4, 1)[0].map((q) => P(q.u, q.v, 3));
    for (const u of T) for (const v of T) if (Math.abs(u * v) < 0.6) all.push(at(u, v));
    b.sil.setAttribute("d", poly(hull(all)));
    b.net.setAttribute("d", [-0.5, 0, 0.5].map((u) => open(T.map((v) => at(u, v))) + open(T.map((v) => at(v, u)))).join(""));
  }
  function drawJumper(j) {
    const x = j.x.x, y = j.y.x, z = j.z.x, q = (s, dz, r) => [x + s * 0.707, y - s * 0.707, z + dz, r];
    const d = [[q(-1.4, 9, 1.3), q(-5.5, 1.5, 1.1)], [q(1.4, 9, 1.3), q(5.5, 1.5, 1.1)], [q(-2, 16, 1), q(-7.5, 21, 0.9)], [q(2, 16, 1), q(7.5, 21, 0.9)], [q(-1.6, 9, 1.5), q(1.6, 9, 1.5), q(-2, 16, 1.5), q(2, 16, 1.5)], [q(0, 21.4, 2.8)]];
    j.body.forEach((el, i) => el.setAttribute("d", limb(d[i])));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of beds) { if (stepS(b.h, dt)) m = true; drawBed(b); }
    for (const j of jumpers) {
      const go = [j.x, j.y, j.z].map((s) => stepS(s, dt)).some(Boolean);
      if (go || j.fresh) { j.fresh = false; drawJumper(j); }
      m = m || go;
    }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let near = beds[FAV];
    if (over) for (const b of beds) if (Math.hypot(over[0] - b.x, over[1] - b.y) < Math.hypot(over[0] - near.x, over[1] - near.y)) near = b;
    for (const b of beds) {
      const d = Math.hypot(b.x - near.x, b.y - near.y);
      b.h.t = over ? (1 + 13 * Math.exp(-((d / 40) ** 2))) * amt : b === near ? 8 : b.k === 6 ? 4 : 0.6;
      b.sil.classList.toggle("hi", b === near);
      b.sil.classList.toggle("sil", b !== near);
    }
    jumpers.forEach((j, i) => {
      const b = over ? beds[i ? ((Math.floor(near.k / 3) + 1) % 3) * 3 + ((near.k + 2) % 3) : near.k] : beds[j.home];
      j.x.t = b.x; j.y.t = b.y; j.z.t = i ? b.h.t + 5 : over ? 8 + 19 * amt : 14;
    });
    read.textContent = over ? Math.round((8 + 19 * amt) * 7) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 3); over = Math.max(Math.abs(x), Math.abs(y)) > 84 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "trampolinepark",
  means: "A trampoline park with sloped walls and a foam pit: the beds swell near the pointer and the jumpers bounce over.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[222, 162], [54, 188], [155, 238], null],
  mount,
});
