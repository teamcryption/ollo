/**
 * Dry dock: a dock basin cut open along its near side, a ship standing on
 * keel blocks inside it, the ribbed gate at its stern and a crane on the dock
 * wall. The pointer's height sets the water: it floods up round the hull, and
 * once deep enough it floats the ship off the blocks. At rest the dock is all
 * but dry, the gate bright. The slider is how deep it floods.
 *
 * The pattern: one level answering where the pointer is (fill).
 */
const {
  Cam, clamp, fit, facing, fillet, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 172, D = 78, T = 12, FZ = 6, WZ = 54, KEEL = 9, DRAFT = 14, REST = 2.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[0, 0, WZ], [L, D, 0], [L, 0, 0], [0, D, 0], [60, 0, WZ + 48]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo", par = g) => mk("path", { d, class: cls }, par);
  box(g, 0, 0, L, D, 0, FZ, 2, 1.5);
  // long wall with its altar steps, a ladder and the quay crane
  box(g, 0, 0, L, T, FZ, WZ, 1.5, 1.5);
  line([20, 33].map((z) => seg(P(T, T, z), P(L, T, z))).join(""));
  line(seg(P(148, T, FZ), P(148, T, WZ)) + seg(P(154, T, FZ), P(154, T, WZ)) + [12, 18, 24, 30, 36, 42, 48].map((z) => seg(P(148, T, z), P(154, T, z))).join(""));
  box(g, 88, 2, 100, 10, WZ, WZ + 5); box(g, 91, 3, 97, 9, WZ + 5, WZ + 30, 1, 0.8);
  // the gate: a ribbed caisson across the far end
  const gate = box(g, 2, T, T, D, FZ, WZ - 4, 1, 1.2);
  line([0.2, 0.4, 0.6, 0.8].map((t) => seg(P(T, lerp(T, D, t), FZ + 4), P(T, lerp(T, D, t), WZ - 8))).join("") + [20, 34].map((z) => seg(P(T, T + 3, z), P(T, D - 3, z))).join(""));
  const water = solid(g), rip = mk("path", { class: "nf lo" }, g);
  const blocks = Array.from({ length: 6 }, (_, i) => ({ x: 34 + i * 18, s: solid(g) }));

  // the ship: hull in two pieces, so water can hide what is under it
  const shipG = mk("g", {}, g);
  const plan = (k) => fillet([[26, 45 - 15 * k], [112, 45 - 16 * k], [142 + 14 * k, 45], [112, 45 + 16 * k], [26, 45 + 15 * k]], [4, 22, 2, 22, 4]);
  const at = (k, z) => plan(k).map(([x, y]) => P(x, y, z));
  const hullEl = mk("path", { class: "sil" }, shipG), belt = mk("path", { class: "nf lo" }, shipG), deck = mk("path", { class: "nf lo" }, shipG);
  const H = 26, wide = (t) => 0.62 + 0.38 * Math.sqrt(clamp(t, 0, 1));
  const parts = [[34, 32, 60, 58, 0, 9], [36, 34, 56, 56, 9, 17], [40, 40, 48, 50, 17, 28], [72, 35, 88, 55, 0, 3.5], [96, 36, 112, 54, 0, 3.5]].map((b) => ({ b, s: solid(shipG) }));
  const wins = mk("path", { class: "nf lo" }, shipG), mast = mk("path", { class: "nf" }, shipG);
  const jib = mk("path", { d: "", class: "sil" }, g);
  { const [o, i] = rings(91.5, 2, 96.5, 60, 0.6, 0.5); jib.setAttribute("d", prism(P, front, o, i, WZ + 30, WZ + 35).sil); line(open([P(94, 4, WZ + 35), P(94, 8, WZ + 46), P(94, 56, WZ + 35)]), "nf"); line(seg(P(94, 54, WZ + 30), P(94, 54, WZ + 12)), "nf"); }

  const lev = spring(REST);
  let last = NaN;
  function draw(w) {
    if (w === last) return;
    last = w;
    const [o, i] = rings(T, T, L - 1.5, D - 1.5, 1, 1.4), wz = FZ + w;
    put(water, prism(P, front, o, i, FZ, wz));
    const k0 = FZ + KEEL + Math.max(0, w - KEEL - DRAFT), cut = Math.max(k0, wz), z1 = k0 + H;
    rip.setAttribute("d", [[60, 68, 24], [112, 70, 16], [142, 62, 18], [128, 20, 22], [20, 72, 18]].map(([x, y, n]) => seg(P(x, y, wz), P(x + n, y, wz))).join(""));
    for (const { x, s } of blocks) {
      const [bo, bi] = rings(x, 34, x + 8, 66, 0.6, 0.8);
      put(s, wz < FZ + KEEL - 0.4 ? prism(P, front, bo, bi, wz, FZ + KEEL) : { sil: "", crease: "" });
    }
    const low = [];
    for (let s = 0; s <= 6; s++) { const z = lerp(cut, z1, s / 6); low.push(...at(wide((z - k0) / H), z)); }
    hullEl.setAttribute("d", poly(hull(low)));
    const bz = k0 + DRAFT;
    belt.setAttribute("d", bz > wz + 1 ? open(at(wide(DRAFT / H), bz).filter((_, n) => n >= 12)) : "");
    deck.setAttribute("d", poly(at(0.88, z1)));
    for (const { b, s } of parts) { const [ro, ri] = rings(b[0], b[1], b[2], b[3], 1.2, 0.9); put(s, prism(P, front, ro, ri, z1 + b[4], z1 + b[5])); }
    wins.setAttribute("d", [36, 41, 46, 51].map((y) => seg(P(56, y, z1 + 13), P(56, y + 3, z1 + 13))).join("") + [38, 43, 48].map((x) => seg(P(x, 56, z1 + 13), P(x + 3, 56, z1 + 13))).join(""));
    mast.setAttribute("d", seg(P(122, 45, z1), P(122, 45, z1 + 20)) + seg(P(122, 39, z1 + 14), P(122, 51, z1 + 14)));
  }
  const B = register(stage, (dt) => { const m = stepS(lev, dt); draw(lev.x); return m; });
  bag.add(B.unregister);

  const lo = P(L / 2, D, 0)[1], hi = P(L / 2, T, WZ)[1];
  function lit(on) { gate.sil.classList.toggle("hi", !on); water.sil.classList.toggle("hi", on); }
  function leave() { lev.t = REST; lit(false); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    if (sx < 20 || sx > 380 || sy < 30 || sy > 310) return leave();
    lev.t = lerp(6, deep, clamp((lo - 20 - sy) / (lo - 20 - hi), 0, 1));
    lit(true);
    read.textContent = (lev.t / 4).toFixed(1) + " m";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; }, destroy: bag.dispose };
}

hairline({
  name: "drydock",
  means: "A ship on keel blocks in a dock cut open along one side: the higher the pointer, the deeper it floods, until she floats.",
  rules: [3, 4, 6, 8],
  range: [26, 38, 44],
  tour: [[200, 130], [150, 200], [250, 160], null],
  mount,
});
