/**
 * Pet shop: a two-wall shop with a bank of six kennels, a rack of fish tanks,
 * and a counter with a till and a caged bird. The kennel doors swing open round
 * the pointer and the animals step up to the sill. At rest one door stands
 * open, bright. The slider is how wide they open.
 *
 * The pattern: a falloff over a grid, one spring per door; the hit is on the
 * kennels' own front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, pts, r = 2) => poly(fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 5));
  const path = (M, pts) => open(pts.map((q) => M(q[0], q[1])));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a turned solid from its profile, [radius, height] from the foot up
  const lathe = (p, x, y, prof, r = 4) => {
    const c = P(x, y, 0), k = c[1] - P(x, y, 1)[1], f = prof[0], n = prof.length;
    const side = fillet(prof.map(([a, z]) => [c[0] + a * S, c[1] - z * k]).concat(prof.map(([a, z]) => [c[0] - a * S, c[1] - z * k]).reverse()),
      Array.from({ length: 2 * n }, (_, i) => (i === 0 || i === 2 * n - 1 ? 0 : r)), 6);
    const foot = Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (i / 12) * Math.PI; return [c[0] + f[0] * S * Math.cos(a), c[1] - f[1] * k + f[0] * S * 0.5 * Math.sin(a)]; });
    return line(p, poly(side.concat(foot)), "sil");
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the pointer on a wall plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onX = (p, x) => { const y = x - (p[0] - o[0]) / kx; return [y, (o[1] + (x + y) * ky - p[1]) / kz]; };
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe, onX };
}

/** One spring per part, its target a falloff from the pointer's place on the resting parts. */
function field({ stage, svg, read, value, parts, fav, where, far, unit, max, span }) {
  const bag = disposer();
  let reach = value, last = null;
  for (const q of parts) q.s = spring(q.rest);
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      if (stepS(q.s, dt)) m = true;
      if (q.s.x !== q.was) q.draw((q.was = q.s.x));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const w = p && where(p), d = parts.map((q) => (w ? Math.hypot(...q.at.map((v, i) => v - w[i])) : 0));
    const near = Math.min(...d), act = w ? d.indexOf(near) : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? max * reach * clamp(1 - (d[i] - near) / span, far, 1) : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const CELL = 28, ROW = 30, FRONT = 26;
const REST = [[10, 36], [4, 14], [104, 6]], WHO = [["cat", "rabbit"], ["rabbit", "dog"], ["dog", "cat"]];
const EARS = {
  dog: [[[7.5, 20], [4, 18], [4, 9], [7.5, 9], [9, 16]], [[20.5, 20], [24, 18], [24, 9], [20.5, 9], [19, 16]]],
  cat: [[[7.5, 15], [7, 25], [13, 20]], [[20.5, 15], [21, 25], [15, 20]]],
  rabbit: [[[9, 17], [7.5, 27.5], [11, 27.5], [13, 18]], [[19, 17], [20.5, 27.5], [17, 27.5], [15, 18]]],
};
const FISH = [[-5, 0], [-2, 2.8], [2, 2.4], [4, 0.6], [7, 3], [7, -3], [4, -0.6], [2, -2.4], [-2, -2.8]];

function mount({ stage, svg, read }, value) {
  const S = 1.86, { P, g, X, Y, line, rect, oval, shape, path, box, cyl, lathe, onX } = kit(svg, S, 106, 98, 80);

  // the aquarium rack on the far wall: a cupboard, then two rows of tanks
  box(g, 54, 1, 104, 20, 0, 18);
  line(g, rect(Y(20), 57, 3, 78, 15) + rect(Y(20), 80, 3, 101, 15));
  for (const z of [18, 44]) {
    if (z > 18) box(g, 54, 1, 104, 20, z - 3, z, 0.8);
    [55, 80].forEach((x, k) => {
      box(g, x, 2, x + 23, 19, z, z + 21, 1);
      line(g, path(Y(19), [[x + 1, z + 17], [x + 22, z + 17]]));
      const a = k ? x + 4 : x + 19, up = z > 18 ? 1 : 0;
      line(g, path(Y(19), [0, 1, 2, 3, 4, 5].map((i) => [a + (i % 2 ? 1.2 : -1.2), z + 1 + i * 2.4])));
      [[k ? 14 : 8, up ? 7 : 12, 1], [k ? 13 : 9, up ? 13 : 5, -1]].forEach(([u, v, d], i) => {
        if (!i || up !== k) line(g, shape(Y(19), FISH.map((q) => [x + u + q[0] * d, z + v + q[1]]), 2.4), "");
      });
    });
  }

  // the kennels: two rows of three, an animal in each, a barred door hung on its far side
  box(g, 0, 5, FRONT, 95, 0, 66);
  const parts = [], o = P(0, 0, 0), M = X(FRONT);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) {
    const y0 = 7 + c * 29, z0 = 3 + r * 31, who = WHO[c][r], cell = mk("g", {}, g);
    line(cell, rect(M, y0, z0, y0 + CELL, z0 + ROW - 1), "");
    line(cell, path(M, [[y0 + 4, z0 + ROW - 2], [y0 + 4, z0 + 3.5], [y0 + CELL - 1, z0 + 3.5]]));
    const pet = mk("g", {}, cell), at = (pts) => pts.map((q) => [y0 + q[0], z0 + q[1]]);
    line(pet, shape(M, at([[5, 0.5], [7, 10], [21, 10], [23, 0.5]]), 5), "");
    const ears = EARS[who].map((e) => shape(M, at(e), 2.6)).join("");
    if (who !== "dog") line(pet, ears, "");
    line(pet, oval(M, y0 + 14, z0 + 14, 7.2, 6.6), "");
    if (who === "dog") line(pet, ears, "");
    for (const u of [11, 17]) place(mk("circle", { r: 1.3, class: "dot m" }, pet), M(y0 + u, z0 + 15));
    line(pet, oval(M, y0 + 14, z0 + 11.5, 2, 1.3));
    const door = mk("g", {}, cell), leaf = line(door, "", "nf sil"), bars = line(door, "");
    parts.push({
      at: [y0 + CELL / 2, z0 + ROW / 2], rest: REST[c][r], hi: [leaf],
      draw(a) {
        const t = (a * Math.PI) / 180, D = (u, v) => P(FRONT + u * Math.sin(t), y0 + u * Math.cos(t), z0 + v);
        leaf.setAttribute("d", rect(D, 0, 0, CELL, ROW - 1, 1.2));
        bars.setAttribute("d", [5.6, 11.2, 16.8, 22.4].map((u) => seg(D(u, 1), D(u, ROW - 2))).join(""));
        const s = clamp((a - 45) / 60, 0, 1) * 9, q = P(s, 0, 0), out = a > 45;
        pet.setAttribute("transform", `translate(${(q[0] - o[0]).toFixed(2)} ${(q[1] - o[1]).toFixed(2)})`);
        // past the half turn the animal stands nearer than its door
        if (out !== this.out) { this.out = out; if (out) door.after(pet); else pet.after(door); }
      },
    });
  }

  // the counter, the till and a bird in its cage on it; a bowl before it
  box(g, 60, 58, 102, 78, 0, 20, 2);
  for (let x = 67; x < 100; x += 7) line(g, seg(P(x, 78, 3), P(x, 78, 17)));
  box(g, 58, 56, 104, 80, 20, 22.5, 2.4, 1);
  box(g, 62, 61, 76, 75, 22.5, 28, 1.6);
  box(g, 63, 61, 75, 64.5, 28, 34, 1.2);
  cyl(g, 92, 68, 11, 22.5, 25);
  lathe(g, 92, 68, [[9.5, 25], [9.5, 42], [7.5, 49], [3, 53], [0.6, 54]], 8);
  const B = (u, v) => { const c = P(92, 68, v); return [c[0] + u * S, c[1]]; };
  for (const k of [-0.55, 0, 0.55]) line(g, path(B, [[9.5 * k, 22], [9.5 * k, 42], [7.8 * k, 48], [4 * k, 52]]));
  line(g, shape(B, [[-7, 30], [-2, 33], [-1, 38.5], [2.4, 40], [5.4, 37.4], [4, 32], [0, 29]], 5), "");
  cyl(g, 44, 86, 7.5, 0, 4.5, 1.4);

  return field({ stage, svg, read, value, parts, fav: 4, where: (p) => onX(p, FRONT), far: 0.1, unit: "°", max: 112, span: 74 });
}

hairline({
  name: "petshop",
  means: "A pet shop cut open: the kennel doors swing open around the pointer and the animals step up to look out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.05],
  tour: [[110, 150], [140, 190], [170, 130], null],
  mount,
});
