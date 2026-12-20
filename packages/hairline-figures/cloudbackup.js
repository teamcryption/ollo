/**
 * Cloud backup: an open laptop at the foot of a stair, a cloud standing on
 * its top landing, and five files in a file between them. The pointer is how
 * far the backup has got: along the stair from the laptop to the cloud, the
 * files hop up step by step after the first and go into the cloud. At rest
 * the backup is part way, its leading file bright. The slider is how quickly
 * the files follow (a stiffer or softer spring).
 *
 * The pattern: a continuous position (terrain's spring) read off the line
 * from the laptop to the cloud, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEPS = 5, RUN = 13, RISE = 8, X0 = 8, X1 = 32, Y0 = 30, YL = Y0 + STEPS * RUN, DECK = 5, REST = 4;
const FRONT = 24, END = 6, XM = (X0 + X1) / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();

  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-8, 146, 0], [46, 146, 0], [46, -2, 0], [XM, 10, STEPS * RISE + 44], [-14, 12, 60]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const top = STEPS * RISE;

  box(g, -8, -4, 46, 146, -4, 0, 8, 2);
  box(g, X0 - 6, 0, X1 + 6, Y0, 0, top, 2, 1.2);
  const back = mk("g", {}, g);

  // the cloud: round lobes run through from back to front, only their outline drawn
  const cloud = mk("g", {}, g), lobes = [[4, 10, 10], [17, 19, 15], [33, 12, 12]], cz = top;
  const ring = (u, v, r, y) => circ(r, 48).map((q) => P(X0 - 7 + u + q.u + 1, y, cz + v + q.v));
  const foot = (e, y) => [...ring(4, 10, 10 - e, y), ...ring(33, 12, 12 - e, y)].concat([P(X0 - 2, y, cz + e), P(X1 + 4, y, cz + e)]);
  const faceAt = (e, y) => [hull(foot(e, y)), ...lobes.map(([u, v, r]) => ring(u, v, r - e, y))];
  const rims = faceAt(0, 8).map((p, i) => mk("path", { class: "sil", d: poly(hull(p.concat(faceAt(0, FRONT)[i]))) }, cloud));
  faceAt(0.3, 8).forEach((p, i) => mk("path", { class: "fo", d: poly(hull(p.concat(faceAt(0.3, FRONT)[i]))) }, cloud));
  faceAt(1.6, FRONT).forEach((p) => mk("path", { class: "lo", d: poly(p) }, cloud));
  faceAt(2, FRONT).forEach((p) => mk("path", { class: "fo", d: poly(p) }, cloud));

  // the stair, from the landing down to the laptop
  for (let i = STEPS - 1; i >= 0; i--) box(g, X0 - 2, YL - (i + 1) * RUN, X1 + 2, YL - i * RUN, 0, (i + 1) * RISE - 3, 1.2, 1);

  // the laptop: its screen stands along the far edge, the deck runs beside it
  const LY0 = YL + 3, LY1 = 142;
  const lid = (dx, e) => fillet([[LY0 + e, DECK + e], [LY1 - e, DECK + e], [LY1 - e, DECK + 33 - e], [LY0 + e, DECK + 33 - e]].map(([y, z]) => P(2 - (z - DECK) * 0.22 + dx, y, z)), [1, 1, 5, 5], 5);
  mk("path", { class: "sil", d: poly(hull(lid(0, 0).concat(lid(-2.4, 0)))) }, g);
  mk("path", { class: "nf lo", d: poly(lid(0, 2.2)) }, g);
  box(g, 0, LY0, 40, LY1, 0, DECK, 4, 1.4);
  mk("path", { class: "nf lo", d: poly(fillet([P(34, LY0 + 13, DECK), P(38, LY0 + 13, DECK), P(38, LY1 - 13, DECK), P(34, LY1 - 13, DECK)], [2, 2, 2, 2])) }, g);

  const frontG = mk("g", {}, g);
  const files = [];
  for (let i = N - 1; i >= 0; i--) {
    const grp = mk("g", {}, frontG);
    files[i] = { grp, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), last: NaN, in: false };
  }
  for (const f of files) frontG.prepend(f.grp);
  for (const f of files) frontG.append(f.grp);

  // where a file stands after u steps: queueing on the deck, hopping the stair, into the cloud
  function at(u) {
    if (u <= 0) return [YL + 9 - u * 9, DECK];
    const n = Math.floor(u), t = u - n, z = (k) => (k <= 0 ? DECK : k > STEPS ? top : k * RISE - 3), s = t * t * (3 - 2 * t);
    const y = (k) => (k <= 0 ? YL + 9 : YL - (k - 0.5) * RUN);
    return [y(n) + (y(n + 1) - y(n)) * s, z(n) + (z(n + 1) - z(n)) * s + Math.sin(Math.PI * t) * 5];
  }
  const W = 10, H = 21;
  function draw(f, u) {
    if (u === f.last) return;
    f.last = u;
    const [y, z] = at(u), gone = y < FRONT + 2;
    if (gone !== f.in) { f.in = gone; (gone ? back : frontG)[gone ? "append" : "prepend"](f.grp); if (!gone) files.forEach((q) => { if (!q.in) frontG.append(q.grp); }); }
    const sh = (yy) => fillet([[-W, 0], [W, 0], [W, H - 7], [W - 7, H], [-W, H]].map(([x, h]) => P(XM + x, yy, z + h)), [1.5, 1.5, 1, 1, 2.5], 4);
    const q = (x, h) => P(XM + x, y + 2, z + h);
    f.sil.setAttribute("d", poly(hull(sh(y + 2).concat(sh(y - 2)))));
    f.cr.setAttribute("d", open([q(W - 7, H - 0.6), q(W - 7, H - 7), q(W - 0.6, H - 7)]) + seg(q(-5.5, 9.5), q(5.5, 9.5)) + seg(q(-5.5, 5.5), q(5.5, 5.5)));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let on = false;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    files.forEach((f, i) => draw(f, Math.min(END + 1, sp.x - i)));
    return m;
  });
  bag.add(B.unregister);

  const a = P(XM, 130, DECK), b = P(XM, FRONT, top + 10), L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  function aim(p) {
    let t = 0;
    on = false;
    if (p) {
      const dx = p[0] - a[0], dy = p[1] - a[1], off = Math.abs(dx * (b[1] - a[1]) - dy * (b[0] - a[0])) / Math.sqrt(L2);
      t = clamp((dx * (b[0] - a[0]) + dy * (b[1] - a[1])) / L2, 0, 1);
      on = off < 85 && p[0] > 30 && p[0] < 370;
    }
    // the pointer sets how many files are in: whole steps, so every file stands on a tread
    const full = END + 1 + N - 1;
    sp.t = on ? Math.round(t * full) : REST;
    files.forEach((f, i) => f.sil.classList.toggle("hi", !on && i === 0));
    rims.forEach((r) => r.classList.toggle("hi", on));
    read.textContent = on ? Math.round((sp.t / full) * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cloudbackup",
  means: "A cloud backup: the files climb the stair from the laptop and go into the cloud as far as the pointer has got along it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[115, 259], [232, 175], [268, 106], null],
  mount,
});
