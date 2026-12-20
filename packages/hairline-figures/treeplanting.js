/**
 * Tree planting: a round hill set out in rows of saplings, each in its guard,
 * with a handcart of young trees and a spade at the foot. The pointer is where
 * the years pass: saplings near it grow out of their guards into trees, less
 * with distance. At rest one corner of the hill has already taken, and its
 * tallest tree is bright. The slider is how far the growth reaches.
 *
 * The pattern: a field answering with falloff (terrain), a spring per sapling;
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 122, CX = 53, CY = 53, R = 51, H = 18;
const TAU = Math.PI * 2;
const ballAt = ([cx, cy], R) => ({
  sil: poly(Array.from({ length: 30 }, (_, i) => [cx + R * Math.cos(i / 30 * TAU), cy + R * Math.sin(i / 30 * TAU)])),
  crease: open(Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * 0.2; return [cx + 0.7 * R * Math.cos(a), cy + 0.7 * R * Math.sin(a)]; })),
});
const up = (x, y) => Math.max(0, H * (1 - ((x - CX) ** 2 + (y - CY) ** 2) / (R * R)));
const PLANTS = [];
[-34, -17, 0, 17, 34].forEach((v, j) => { for (let u = -51 + (j % 2) * 8.5; u <= 51; u += 17) if (Math.hypot(u, v) < 45) PLANTS.push([CX + u, CY + v]); });
PLANTS.sort((a, b) => a[0] + a[1] - b[0] - b[1]);

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.78;
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -6], [L, L, -6], [L, 0, -6], [0, L, -6], [40, 40, 50]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, L, L, 10, 1.4);
  put(solid(g), prism(P, front, br, bi, -6, 0));

  // the hill: the hull of its rings, and the planting rows along it
  const hill = solid(g), level = [0, 0.3, 0.55, 0.75, 0.9, 0.99].flatMap((q) => circ(R * Math.sqrt(1 - q), 60).map((p) => P(CX + p.u, CY + p.v, H * q)));
  hill.sil.setAttribute("d", poly(hull(level)));
  hill.cr.setAttribute("d", [-34, -17, 0, 17, 34].map((v) => {
    const w = Math.sqrt(R * R - v * v) - 4;
    return open(Array.from({ length: 24 }, (_, i) => { const x = CX - w + 2 * w * i / 23; return P(x, CY + v, up(x, CY + v)); }));
  }).join(""));

  const plants = PLANTS.map(([x, y]) => {
    const grp = mk("g", {}, g), stem = mk("path", { class: "sil" }, grp), crown = solid(grp), guard = solid(grp), z = up(x, y);
    const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 2, 0.7);
    put(guard, prism(P, front, r, i, z, z + 6));
    const d = Math.hypot(x - 22, y - 56), rest = 0.1 + 0.72 * Math.exp(-((d / 24) ** 2));
    return { x, y, z, stem, crown, rest, s: spring(rest), last: "" };
  });
  const prize = plants.reduce((a, b) => (b.rest > a.rest ? b : a));

  function draw(p) {
    const t = clamp(p.s.x, 0, 1.05), key = t.toFixed(3);
    if (key === p.last) return;
    p.last = key;
    const rr = lerp(2.6, 9, t), top = p.z + lerp(8.5, 22, t), w = lerp(0.5, 1.3, t);
    const c = circ(w, 10).map((q) => ({ u: p.x + q.u, v: p.y + q.v }));
    p.stem.setAttribute("d", poly(hull(ringAt(P, c, p.z + 3).concat(ringAt(P, c, top)))));
    // a crown narrower at the tip: a ball under a smaller one
    const [cx, cy] = P(p.x, p.y, top), Q = rr * S, pts = [];
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; pts.push([cx + Q * Math.cos(a), cy + Q * Math.sin(a)], [cx + 0.3 * Q * Math.cos(a), cy - 1.15 * Q + 0.3 * Q * Math.sin(a)]); }
    put(p.crown, { sil: poly(hull(pts)), crease: ballAt([cx, cy], Q).crease });
  }

  // the handcart, with three young trees in it, and the spade in the ground
  const wheel = (x, y) => {
    const r = Array.from({ length: 28 }, (_, i) => [x + 6 * Math.cos(i / 28 * TAU), 6 + 6 * Math.sin(i / 28 * TAU)]);
    mk("path", { class: "sil", d: poly(hull(r.flatMap(([u, z]) => [P(u, y, z), P(u, y + 2, z)]))) }, g);
    mk("path", { class: "nf lo", d: poly(r.map(([u, z]) => P(x + (u - x) * 0.75, y + 2, 6 + (z - 6) * 0.75))) }, g);
  };
  const cart = (x, y) => {
    const bar = (v) => mk("path", { class: "nf", d: open([P(x + 8, v, 7), P(x - 12, v, 10), P(x - 19, v, 13)]) }, g);
    bar(y + 1);
    const [r, i] = rings(x - 11, y, x + 11, y + 15, 1.6, 1.4);
    put(solid(g), prism(P, front, r, i, 6, 14));
    [[-6, 5], [1, 9], [6, 4]].forEach(([u, v]) => { mk("path", { class: "nf", d: seg(P(x + u, y + v, 13), P(x + u, y + v, 20)) }, g); put(solid(g), ballAt(P(x + u, y + v, 21), 4 * S)); });
    bar(y + 15); wheel(x + 2, y + 16);
  };
  cart(101, 98);
  {
    const x = 112, y = 50, t = 0.16, at = (u, z) => P(x + u + t * z * 0.6, y - u, z);
    mk("path", { class: "sil", d: poly([at(-3.6, 12), at(3.6, 12), at(3.2, 3), at(0, 0), at(-3.2, 3)]) }, g);
    mk("path", { class: "sil", d: poly([at(-0.7, 30), at(0.7, 30), at(0.9, 10), at(-0.9, 10)]) }, g);
    mk("path", { class: "sil", d: poly([at(-3.6, 33), at(3.6, 33), at(3.6, 30.5), at(-3.6, 30.5)]) }, g);
  }

  const B = register(stage, (dt) => { let m = false; for (const p of plants) { if (stepS(p.s, dt)) m = true; draw(p); } return m; });
  bag.add(B.unregister);
  let over = null;
  function aim() {
    let near = prize, bd = Infinity;
    for (const p of plants) {
      const d = over ? Math.hypot(p.x - over[0], p.y - over[1]) : 0;
      p.s.t = over ? 0.04 + 0.96 * Math.exp(-((d / reach) ** 2)) : p.rest;
      if (over && d < bd) { bd = d; near = p; }
    }
    for (const p of plants) p.crown.sil.classList.toggle("hi", p === near);
    read.textContent = over ? plants.filter((p) => p.s.t > 0.4).length + " trees" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, H * 0.6); over = Math.hypot(x - CX, y - CY) < R + 12 ? [x, y] : null; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "treeplanting",
  means: "A hill planted in rows: saplings near the pointer grow out of their guards into trees, less with distance.",
  rules: [1, 3, 5, 6],
  range: [16, 27, 40],
  tour: [[221, 164], [150, 150], [205, 190], null],
  mount,
});
