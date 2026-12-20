/**
 * Botanical garden: a round glasshouse with a ribbed dome between two long
 * vaulted wings, and before it a path, planted beds and a lily pond. The dome
 * is eight glass petals hinged on the drum's rim. The pointer opens them: the
 * farther right it goes, the wider they fold out, and the palm inside rises
 * to the air. The slider is how
 * wide the dome can open.
 *
 * The pattern: a continuous opening (one spring per petal, on an angle).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.5, CX = 72, CY = 34, R = 28, Z = 26, N = 8, REST = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [144, 0, 0], [0, 110, 0], [144, 110, 0], [CX, CY, Z + R * 1.42]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1.2) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  const drum = (x, y, r, z0, z1, b = 1.5) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const line = (pts, cls = "nf lo", to = g) => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, to);

  box(0, 0, 144, 110, 0, 5, 7, 2);
  // a wing: a glass vault along x, its ribs, and the far end's arch
  const arch = (x, b0, b1, y0, y1) => { const m = (y0 + y1) / 2, r = (y1 - y0) / 2, a = []; for (let k = 0; k <= 16; k++) { const t = rad(b0 + (b1 - b0) * k / 16); a.push([x, m + r * Math.cos(t), 13 + 11 * Math.sin(t)]); } return a; };
  function wing(x0, x1, ribs) {
    const y0 = 18, y1 = 50;
    box(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, 5, 8);
    const end = (x) => [[x, y1, 8], ...arch(x, 0, 180, y0, y1), [x, y0, 8]].map((p) => P(...p));
    mk("path", { d: poly(hull(end(x0).concat(end(x1)))), class: "sil" }, g);
    for (let k = 1; k < ribs; k++) line([[x0 + (x1 - x0) * k / ribs, y1, 8], ...arch(x0 + (x1 - x0) * k / ribs, 0, 122, y0, y1)]);
    line([[x0, y1, 13], [x1, y1, 13]]);
    mk("path", { d: poly(end(x1)), class: "nf" }, g);
    const m = (y0 + y1) / 2;
    line([[x1, m - 4.5, 8], [x1, m - 4.5, 18], [x1, m + 4.5, 18], [x1, m + 4.5, 8]]);
    for (const o of [-4.5, 4.5]) line([[x1, m + o, 18], [x1, m + o * 1.3, 22.6]]);
  }
  wing(7, 50, 5);
  drum(CX, CY, R + 2, 5, 8);
  drum(CX, CY, R, 8, Z, 2);
  const rim = (deg, z) => [CX + R * Math.cos(rad(deg)), CY + R * Math.sin(rad(deg)), z];
  for (const a of [106, 122, 138, -15]) line([rim(a, 9.5), rim(a, Z - 3)]);
  wing(97, 137, 5);
  // the porch, and the path from it
  box(CX - 9, CY + R - 7, CX + 9, CY + R + 6, 5, 20, 1.5, 1);
  box(CX - 11, CY + R - 9, CX + 11, CY + R + 8, 20, 23, 1.5, 1);
  const py = CY + R + 6;
  line([[CX - 5.5, py, 5.5], [CX - 5.5, py, 17], [CX + 5.5, py, 17], [CX + 5.5, py, 5.5]], "nf"); line([[CX, py, 5.5], [CX, py, 17]]);
  for (const o of [-8, 8]) line([[CX + o, py + 1, 5], [CX + o, 108, 5]]);
  for (const y of [78, 88, 98]) line([[CX - 8, y, 5], [CX + 8, y, 5]]);
  // beds of clipped bushes to the left, the lily pond to the right
  const bush = (x, y, r, h, z = 8) => { const q = []; for (let k = 0; k <= 5; k++) { const t = rad(k * 18); q.push(...ringAt(P, disc(x, y, r * Math.cos(t), 20), z + h * Math.sin(t))); } mk("path", { d: poly(hull(q)), class: "sil" }, g); };
  box(10, 64, 56, 78, 5, 8, 4, 1.4);
  for (const [x, h] of [[17, 9], [33, 13], [49, 9]]) bush(x, 71, 5.6, h);
  box(10, 88, 56, 102, 5, 8, 4, 1.4);
  for (const x of [17, 27.6, 38.4, 49]) bush(x, 95, 4.4, 6);
  drum(112, 84, 21, 5, 8, 2.5);
  mk("path", { d: poly(ringAt(P, disc(112, 84, 17), 8)), class: "nf" }, g);
  for (const [x, y, r, a] of [[105, 79, 4.6, 40], [119, 82, 3.8, 200], [109, 93, 4, 120]]) mk("path", { d: poly([[x, y], ...Array.from({ length: 19 }, (_, k) => { const t = rad(a + k * 17); return [x + r * Math.cos(t), y + r * Math.sin(t)]; })].map(([u, v]) => P(u, v, 8))) }, g);

  // the dome, hinged on the rim, with the palm in it: far petals, palm, near ones
  const dome = mk("g", {}, g);
  const petals = Array.from({ length: N }, (_, k) => ({ k, m: rad(k * 45 + 22.5), el: mk("path", { class: "sil" }), rib: mk("path", { class: "nf lo" }), a: spring(REST), last: NaN }));
  const near = (p) => Math.cos(p.m) + Math.sin(p.m), palm = mk("g", {}, dome);
  for (const p of [...petals].sort((a, b) => near(a) - near(b))) {
    if (near(p) > 0) dome.append(p.el, p.rib); else palm.before(p.el, p.rib);
  }
  const trunk = mk("path", {}, palm), leaves = Array.from({ length: 9 }, () => mk("path", {}, palm));
  const H0 = R * Math.cos(rad(22.5));
  function petal(p) {
    if (p.a.x === p.last) return false;
    p.last = p.a.x;
    const c = Math.cos(rad(p.a.x)), s = Math.sin(rad(p.a.x)), cm = Math.cos(p.m), sm = Math.sin(p.m);
    const at = (t, o) => { const f = R * Math.cos(t), d = f * Math.cos(o) - H0, l = f * Math.sin(o), z = R * 1.04 * Math.sin(t), r = H0 + d * c + z * s, h = Z + z * c - d * s; return P(CX + r * cm - l * sm, CY + r * sm + l * cm, h); };
    const w = rad(22.5), T = Array.from({ length: 13 }, (_, i) => rad(i * 7.5));
    // shut, a far petal is seen from its back: its outline is the bulge, not its edges
    if (near(p) < 0 && p.a.x < 5) p.el.setAttribute("d", poly(hull(T.flatMap((t) => [-w, -w / 2, 0, w / 2, w].map((o) => at(t, o))))));
    else p.el.setAttribute("d", poly([...T.map((t) => at(t, -w)), ...[...T].reverse().map((t) => at(t, w)), at(0, w / 2), at(0, 0), at(0, -w / 2)]));
    p.rib.setAttribute("d", [32, 60].map((t) => open([-w, -w / 2, 0, w / 2, w].map((o) => at(rad(t), o)))).join(""));
    return true;
  }
  function grow(q) {
    const h = Z + 13 + 16 * q, l = 13 + 13 * q;
    trunk.setAttribute("d", poly([[-2.2, -9], [-1.2, h - Z], [1.2, h - Z], [2.2, -9]].map(([o, z]) => P(CX + o, CY - o, Z + z))));
    leaves.forEach((el, k) => {
      const a = rad([225, 190, 260, 155, 295, 110, 340, 65, 25][k]), top = P(CX, CY, h), mid = P(CX + l * 0.55 * Math.cos(a), CY + l * 0.55 * Math.sin(a), h + 8), tip = P(CX + l * Math.cos(a), CY + l * Math.sin(a), h - 5);
      const arc = (w) => Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [0, 1].map((j) => (1 - t) ** 2 * top[j] + 2 * t * (1 - t) * mid[j] + t * t * tip[j] + (j ? w : w * 0.4) * Math.sin(t * Math.PI)); });
      el.setAttribute("d", poly(arc(-2.6).concat(arc(2.6).reverse())));
    });
  }
  const B = register(stage, (dt) => {
    let moving = false, drew = false;
    for (const p of petals) { if (stepS(p.a, dt)) moving = true; if (petal(p)) drew = true; }
    if (drew) grow(clamp(petals.reduce((s, p) => s + p.a.x, 0) / N / 60, 0, 1));
    return moving;
  });
  bag.add(B.unregister);

  function aim(p) {
    const q = p ? clamp((p[0] - 70) / 170, 0, 1) : 0, a = q * wide;
    // the petals over the porch and the pond open a little less than the rest
    for (const t of petals) { t.a.t = p ? clamp(a * (0.88 - 0.12 * Math.cos(t.m - Math.PI / 4)), 0, 75) : REST; t.el.classList.toggle("hi", t.k === 1); }
    read.textContent = p ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "botanicalgarden",
  means: "A glasshouse with two wings, beds and a lily pond: the pointer folds the dome open and the palm inside rises.",
  rules: [3, 5, 6, 8],
  range: [30, 58, 72],
  tour: [[130, 140], [250, 150], [200, 120], null],
  mount,
});
