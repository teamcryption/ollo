/**
 * Fishing harbour: a quay curving round a basin, an ice house with its chute
 * in the corner, net piles and fish boxes along the edge, and three fishing
 * boats on the water. The pointer is a swell: the boats ride up on it, the
 * nearest one highest and bright, with the rings spreading round it. At rest
 * a low swell lifts the boat in the middle. The slider is how high it runs.
 *
 * The pattern: a field answering with falloff (terrain), on springs.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 134, Y = 122, H = 9;
const arc = (cx, cy, r, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
// the quay's open edge, from the far right corner round the basin to the far left one; d steps it inward
const edge = (d) => [...arc(X - 4, 4, 4 - d, -45, 0), ...arc(X - 4, 24, 4 - d, 0, 90), ...arc(72, 70, 42 + d, -90, -180, 22), ...arc(26, Y - 4, 4 - d, 0, 90), ...arc(4, Y - 4, 4 - d, 90, 135)];
const inBasin = (x, y) => x < X - 3 && y < Y - 3 && x > 32 && y > 30 && (x > 72 || y > 70 || Math.hypot(x - 72, y - 70) < 40);
const BOATS = [[43, 92, 90, 23, 8.5], [106, 42, 0, 23, 8.5], [92, 86, -42, 29, 10.5]];
const REST = [94, 84];
// the swell's height at a distance from its crest: the rings and the boats share it
const bell = (d) => Math.exp(-((d / 34) ** 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 50], [0, Y, -5], [X, 0, -5], [X, Y, -5]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));

  // the water, the swell's rings, then the quay: its wall, its top and the crease
  box(0, 0, X, Y, -5, 0, 4, 1.6);
  const swell = line("", "nf");
  const E = edge(0);
  line(poly(at(E, H).concat(at(E, 0).reverse())), "sil");
  line(poly(at(E.concat(arc(4, 4, 4, 180, 270)), H)), "sil");
  line(open(at(edge(1.8), H)));
  for (const [x, y] of [[60, 24], [84, 23], [108, 23], [25, 62], [25, 84], [25, 106]]) box(x - 1.6, y - 1.6, x + 1.6, y + 1.6, H, H + 4, 1.6, 0.6);

  // the ice house: gabled, louvred, a hoist tower through its roof
  const gable = (x0, y0, x1, y1, z0, e, h, o) => {
    const m = (x0 + x1) / 2;
    line(poly(hull([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(([x, y]) => [P(x, y, z0), P(x, y, e)]).concat([P(m, y0, e + h), P(m, y1, e + h)]))), "sil");
    line(poly([P(m, y0 - o, e + h + 1), P(x1 + o, y0 - o, e - 1), P(x1 + o, y1 + o, e - 1), P(m, y1 + o, e + h + 1)]), "sil");
    line(poly([P(m, y1 + o, e + h + 1), P(x1 + o, y1 + o, e - 1), P(x1 + o, y1 + o, e - 2.6), P(m, y1 + o, e + h - 0.8), P(x0 - o, y1 + o, e - 2.6), P(x0 - o, y1 + o, e - 1)]), "sil");
  };
  gable(5, 5, 33, 29, H, 29, 12, 1.5);
  line([0, 1, 2].map((i) => seg(P(32 - i * 5, 6, 29.4 + i * 4), P(32 - i * 5, 27, 29.4 + i * 4))).join("")); 
  line(poly([P(13, 29, H), P(25, 29, H), P(25, 29, 23), P(13, 29, 23)]), "");
  line([12, 15, 18].map((z) => seg(P(14.5, 29, z), P(23.5, 29, z))).join(""));
  line([16, 19, 22].map((z) => seg(P(33, 10, z), P(33, 22, z))).join(""));
  // net piles, meshed, and a stack of fish boxes
  const pile = (cx, cy, r, h) => {
    const lv = [0, 0.25, 0.5, 0.72, 0.9, 1].map((t) => [r * Math.sqrt(1 - t * t * 0.96), H + h * t]);
    const s = solid(g), pt = (k, a) => { const [q, z] = lv[k]; return P(cx + q * Math.cos(a), cy + q * Math.sin(a), z); };
    put(s, { sil: poly(hull(lv.flatMap(([q, z]) => circ(q, 24).map((c) => P(cx + c.u, cy + c.v, z))))), crease: "" });
    let d = "";
    for (let i = -4; i <= 4; i++) for (const w of [1, -1]) d += open(lv.map((_, k) => pt(k, Math.PI / 4 + i * 0.36 + w * k * 0.17)).slice(0, 5));
    s.cr.setAttribute("d", d);
  };
  pile(62, 11, 9, 11); pile(88, 12, 8, 9); pile(13, 58, 9.5, 11);
  for (let k = 0; k < 3; k++) box(106, 6, 122, 17, H + k * 4, H + k * 4 + 3.6, 1, 1);
  for (let k = 0; k < 2; k++) box(6, 84, 17, 100, H + k * 4, H + k * 4 + 3.6, 1, 1);

  // a boat, riding whole on z
  const boats = BOATS.map(([cx, cy, deg, L, W]) => {
    const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const pt = (a, b, z) => P(cx + a * c - b * s, cy + a * s + b * c, z);
    const prof = []; for (let i = 0; i <= 14; i++) { const u = -1 + (i / 14) * 2; prof.push([u * L, W * (u < 0 ? 1 - 0.22 * u * u : Math.sqrt(Math.max(0, 1 - u * u * u)))]); }
    const plan = prof.concat(prof.slice(0, -1).reverse().map(([a, b]) => [a, -b]));
    const sheer = (a) => 6 + 5 * Math.max(0, a / L) ** 2;
    const b = { cx, cy, g: solid(g), sp: spring(0), last: NaN };
    b.deck = mk("path", { class: "nf" }, b.g.g); b.rig0 = mk("path", { class: "nf sil" }, b.g.g);
    b.house = mk("path", { class: "sil" }, b.g.g); b.roof = mk("path", { class: "sil" }, b.g.g); b.win = mk("path", { class: "nf lo" }, b.g.g);
    const q = (a0, a1, w, z) => rrect(a0, -w, a1, w, 1, 3).map((r) => pt(r.u, r.v, z));
    const sees = (na, nb) => na * c - nb * s + na * s + nb * c > 0.05;
    b.draw = (z) => {
      if (Math.abs(z - b.last) < 0.01) return;
      b.last = z;
      const top = plan.map(([a, w]) => pt(a, w, z + sheer(a)));
      b.g.sil.setAttribute("d", poly(hull(plan.map(([a, w]) => pt(a * 0.86, w * 0.8, z)).concat(top))));
      b.g.cr.setAttribute("d", open((sees(0, 1) ? prof : prof.map(([a, w]) => [a, -w])).map(([a, w]) => pt(a * 0.97, w * 0.97, z + sheer(a) - 2.4))));
      b.deck.setAttribute("d", poly(plan.map(([a, w]) => pt(a * 0.9, w * 0.8, z + sheer(a)))) + poly(q(L * 0.28, L * 0.58, W * 0.36, z + 7)));
      const h0 = -L * 0.5, h1 = L * 0.12, w = W * 0.55, zt = z + 18;
      b.rig0.setAttribute("d", seg(pt(-L * 0.62, 0, z + 6), pt(-L * 0.62, 0, z + 36)) + seg(pt(-L * 0.62, 0, z + 33), pt(L * 0.94, 0, z + 11)) + seg(pt(-L * 0.62, 0, z + 20), pt(-L * 1.05, 0, z + 29)) + seg(pt(-L * 1.05, 0, z + 29), pt(-L * 0.62, 0, z + 35)));
      b.house.setAttribute("d", poly(hull(q(h0, h1, w, z + 6).concat(q(h0, h1, w, zt)))));
      b.roof.setAttribute("d", poly(hull(q(h0 - 1.6, h1 + 2, w + 1.4, zt).concat(q(h0 - 1.6, h1 + 2, w + 1.4, zt + 1.8)))));
      const v = sees(0, 1) ? w : -w, e = sees(1, 0) ? h1 : h0, f = (A, B) => poly([A(zt - 2), B(zt - 2), B(zt - 6.5), A(zt - 6.5)]);
      const wide = (h1 - h0 - 3) / 2;
      let d = ""; for (let i = 0; i < 2; i++) d += f((y) => pt(h0 + 1.2 + i * (wide + 0.6), v, y), (y) => pt(h0 + 1.2 + i * (wide + 0.6) + wide, v, y));
      if (deg >= 0) d += f((y) => pt(e, -w + 1.2, y), (y) => pt(e, w - 1.2, y));
      b.win.setAttribute("d", d);
    };
    return b;
  });

  const px = spring(REST[0]), py = spring(REST[1]), ph = spring(3);
  let was = "";
  function ripples(x, y, h) {
    const key = x.toFixed(1) + "," + y.toFixed(1) + "," + h.toFixed(1);
    if (key === was) return;
    was = key;
    let d = "";
    for (const r of [8, 16, 24, 32, 41, 52]) {
      let o = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2, u = x + r * Math.cos(a), v = y + r * Math.sin(a);
        if (inBasin(u, v)) o.push(P(u, v, h * bell(r))); else { if (o.length > 2) d += open(o); o = []; }
      }
      if (o.length > 2) d += open(o);
    }
    swell.setAttribute("d", d);
  }
  const B = register(stage, (dt) => {
    let m = stepS(px, dt); m = stepS(py, dt) || m; m = stepS(ph, dt) || m;
    for (const b of boats) { m = stepS(b.sp, dt) || m; b.draw(b.sp.x); }
    ripples(px.x, py.x, ph.x);
    return m;
  });
  bag.add(B.unregister);
  function aim(x, y, k, rest) {
    px.t = x; py.t = y; ph.t = k;
    let best = 0, bd = Infinity;
    boats.forEach((b, i) => { const d = Math.hypot(b.cx - x, b.cy - y); b.sp.t = k * bell(d); if (d < bd) { bd = d; best = i; } });
    boats.forEach((b, i) => b.g.sil.classList.toggle("hi", i === best));
    read.textContent = rest ? "rest" : Math.round(boats[best].sp.t * 8) + " cm";
    B.wake();
  }
  const leave = () => aim(REST[0], REST[1], 3, true);
  bag.add(pointer(stage, { move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 6); aim(clamp(x, 36, X - 6), clamp(y, 34, Y - 6), amp, false); }, leave }));
  leave();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "fishingharbour",
  means: "A curved quay with an ice house, net piles and three boats: the pointer is a swell, and the nearest boat rides highest on it.",
  rules: [1, 3, 4, 6],
  range: [8, 16, 22],
  tour: [[135, 180], [255, 170], [205, 220], null],
  mount,
});
