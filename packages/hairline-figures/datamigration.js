/**
 * Data migration: an old server and a new one, an arched bridge between their
 * doors, and blocks of data crossing it. The pointer's place along the bridge
 * is the progress: the old server's stack of units sinks into its cabinet,
 * the blocks slide over the arch, and the new server's stack rises. At rest
 * it is a third done and the block at the crown is bright; when the pointer
 * chooses, the units that have arrived are. The slider is how far it may go.
 *
 * The pattern: one continuous number (a spring) that every part reads; the
 * hit is the pointer's place along the bridge's axis, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 44, Z = 128, L = 172, W = 44, BASE = 40, UH = 7, N = 8, STEP = 22, REST = 36;
const arch = (x) => 9 + 13 * Math.sin(Math.PI * clamp((x - A) / (Z - A), 0, 1));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, chosen = false;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[-4, -4, -5], [L + 4, W + 4, -5], [L + 4, -4, -5], [-4, W + 4, -5], [0, 0, 98], [L, 0, 98]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const set = (s, x0, y0, z0, x1, y1, z1, r = 2, b = 1.1) => { const [o, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3)); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const none = (s) => put(s, { sil: "", crease: "" });
  const fY = (y, x0, z0, x1, z1) => poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => P(x, y, z)));
  const disc = (y, x, z, r) => poly(circ(r, 20).map((q) => P(x + q.u, y, z + q.v)));
  set(solid(g), -4, -4, -5, L + 4, W + 4, 0, 5, 1.6);

  // the old server: a heavy cabinet with two round fans, its door to the bridge
  const oldU = Array.from({ length: N }, () => ({ s: null, m: null }));
  set(solid(g), 0, 0, 0, A, W, BASE, 2.5, 1.4);
  mk("path", { class: "nf", d: disc(W, 12, 21, 8) + disc(W, 32, 21, 8) }, g);
  mk("path", { class: "nf lo", d: disc(W, 12, 21, 3) + disc(W, 32, 21, 3) + [5, 34].map((z) => seg(P(5, W, z), P(A - 5, W, z))).join("") }, g);
  mk("path", { class: "", d: poly([[8, 9], [36, 9], [36, 33], [8, 33]].map(([y, z]) => P(A, y, z))) }, g);
  for (const u of oldU) { u.s = solid(g); u.m = mk("path", { class: "nf lo" }, g); }
  oldU.reverse();

  // the bridge: the arch's top and its near side, opaque
  const xs = Array.from({ length: 25 }, (_, i) => A + (i * (Z - A)) / 24);
  mk("path", { class: "sil", d: poly(xs.map((x) => P(x, 7, arch(x))).concat([...xs].reverse().map((x) => P(x, 37, arch(x))))) }, g);
  mk("path", { class: "sil", d: poly(xs.map((x) => P(x, 37, arch(x))).concat([...xs].reverse().map((x) => P(x, 37, Math.max(0, arch(x) - 9) * 0.94)))) }, g);
  mk("path", { class: "nf lo", d: "M" + xs.map((x) => P(x, 10, arch(x)).join(" ")).join("L") + "M" + xs.map((x) => P(x, 34, arch(x)).join(" ")).join("L") }, g);
  const blocks = Array.from({ length: 5 }, () => solid(g));

  // the new server: a slim cabinet, rows of slots and small lights
  set(solid(g), Z, 0, 0, L, W, BASE, 5, 1.4);
  mk("path", { class: "nf lo", d: [9, 17, 25, 33].map((z) => seg(P(Z + 6, W, z), P(Z + 26, W, z)) + disc(W, Z + 33, z, 1.2) + disc(W, Z + 38, z, 1.2)).join("") + [9, 17, 25, 33].map((z) => seg(P(L, 8, z), P(L, W - 8, z))).join("") }, g);
  const newU = Array.from({ length: N }, () => ({ s: solid(g), m: mk("path", { class: "nf lo" }, g) })).reverse();

  // a stack rising out of a cabinet's top: unit 0 is the highest, each cut at the lid
  function stack(us, q, x, inset, r, dots) {
    us.forEach((u, j) => {
      const top = BASE + (q - j) * UH, lo = Math.max(BASE, top - UH);
      if (top - lo < 0.8) { none(u.s); u.m.setAttribute("d", ""); return; }
      set(u.s, x + inset, inset, lo, x + A - inset, W - inset, top, r, 1.2);
      u.m.setAttribute("d", top - lo < 5 ? "" : dots ? disc(W - inset, x + A - inset - 6, top - 3.5, 1.1) + seg(P(x + inset + 5, W - inset, top - 3.5), P(x + 24, W - inset, top - 3.5)) : [0, 1, 2].map((k) => fY(W - inset, x + inset + 4 + k * 11, top - 5, x + inset + 11 + k * 11, top - 2)).join(""));
    });
  }
  const sp = spring(REST);
  let last = NaN, lit = "";
  function draw(v) {
    const p = v / 100;
    if (p !== last) {
      last = p;
      stack(oldU, N * (1 - p), 0, 2, 1.5, false);
      stack(newU, N * p, Z, 3, 4, true);
      const span = STEP * 5, off = (p * N * STEP) % span;
      blocks.forEach((s, i) => { s.u = A - 18 + ((i * STEP + off) % span); });
      blocks.sort((a, b) => a.u - b.u);
      blocks.forEach((s) => {
        // the paths are dealt in order along the bridge, so the paint order holds
        const x0 = Math.max(A, s.u), x1 = Math.min(Z, s.u + 15);
        anchor.before(s.g);
        if (x1 - x0 < 1) return none(s);
        const z0 = arch(x0), z1 = arch(x1), b = rings(x0, 14.5, x1, 29.5, 1.4, Math.min(1, (x1 - x0) * 0.3));
        const z = (u) => z0 + ((z1 - z0) * (u - x0)) / (x1 - x0), pt = (q, h) => P(q.u, q.v, z(q.u) + h);
        put(s, { sil: poly(hull(b[0].map((q) => pt(q, 0)).concat(b[0].map((q) => pt(q, 14))))), crease: "M" + run(b[1], front).map((q) => pt(q, 14).join(" ")).join("L") });
      });
    }
    const mid = blocks.reduce((a, b) => (Math.abs(a.u + 7 - 86) < Math.abs(b.u + 7 - 86) ? a : b)), got = chosen && p > 0.06, key = got + "," + mid.id;
    if (key === lit) return;
    lit = key;
    for (const s of blocks) s.sil.classList.toggle("hi", !got && s === mid);
    for (const u of newU) u.s.sil.classList.toggle("hi", got);
  }
  blocks.forEach((s, i) => { s.id = i; });
  const anchor = mk("g", {}, g);
  blocks.at(-1).g.after(anchor);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function leave() { chosen = false; sp.t = REST; read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const [x] = unproj(C, px, py, 22);
    chosen = true;
    sp.t = clamp((x - 24) / 1.24, 0, reach);
    read.textContent = Math.round(sp.t) + "%";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "datamigration",
  means: "Data moving house: blocks cross the bridge from the old server to the new, one stack sinking as the other rises.",
  rules: [1, 3, 4, 8],
  range: [60, 90, 100],
  tour: [[150, 130], [215, 180], [300, 200], null],
  mount,
});
