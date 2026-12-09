/**
 * Foil stamper: a C-frame hot foil press, a base with a card on its bed, a
 * column at the back and an arm over the bed carrying the heated head on its
 * ram, and a foil roll on a stub feeding a strip of foil under the head. The
 * pointer brings the head down: the lower it is over the press, the further
 * the head travels, on a spring, until the die meets the card. At rest the
 * die is bright and raised; on contact the card takes the bright. The slider
 * is the stroke.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const BED = 8, CARD = 9.4, FOIL = 11.5, UP = 46, DOWN = CARD + 3.2, ARM = 80, RX = 8, RZ = 24, RR = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stroke = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-2, 0, 0], [74, 48, 0], [74, 0, 0], [-2, 48, 0], [24, 0, ARM + 12], [46, 38, ARM + 12], [RX - RR, 12, RZ + RR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // base, column and the card lying on the bed
  box(-2, 0, 74, 48, 0, BED, 5, 2);
  box(24, 0, 46, 13, BED, ARM, 4, 1.6);
  const card = box(20, 18, 52, 42, BED, CARD, 1.2, 0.6);
  // the foil roll on its stub, and the strip of foil it feeds under the head
  box(RX - 2, 9, 25, 13, RZ - 2, RZ + 2, 1.5, 0.6);
  const roll = solid(g), near = [], far = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; near.push(P(RX + RR * Math.cos(a), 34, RZ + RR * Math.sin(a))); far.push(P(RX + RR * Math.cos(a), 14, RZ + RR * Math.sin(a))); }
  put(roll, { sil: poly(hull(near.concat(far))), crease: poly(near) });
  const strip = (y) => open([P(RX, y, RZ - RR), P(RX + 6, y, FOIL), P(70, y, FOIL)]);
  mk("path", { class: "nf lo", d: strip(22) + strip(36) }, g);

  // the heated head on its ram, under the arm
  const hg = mk("g", {}, g), die = solid(hg), head = solid(hg), ram = solid(hg);
  const [dO, dI] = rings(28, 22, 44, 38, 1.5, 0.7), [hO, hI] = rings(22, 17, 50, 43, 4, 1.6);
  box(22, 0, 50, 40, ARM, ARM + 12, 5, 2);
  const sp = spring(UP);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    put(die, prism(P, front, dO, dI, z - 3, z));
    put(head, prism(P, front, hO, hI, z, z + 14));
    put(ram, prism(P, front, disc(36, 30, 3.6), disc(36, 30, 2.4), z + 14, ARM));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, DOWN, UP)); return m; });
  bag.add(B.unregister);

  // the hit: fixed screen bands from the rest pose, the pointer's height sets the stroke
  const xl = P(-2, 48, 0)[0], xr = P(74, 0, 0)[0], yb = P(36, 30, CARD)[1], ytop = P(24, 0, ARM + 12)[1];
  let t = -1;
  function set(v) {
    t = v;
    sp.t = t < 0 ? UP : UP - (UP - DOWN) * t * stroke;
    const contact = t >= 0 && t * stroke > 0.97;
    die.sil.classList.toggle("hi", !contact);
    card.sil.classList.toggle("hi", contact);
    read.textContent = t < 0 ? "rest" : Math.round(t * stroke * 100) + "%";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < xl - 6 || sx > xr + 6 || sy < ytop - 6 || sy > yb + 30 ? -1 : clamp((sy - ytop) / (yb - ytop), 0, 1)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stroke = v; if (t >= 0) set(t); }, destroy: bag.dispose };
}

hairline({
  name: "foilstamper",
  means: "A C-frame hot foil stamper: the lower the pointer over it, the further the heated head comes down onto the card.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[191, 135], [191, 202], [191, 228], null],
  mount,
});
