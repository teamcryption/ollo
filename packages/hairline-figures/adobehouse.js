/**
 * Adobe house: three clay blocks stepped back on one slab, each flat roof
 * sunk behind a thick parapet, round beam ends poking through the walls, a
 * door, deep small windows and a ladder up to the first roof. The pointer
 * picks a block: it lifts with the ones above it, opening the house by
 * storeys. At rest the house is whole and the top block is bright. The
 * slider is how far the storeys part.
 *
 * The pattern: parts at different heights; the hit is on each part's own
 * resting middle.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BLOCKS = [
  { x0: 0, y0: 0, x1: 104, y1: 84, h: 32 },
  { x0: 0, y0: 0, x1: 102, y1: 50, h: 28 },
  { x0: 0, y0: 0, x1: 52, y1: 48, h: 26 },
];
const Z = [0, 32, 60], STOREY = 2.8 / 28;
const POSE = [[0, 9, 18], [0, 16, 27], [0, 5, 27]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-8, -8, -4], [114, -8, -4], [114, 100, -4], [-8, 100, -4], [0, 0, 112], [52, 0, 112]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-8, -8, 114, 102, 8, 1.6);
  put(solid(g), prism(P, front, sr, si, -4, 0));

  // a round beam end on the wall facing +y, and one on the wall facing +x
  const disc = (f, a, z, r = 1.7) => { const q = []; for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; q.push(f(a + r * Math.cos(t), z + r * Math.sin(t))); } return q; };
  const parts = BLOCKS.map((b, k) => {
    const grp = mk("g", {}, g), items = [];
    const add = (cls, f) => { const el = mk("path", { class: cls }, grp); items.push([el, f]); return el; };
    const foot = rrect(b.x0, b.y0, b.x1, b.y1, 5, 8), top = rrect(b.x0 + 2, b.y0 + 2, b.x1 - 2, b.y1 - 2, 5, 8);
    const lip = rrect(b.x0 + 6, b.y0 + 6, b.x1 - 6, b.y1 - 6, 3, 6);
    const sil = add("sil", (z) => poly(hull(ringAt(P, foot, z).concat(ringAt(P, top, z + b.h)))));
    add("nf lo", (z) => open(ringAt(P, run(rrect(b.x0 + 3, b.y0 + 3, b.x1 - 3, b.y1 - 3, 4, 8), front), z + b.h)));
    // the sunk roof: the parapet's inner edge, and the floor line 4 down along the two far sides
    add("nf lo", (z) => poly(ringAt(P, lip, z + b.h)) + open([P(b.x0 + 6, b.y1 - 9.5, z + b.h - 4), P(b.x0 + 6, b.y0 + 6, z + b.h - 4), P(b.x1 - 9.5, b.y0 + 6, z + b.h - 4)]));
    const yf = (x, z, o = 0) => P(x, b.y1 - 2 * (z / b.h) + o, z), xf = (y, z, o = 0) => P(b.x1 - 2 * (z / b.h) + o, y, z);
    const lifted = (f) => (dz) => f((x, z, o) => { const q = yf(x, z, o), m = P(0, 0, 0), n = P(0, 0, dz); return [q[0], q[1] + n[1] - m[1]]; }, (y, z, o) => { const q = xf(y, z, o), m = P(0, 0, 0), n = P(0, 0, dz); return [q[0], q[1] + n[1] - m[1]]; });
    // openings
    const OPEN = [
      (u, v) => poly([u(14, 0.5), u(14, 18), u(16, 20), u(26, 20), u(28, 18), u(28, 0.5)]) + poly([u(42, 9), u(42, 18), u(52, 18), u(52, 9)]) + poly([v(58, 9), v(58, 18), v(48, 18), v(48, 9)]) + poly([v(28, 9), v(28, 18), v(18, 18), v(18, 9)]),
      (u, v) => poly([u(12, 1), u(12, 17), u(22, 17), u(22, 1)]) + poly([u(70, 6), u(70, 15), u(80, 15), u(80, 6)]) + poly([v(30, 6), v(30, 15), v(20, 15), v(20, 6)]),
      (u, v) => poly([u(20, 4), u(20, 13), u(31, 13), u(31, 4)]) + poly([v(30, 4), v(30, 13), v(19, 13), v(19, 4)]),
    ][k];
    add("", lifted(OPEN));
    // beam ends, in a row under each parapet
    const zb = b.h - 6.5, ends = [];
    for (let x = b.x0 + 12; x < b.x1 - 6; x += 13) ends.push([0, x]);
    for (let y = b.y1 - 10; y > b.y0 + 6; y -= 13) ends.push([1, y]);
    for (const [s, a] of ends) add("", lifted((u, v) => { const f = s ? v : u; return poly(hull(disc((p, z) => f(p, z), a, zb).concat(disc((p, z) => f(p, z, 4), a, zb)))); }));
    return { k, sil, items, z: tween(0), last: NaN };
  });

  // the ladder leans on the ground block's front wall and runs past the parapet; it goes over that block
  const lad = mk("g", {}, parts[0].items[0][0].parentNode);
  const rail = (x) => [P(x, 101, 0), P(x, 79, 43)];
  const bar = (x) => { const [a, b] = rail(x), [c, d] = rail(x + 1.8); return poly(hull([a, b, c, d])); };
  let rungs = "";
  for (let i = 1; i < 8; i++) { const t = i / 8; rungs += seg(P(75, 101 - 22 * t, 43 * t), P(85, 101 - 22 * t, 43 * t)); }
  mk("path", { class: "nf", d: rungs }, lad);
  mk("path", { class: "sil", d: bar(73) + bar(85) }, lad);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of parts) {
      const dz = tval(p.z, now);
      if (dz !== p.last) { p.last = dz; p.items.forEach(([el, f]) => el.setAttribute("d", f(Z[p.k] + dz))); }
      if (!tdone(p.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each block's resting box on screen, the top one first
  const boxes = BLOCKS.map((b, k) => hull([...ringAt(P, rrect(b.x0, b.y0, b.x1, b.y1, 3), Z[k]), ...ringAt(P, rrect(b.x0, b.y0, b.x1, b.y1, 3), Z[k] + b.h)]));
  const inside = (q, [x, y]) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [d, e] = q[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
  const hit = (p) => { for (let k = 2; k >= 0; k--) if (inside(boxes[k], p)) return k; return -1; };

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    parts.forEach((p, k) => {
      tset(p.z, a < 0 ? 0 : POSE[a][k] * reach, now, from < 0 ? 0 : Math.abs(k - from) * 45);
      p.sil.classList.toggle("hi", k === (a < 0 ? 2 : a));
    });
    read.textContent = a < 0 ? "rest" : ((Z[a] + clamp(POSE[a][a] * reach, 0, 40) + BLOCKS[a].h) * STOREY).toFixed(1) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "adobehouse",
  means: "A stepped adobe house: the clay block under the pointer lifts with the ones above, opening the house by storeys.",
  rules: [1, 3, 5, 9],
  range: [0.5, 0.9, 1],
  tour: [[194, 84], [243, 191], [216, 231], null],
  mount,
});
