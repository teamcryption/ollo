/**
 * Sports hall: a long hall under an arched roof of five ribbed shells, its
 * near end open on an indoor court with two hoops, and a bank of stands along
 * the far side. The pointer along the hall sets where the roof ends: the
 * shells slide back one over another, spread evenly, and the court comes into
 * the open. At rest the roof stands over two thirds of it, its leading
 * arch bright. The slider is how far back the shells can stack.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen x along the hall's resting near side.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, ringAt, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, D = 74, N = 5, SEG = 25, ZS = 13, RISE = 31, REST = 76, STEPS = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[-7, -6, 0], [L + 8, -6, 0], [L + 8, D + 7, -4], [-7, D + 7, -4], [0, D / 2 - 8, ZS + RISE + 4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (par, pts, cls = "sil", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (par, list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  // a point of the roof's arch: t from 0 at the near springing to 1 at the far one, grown by e
  const arch = (x, t, e) => { const q = t * Math.PI; return P(x, D / 2 + (D / 2 + e) * Math.cos(q), ZS + (RISE + e) * Math.sin(q)); };

  box(g, -7, -6, L + 8, D + 7, -4, 0, 7, 1.8);
  // the far end wall with its tall panes, and the far side wall
  const wall = [P(0, D, 0), ...Array.from({ length: STEPS + 1 }, (_, i) => arch(0, i / STEPS, 0)), P(0, 0, 0)];
  mk("path", { class: "sil", d: poly(wall) }, g);
  lines(g, [14, 25.5, 37, 48.5, 60].map((y) => [[0, y, 18], [0, y, ZS + RISE * Math.sqrt(1 - Math.pow((y - D / 2) / (D / 2), 2)) - 4]]));
  box(g, 0, -1.6, L, 0, 0, ZS, 0.5, 0.5);
  // the stands: four steps along the far side, cut by two aisles
  for (let k = 0; k < 4; k++) box(g, 4, k * 4.6, L - 4, (k + 1) * 4.6, 0, 11 - k * 2.8, 0.5, 0.6);
  lines(g, [40, 44, 76, 80].flatMap((x) => [0, 1, 2, 3].map((k) => [[x, (k + 1) * 4.6, 11 - k * 2.8], [x, (k + 1) * 4.6, k < 3 ? 8.2 - k * 2.8 : 0]])));

  // the court: its border, halfway line, centre circle, keys and arcs
  const y0 = 24, y1 = 68, ym = (y0 + y1) / 2, x0 = 8, x1 = L - 8, xm = L / 2;
  const ring = (x, y, r, a0, a1) => Array.from({ length: 33 }, (_, i) => { const q = lerp(a0, a1, i / 32); return P(x + r * Math.cos(q), y + r * Math.sin(q), 0); });
  mk("path", { class: "nf", d: poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => P(x, y, 0))) }, g);
  const H = Math.PI / 2;
  mk("path", { class: "nf lo", d: [
    seg(P(xm, y0, 0), P(xm, y1, 0)), poly(ring(xm, ym, 7.5, 0, Math.PI * 2)),
    ...[[x0, 1], [x1, -1]].map(([x, s]) => open([P(x, ym - 7, 0), P(x + s * 18, ym - 7, 0), P(x + s * 18, ym + 7, 0), P(x, ym + 7, 0)]) + open(ring(x + s * 18, ym, 7, -H, s > 0 ? H : -3 * H)) + open([P(x, ym - 18, 0), ...ring(x + s * 8, ym, 18, -H, s > 0 ? H : -3 * H), P(x, ym + 18, 0)])),
  ].join("") }, g);
  // the hoops: a post, a board and a ring
  const hoop = (x, s) => {
    const post = () => lines(g, [[[x - s * 2, ym, 0], [x - s * 2, ym, 17]], [[x - s * 2, ym, 17], [x + s * 4, ym, 17]]], "nf");
    const rim = () => mk("path", { class: "nf", d: poly(ringAt(P, circ(2.5, 20).map((q) => ({ ...q, u: q.u + x + s * 7, v: q.v + ym })), 15)) }, g);
    if (s < 0) rim(); else post();
    face(g, [[x + s * 4, ym - 6, 13.5], [x + s * 4, ym + 6, 13.5], [x + s * 4, ym + 6, 22.5], [x + s * 4, ym - 6, 22.5]], "sil", 0.8);
    if (s > 0) { face(g, [[x + 4, ym - 2, 15], [x + 4, ym + 2, 15], [x + 4, ym + 2, 18.5], [x + 4, ym - 2, 18.5]], "nf lo", 0.4); rim(); } else post();
  };
  hoop(x0, 1); hoop(x1, -1);

  // the near side: a low wall the shells run along
  box(g, 0, D, L, D + 2.4, 0, ZS, 0.6, 0.6);
  lines(g, Array.from({ length: 11 }, (_, i) => 10 + i * 10).map((x) => [[x, D + 2.4, 1.5], [x, D + 2.4, ZS - 2]]));

  // the shells, the far one first; each nearer one rides a little larger over the last
  let top = 0;
  for (let i = 0, m = 1e9; i <= 200; i++) { const y = arch(0, i / 200, 0), v = y[1] - y[0] * 0.5; if (v < m) { m = v; top = i / 200; } }
  const shells = Array.from({ length: N }, (_, k) => {
    const par = mk("g", {}, g);
    return { k, e: 1 + k * 0.7, skin: mk("path", { class: "sil" }, par), rib: mk("path", { class: "nf lo" }, par), band: mk("path", { class: "sil" }, par) };
  });
  const lead = spring(REST);
  let last = NaN;
  const span = (x, t0, t1, e) => Array.from({ length: STEPS + 1 }, (_, i) => arch(x, lerp(t0, t1, i / STEPS), e));
  function draw(x) {
    for (const s of shells) {
      const b = lerp(SEG, x, s.k / (N - 1)), a = b - SEG;
      s.skin.setAttribute("d", poly([...span(a, 0, top, s.e), ...span(b, 0, top, s.e).reverse()]));
      s.rib.setAttribute("d", [0.16, 0.32, 0.48].map((t) => seg(arch(a + 1, t, s.e), arch(b - 1, t, s.e))).join("") + open(span(a + SEG / 2, 0.01, top, s.e)));
      s.band.setAttribute("d", poly([...span(b, 0, 1, s.e), ...span(b, 0, 1, s.e - (s.k === N - 1 ? 2.6 : 1.4)).reverse()]));
    }
  }

  const B = register(stage, (dt) => {
    const m = stepS(lead, dt);
    if (lead.x !== last) { last = lead.x; draw(last); }
    return m;
  });
  bag.add(B.unregister);
  const pa = P(0, D, 6)[0], pb = P(L, D, 6)[0];
  function aim(p) {
    const on = p && p[0] > pa - 24 && p[0] < pb + 110 && p[1] > 16 && p[1] < 310;
    const u = on ? clamp((p[0] - pa) / (pb - pa), 0, 1) : 0;
    lead.t = on ? lerp(lerp(60, 28, reach), L - 1, u * u * 0.96) : REST;
    shells[N - 1].band.classList.add("hi");
    read.textContent = on ? Math.round((L - lead.t) / 3) + " m" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "sportshall",
  means: "A sports hall with an arched roof over a court and its stands: the pointer slides the roof's shells back to open the hall.",
  rules: [1, 3, 5, 6],
  range: [0, 0.8, 1],
  tour: [[90, 176], [160, 211], [218, 240], null],
  mount,
});
