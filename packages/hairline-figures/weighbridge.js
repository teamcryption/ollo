/**
 * Weighbridge: a long flat steel deck set in the ground between two approach
 * slabs, with a small weighing kiosk beside it, and a box lorry on three
 * axles. The pointer along the deck rolls the lorry to it; each axle that
 * comes onto the deck adds its load and the deck dips a little under it. At
 * rest the lorry waits with its front axle on, the deck bright. The slider is
 * the lorry's load.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DL = 120, LL = 58, REST = 14, DIP = 2.4, FMIN = 4, FMAX = 116;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let load = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-64, -18, 0], [136, 18, 0], [136, -18, 0], [-64, 18, 0], [48, -46, 0], [66, -46, 27], [FMIN - LL, 0, 38], [FMAX, 0, 38]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
    const [rr, ii] = rings(x0, y0, x1, y1, r, b), s = solid(parent);
    put(s, prism(P, front, rr, ii, z0, z1));
    return s;
  };

  // back to front: the kiosk, the slabs and pit, the deck, the lorry
  const k = box(g, 48, -44, 66, -30, 0, 24, 2, 1);
  mk("path", { class: "nf lo", d: poly([P(51, -30, 11), P(63, -30, 11), P(63, -30, 20), P(51, -30, 20)]) }, k.g);
  box(g, 46, -46, 68, -28, 24, 27, 2, 1);
  box(g, -64, -18, -1.5, 18, 0, 4, 3, 1.2);
  box(g, DL + 1.5, -18, 136, 18, 0, 4, 3, 1.2);
  const [pr] = rings(-1, -17.5, DL + 1, 17.5, 1.5, 0.8);
  mk("path", { class: "nf lo", d: poly(pr.map((q) => P(q.u, q.v, 4))) }, g);
  const deck = solid(g);
  deck.sil.classList.add("hi");
  const lorry = mk("g", {}, g);

  const axles = (f) => [f - 9, f - LL + 20, f - LL + 10];
  const weights = () => { const r = 3 + (9 * load) / 100; return [7, r, r]; };
  const on = (x) => clamp(x / 4 + 0.5, 0, 1) * clamp((DL - x) / 4 + 0.5, 0, 1);
  const tonnes = (f) => { const w = weights(); return axles(f).reduce((s, x, i) => s + w[i] * on(x), 0); };

  let last = "";
  function draw(f) {
    const t = tonnes(f), full = weights().reduce((a, b) => a + b, 0), dip = (DIP * t) / 31, zb = 4 - (dip * t) / full;
    const key = f.toFixed(2) + "," + dip.toFixed(3);
    if (key === last) return;
    last = key;
    const [r, i] = rings(0.4, -16, DL - 0.4, 16, 1.2, 0.8);
    put(deck, prism(P, front, r, i, 1, 4 - dip));
    lorry.replaceChildren();
    const wheel = (x, y) => mk("path", { class: "sil", d: poly(circ(5, 16).map((q) => P(x + q.u, y, zb + 5 + q.v))) + seg(P(x, y, zb + 5), P(x + 1.5, y, zb + 5)) }, lorry);
    axles(f).forEach((x) => wheel(x, -12));
    box(lorry, f - LL, -11, f - 2, 11, zb + 6, zb + 10, 1, 0.6);
    box(lorry, f - LL, -13, f - 15, 13, zb + 10, zb + 34, 2, 1);
    const cab = box(lorry, f - 13, -12, f, 12, zb + 8, zb + 30, 4, 1.2);
    mk("path", { class: "nf lo", d: poly([P(f - 11, 12, zb + 19), P(f - 3, 12, zb + 19), P(f - 3, 12, zb + 27), P(f - 11, 12, zb + 27)]) }, cab.g);
    axles(f).forEach((x) => wheel(x, 12));
  }

  const pos = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane; the lorry's middle follows it along the deck
  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (Math.abs(y) > 60 || x < -80 || x > 150) return leave();
    pos.t = clamp(x + LL / 2, FMIN, FMAX);
    read.textContent = tonnes(pos.t).toFixed(1) + " t";
    B.wake();
  }
  function leave() { pos.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { load = v; last = ""; draw(pos.x); }, destroy: bag.dispose };
}

hairline({
  name: "weighbridge",
  means: "A weighbridge: the lorry rolls along the deck to the pointer, and the deck dips a little under each axle that comes on.",
  rules: [1, 3, 5, 8],
  range: [0, 70, 100],
  tour: [[130, 175], [210, 207], [275, 245], null],
  mount,
});
