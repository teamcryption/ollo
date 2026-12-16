/**
 * Wedding venue: a garden with a tall flower arch at the head of an aisle and
 * rows of chairs on either side. The flowers along the arch open outward from
 * the one nearest the pointer, and the posies on the aisle chairs open after
 * them. At rest one shoulder of the arch is in flower, its largest bloom
 * bright, and the rest are buds. The slider is how far along the bloom spreads.
 *
 * The pattern: a wave of tweens staggered by distance; the hit is on the
 * flowers' fixed places.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 136, S = 1.56, AX = 68, AY = 22, AR = 32, AH = 58, N = 23, HOME = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null, now = 0;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [L, 0, -5], [0, L, -5], [L, L, -5], [AX - 22, AY, AH + AR]], 200, 164);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => { const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.25, (y1 - y0) * 0.25)); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * Math.sin(i * Math.PI / 12)]); };
  const bar = (to, a, b, r) => mk("path", { class: "", d: poly(hull([...ball(a, r), ...ball(b, r)])) }, to);
  const g = mk("g", {}, svg);
  box(g, 0, 0, L, L, -5, 0, 9);

  // clipped trees and low hedges round the two far sides
  const tree = (x, y, h, r) => {
    bar(g, [x, y, 0], [x, y, h], 1.4);
    const [cx, cy] = P(x, y, h + r * 0.8);
    mk("path", { class: "sil", d: poly(Array.from({ length: 72 }, (_, i) => { const a = i * Math.PI / 36, q = r * S * (0.93 + 0.09 * Math.abs(Math.sin(a * 4))); return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; })) }, g);
  };
  box(g, 5, 5, 130, 13, 0, 12, 4); box(g, 5, 14, 13, 130, 0, 12, 4);
  tree(22, 104, 20, 12); tree(22, 68, 24, 13); tree(116, 20, 22, 13);

  // the aisle: a long runner up to a low step under the arch
  box(g, AX - 40, AY - 9, AX + 40, AY + 13, 0, 4, 3);
  mk("path", { class: "", d: poly(rrect(AX - 11, AY + 13, AX + 11, 132, 1, 4).map((q) => P(q.u, q.v, 0))) }, g);
  mk("path", { class: "nf lo", d: poly(rrect(AX - 9, AY + 15, AX + 9, 130, 1, 4).map((q) => P(q.u, q.v, 0))) }, g);

  // the arch: one bent tube in the upright plane across the aisle
  const along = (t, r = AR) => { const len = AH * 2 + Math.PI * AR, s = t * len; if (s < AH) return [AX - r, s + 4]; if (s > AH + Math.PI * AR) return [AX + r, len - s + 4]; const a = Math.PI - (s - AH) / AR; return [AX + r * Math.cos(a), AH + 4 + r * Math.sin(a)]; };
  const side = (r, y) => Array.from({ length: 61 }, (_, i) => { const [x, z] = along(i / 60, r); return P(x, y, z); });
  for (const y of [AY - 3, AY + 3]) mk("path", { class: "sil", d: poly(side(AR + 1.6, y).concat(side(AR - 1.6, y).reverse())) }, g);

  // the flowers: each a five-petalled rosette that grows out of a bud
  const flower = (to, c, size, v0) => { const f = mk("g", {}, to); return { c, size, tw: tween(v0), last: NaN, leaf: mk("path", { class: "nf lo" }, f), pet: mk("path", { class: "sil" }, f), eye: mk("path", { class: "nf" }, f) }; };
  const restOf = (i) => 0.16 + 0.8 * Math.exp(-(((i - HOME) / 3) ** 2)) + 0.45 * Math.exp(-(((i - 21) / 1.8) ** 2));
  const arch = Array.from({ length: N }, (_, i) => { const [x, z] = along((i + 0.4) / (N - 0.2)), j = [0, 2.4, -2][i % 3]; return flower(g, P(x + j, AY + 4, z + j * 0.5), [7, 5.8, 6.4][i % 3], restOf(i)); });

  // chairs, backs to us, the aisle ones each with a posy
  const posies = [];
  const chair = (x, y) => {
    for (const [a, b] of [[1, 1], [13, 1], [1, 12], [13, 12]]) bar(g, [x + a, y + b, 0], [x + a, y + b, 11], 0.7);
    box(g, x, y, x + 14, y + 13, 11, 13.5, 2);
    const back = (v) => fillet([[0.5, 13], [0.5, 29], [7, 32], [13.5, 29], [13.5, 13]].map(([u, z]) => P(x + u, v, z)), [1, 5, 8, 5, 1], 6);
    mk("path", { class: "sil", d: poly(hull(back(y + 11.5).concat(back(y + 13)))) }, g);
    mk("path", { class: "nf lo", d: [4, 7, 10].map((u) => open([P(x + u, y + 13, 15), P(x + u, y + 13, 28)])).join("") }, g);
  };
  for (const y of [50, 76, 102]) {
    for (const x of [22, 40, 82, 100]) chair(x, y);
    for (const x of [53, 83]) posies.push(flower(g, P(x, y + 14, 27), 3.8, 0.35));
  }

  const all = [...arch, ...posies];
  function draw() {
    for (const f of all) {
      const v = tval(f.tw, now);
      if (v === f.last) continue;
      f.last = v;
      const r = f.size * S * (0.34 + 0.72 * v), [x, y] = f.c, turn = v * 1.1;
      f.pet.setAttribute("d", poly(Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, q = r * (1 - 0.36 * v * (1 - Math.abs(Math.cos(2.5 * a)) ** 0.6)); return [x + q * Math.cos(a + turn), y + q * Math.sin(a + turn)]; })));
      f.eye.setAttribute("d", poly(Array.from({ length: 16 }, (_, i) => [x + r * 0.26 * Math.cos(i * Math.PI / 8), y + r * 0.26 * Math.sin(i * Math.PI / 8)])));
    }
  }
  const B = register(stage, (_, t) => { now = t; draw(); return all.some((f) => !tdone(f.tw, now)); });
  bag.add(B.unregister);
  function bloom() {
    const t = performance.now(), a = over ?? HOME;
    let count = 0;
    arch.forEach((f, i) => {
      const d = Math.abs(i - a), v = over === null ? restOf(i) : clamp(1.12 - Math.max(0, d - reach) * 0.22, 0.16, 1.12);
      if (v > 0.6) count++;
      tset(f.tw, v, t, over === null ? 0 : d * 35);
      f.pet.classList.toggle("hi", i === a);
    });
    posies.forEach((f, i) => tset(f.tw, over === null ? 0.35 : 1.1, t, over === null ? 0 : 240 + (i >> 1) * 60));
    read.textContent = over === null ? "rest" : count + " blooms";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => { const d = (f) => Math.hypot(f.c[0] - x, f.c[1] - y); over = arch.reduce((b, f, i) => d(f) < d(arch[b]) ? i : b, 0); bloom(); },
    leave: () => { over = null; bloom(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); bloom();
  return { set: (v) => { reach = v; bloom(); }, destroy: bag.dispose };
}

hairline({
  name: "weddingvenue",
  means: "A garden wedding: the flowers on the arch open outward from the one nearest the pointer, then the posies on the aisle.",
  rules: [2, 3, 4, 5],
  range: [3, 10, 16],
  tour: [[150, 100], [235, 80], [260, 150], null],
  mount,
});
