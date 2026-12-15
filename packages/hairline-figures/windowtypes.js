/**
 * Arched window: a round-headed window in a stone surround, voussoirs round
 * the arch and a keystone at its crown, standing on a sill over an apron
 * wall, with a planted flower box on the sill's face. Two casement sashes
 * hang on the jambs. The pointer swings them: the one on its side opens
 * further, the other follows. At rest one stands ajar, bright. The slider is
 * how wide they go.
 *
 * The pattern: a continuous angle per sash, on springs; the hit is the
 * pointer's place on screen, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 23, ZS = 78, Z0 = 34, BAND = 11, D = 13, T = 1.6, REST = [8, 21];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-44, -5, -4], [44, -5, -4], [44, D + 26, -4], [-44, D + 26, -4], [0, 0, ZS + R + BAND + 5]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // ground slab, apron wall, then the surround as one arched solid
  box(-44, -5, 44, D + 26, -4, 0, 5, 1.3);
  const apron = box(-38, 0, 38, D, 0, 28);
  mk("path", { class: "nf lo", d: seg(P(-38, D, 14), P(-16, D, 14)) + seg(P(22, D, 14), P(38, D, 14)) + seg(P(-28, D, 0), P(-28, D, 14)) + seg(P(30, D, 0), P(30, D, 14)) }, apron.g);
  const arch = (r, zb, y, n = 28) => { const q = [P(-r, y, zb)]; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); q.push(P(r * Math.cos(a), y, ZS + r * Math.sin(a))); } q.push(P(r, y, zb)); return q; };
  mk("path", { class: "sil", d: poly(hull(arch(R + BAND, Z0, 0).concat(arch(R + BAND, Z0, D)))) }, g);
  mk("path", { class: "nf lo", d: open(arch(R + BAND - 0.8, Z0, D)) }, g);
  let joints = "";
  for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8 + (i === 4 ? NaN : 0); if (a === a) joints += seg(P(R * Math.cos(a), D, ZS + R * Math.sin(a)), P((R + BAND - 1) * Math.cos(a), D, ZS + (R + BAND - 1) * Math.sin(a))); }
  for (const z of [49, 63]) joints += seg(P(-R - BAND + 1, D, z), P(-R, D, z)) + seg(P(R, D, z), P(R + BAND - 1, D, z));
  mk("path", { class: "nf lo", d: joints }, g);
  // the keystone, standing proud of the arch
  const key = (y) => [P(-3.4, y, ZS + R - 1.5), P(-5.6, y, ZS + R + BAND + 3), P(5.6, y, ZS + R + BAND + 3), P(3.4, y, ZS + R - 1.5)];
  mk("path", { class: "", d: poly(hull(key(D).concat(key(D + 2.5)))) }, g);
  mk("path", { class: "nf lo", d: open([...key(D + 2.5).slice(1, 3), key(D + 2.5)[3]]) }, g);

  // the opening, with the reveal seen on its left jamb, its arch and its sill
  const hole = arch(R, Z0, D), back = arch(R, Z0, 3);
  mk("path", { class: "", d: poly(hole) }, g);
  const inside = ([x, y]) => { let c = false; for (let i = 0, j = hole.length - 1; i < hole.length; j = i++) { const [a, b] = hole[i], [d, e] = hole[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
  const edge = []; for (const q of back.slice(0, -1)) if (inside(q)) edge.push(q);
  const bl = back[0], far = P(R, 3, Z0), n = 60; let last = bl;
  for (let i = 1; i <= n; i++) { const q = [lerp(bl[0], far[0], i / n), lerp(bl[1], far[1], i / n)]; if (inside(q)) last = q; }
  mk("path", { class: "nf lo", d: open(edge) + seg(bl, last) + seg(hole[0], bl) }, g);

  // sill, flower box and its planting
  box(-38, -1, 38, D + 4, 28, Z0 - 1, 1.2, 0.9);
  box(-30, D + 1, 30, D + 13, 12, 24, 1.6, 1);
  const bloom = (x, y, z, r) => { const [cx, cy] = P(x, y, z), q = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, rr = r * (1 + 0.16 * Math.cos(5 * a + x)); q.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } return poly(q); };
  for (let i = 0; i < 7; i++) {
    const x = -25.5 + i * 8.5, y = D + 7 + (i % 2 ? 3 : -1), z = i % 2 ? 24 : 28, r = i % 2 ? 8 : 9, [cx, cy] = P(x, y, z);
    mk("path", { class: "", d: bloom(x, y, z, r) }, g);
    mk("path", { class: "nf lo", d: poly(Array.from({ length: 14 }, (_, j) => [cx + 2.4 * Math.cos(j * 0.4488), cy + 2.4 * Math.sin(j * 0.4488)])) }, g);
  }

  // a sash: a quarter-arched leaf on its jamb, u from the hinge, swung out by t
  const top = (u) => ZS + Math.sqrt(Math.max(0, (R - 0.6) ** 2 - (R - u) ** 2));
  const leaf = (m) => { const q = [[0.6 + m, Z0 + 0.6 + m]]; for (let i = 0; i <= 14; i++) { const a = (Math.PI / 2) * (i / 14), rr = R - 0.6 - m; q.push([Math.min(R - rr * Math.cos(a), R - m), ZS + rr * Math.sin(a)]); } q.push([R - m - 0.1, Z0 + 0.6 + m]); return q; };
  const outer = leaf(0), pane = leaf(3);
  const sashes = [1, -1].map((dir, k) => {
    const grp = mk("g", {}, g);
    return { k, dir, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), a: spring(REST[k]), last: NaN };
  });
  function draw(s) {
    if (s.a.x === s.last) return;
    s.last = s.a.x;
    const c = Math.cos(rad(s.a.x)), n = Math.sin(rad(s.a.x));
    const at = (u, z, o = 0) => P(s.dir * (-R + u * c + o * n), D + u * n - o * c, z);
    // the face toward us: the outside while nearly shut, the inner side once the left leaf swings past
    const o = s.dir > 0 && s.a.x > 45 ? T : 0, f = (list) => list.map(([u, z]) => at(u, z, o));
    s.sil.setAttribute("d", poly(hull(outer.map(([u, z]) => at(u, z)).concat(outer.map(([u, z]) => at(u, z, T))))));
    const mid = 3 + (R - 6) / 2 + 1.5;
    s.cr.setAttribute("d", poly(f(pane)) + [48, 62, ZS].map((z) => seg(at(3, z, o), at(R - 3, z, o))).join("") + seg(at(mid, Z0 + 3.6, o), at(mid, top(mid) - 3.4, o)));
  }

  const B = register(stage, (dt) => { let m = false; for (const s of sashes) { if (stepS(s.a, dt)) m = true; draw(s); } return m; });
  bag.add(B.unregister);

  // the hit: screen x across the resting figure picks the side, and how far out sets the angle
  const [L] = P(-R - BAND, D, 60), [Q] = P(R + BAND, D, 60);
  function aim(p) {
    const on = p && p[0] > L - 30 && p[0] < Q + 40 && p[1] > 10 && p[1] < 290;
    const u = on ? clamp((p[0] - L) / (Q - L), 0, 1) : 0;
    const t = on ? [lerp(112, 78, u), lerp(70, 118, u)].map((v) => v * reach) : REST;
    const pick = on && u < 0.5 ? 0 : 1;
    sashes.forEach((s, k) => { s.a.t = t[k]; s.sil.classList.toggle("hi", k === pick); });
    read.textContent = on ? Math.round(t[pick]) + "°" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "windowtypes",
  means: "A round-headed window over a flower box: its two sashes swing out, the one on the pointer's side opening wider.",
  rules: [1, 3, 5, 8],
  range: [0.75, 0.95, 1],
  tour: [[177, 122], [214, 145], [246, 156], null],
  mount,
});
