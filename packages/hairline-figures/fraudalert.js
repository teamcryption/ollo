/**
 * Fraud alert: a payment card lying flat, chip and embossed line on its top,
 * with a padlock standing on it, the shackle raised. The pointer on the card
 * sets how far the shackle stands open: near the lock it clamps shut over
 * the card, out at the card's far corner it stands wide. At rest the shackle
 * is half open, bright. The slider is how far it can open.
 *
 * The pattern: one continuous value from the pointer on a fixed plane (spring).
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CW = 62, CD = 40, CZ = 2.5, BX0 = 30, BX1 = 52, BY0 = 15, BY1 = 25, BZ = 24, REST = 9;
const SX = (BX0 + BX1) / 2, SY = (BY0 + BY1) / 2, RO = 8, RI = 5.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[0, 0, 0], [CW, CD, 0], [CW, 0, 0], [0, CD, 0], [SX, SY, BZ + 22 + RO]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the card: a thin rounded plate, chip and embossed line on its top
  const card = solid(g);
  const [cr, ci] = rings(0, 0, CW, CD, 3.5, 1.2);
  put(card, prism(P, front, cr, ci, 0, CZ));
  mk("path", {
    class: "nf lo",
    d: poly(ringAt(P, rrect(7, 7, 17, 15, 1.5, 3), CZ)) + seg(P(12, 7, CZ), P(12, 15, CZ)) + seg(P(7, 11, CZ), P(17, 11, CZ))
      + seg(P(6, 30, CZ), P(24, 30, CZ)) + seg(P(6, 34, CZ), P(16, 34, CZ)),
  }, card.g);

  // the shackle: a U plate in the plane through the lock, near face over far face
  const far = mk("path", { class: "lo" }, g), near = mk("path", { class: "sil" }, g);
  function shape(y, zs) {
    const pts = [], zb = BZ - 6;
    pts.push(P(SX - RO, y, zb));
    for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push(P(SX + RO * Math.cos(a), y, zs + RO * Math.sin(a))); }
    pts.push(P(SX + RO, y, zb), P(SX + RI, y, zb));
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pts.push(P(SX + RI * Math.cos(a), y, zs + RI * Math.sin(a))); }
    pts.push(P(SX - RI, y, zb));
    return poly(pts);
  }

  // the lock body, with its keyhole on the face toward us
  const body = solid(g);
  const [br, bi] = rings(BX0, BY0, BX1, BY1, 3, 1.1);
  put(body, prism(P, front, br, bi, CZ, BZ));
  const hole = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; hole.push(P(SX + 1.8 * Math.cos(a), BY1, 14 + 1.8 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(hole) + seg(P(SX, BY1, 12.4), P(SX, BY1, 8)) }, body.g);

  const lift = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    far.setAttribute("d", shape(SY - 1.3, BZ + 2 + v));
    near.setAttribute("d", shape(SY + 1.3, BZ + 2 + v));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the card's top, which never moves
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, CZ);
    if (x < -2 || x > CW + 2 || y < -2 || y > CD + 2) return -1;
    return clamp((Math.hypot(x - SX, y - SY) - 8) / 26, 0, 1);
  }
  function set(t) {
    const on = t >= 0;
    lift.t = on ? t * max : REST;
    near.classList.toggle("hi", !on);
    card.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round(lift.t) + " mm" : "rest";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "fraudalert",
  means: "A card with a padlock on it: near the lock the shackle clamps shut over the card, out at the far corner it stands open.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 22],
  tour: [[174, 149], [191, 231], [226, 250], null],
  mount,
});
