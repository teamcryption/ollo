/**
 * AI voice clone: a studio microphone on its foot, a wave ribbon of seven
 * bars flowing from it into a chip with pins along its sides, and a second
 * ribbon leaving the chip that copies the first. The pointer picks a bar on
 * either ribbon: the wave peaks there and falls off with distance, and the
 * clone ribbon peaks at the same place. At rest the voice is a low wave, one
 * bar bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bar
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, open, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const M = 7, PITCH = 5, BW = 2.6, XA = 24, XB = 92, Y0 = 9, Y1 = 21, FAV = 2;
const REST = [7, 12, 20, 13, 17, 10, 6], HZ = [120, 180, 240, 320, 440, 560, 700];
const fall = (d) => [30, 20, 12, 8][Math.min(d, 3)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-4, 0, -4], [128, 30, -4], [128, 0, -4], [-4, 30, -4], [8, 15, 34], [XB + 30, Y0, 32]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const disk = (cx, cy, R, z0, z1) => { const at = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })); const el = solid(g); put(el, prism(P, front, at(R), at(R - 1), z0, z1)); return { el, at }; };

  // the desk, the microphone: foot, stem, head with grille bands
  block(-4, 0, 128, 30, 6, 1.6, -4, 0);
  disk(8, 15, 7, 0, 2);
  disk(8, 15, 1.4, 2, 14);
  const head = disk(8, 15, 6, 14, 30);
  const band = (z) => open(run(head.at(6), front).map((q) => P(q.u, q.v, z)));
  mk("path", { class: "nf lo", d: band(19) + band(23) + band(27) }, head.el.g);

  const bars = [];
  const ribbon = (x0, side) => { for (let i = 0; i < M; i++) bars.push({ k: bars.length, i, side, x: x0 + i * PITCH, el: solid(g), h: tween(REST[i]), last: NaN }); };
  ribbon(XA, 0);
  // the chip: a low package, a die on top, pins along its two near sides
  const chip = block(62, 4, 84, 26, 2.4, 1, 0, 4);
  block(67, 9, 79, 21, 1.6, 0.8, 4, 6);
  let pins = "";
  for (let x = 65; x <= 81; x += 4) pins += seg(P(x, 26, 2), P(x, 29, 0));
  for (let y = 7; y <= 23; y += 4) pins += seg(P(84, y, 2), P(87, y, 0));
  mk("path", { class: "nf lo", d: pins }, chip.g);
  ribbon(XB, 1);

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    const [o, i] = rings(b.x, Y0, b.x + BW, Y1, 1.2, 0.6);
    put(b.el, prism(P, front, o, i, 0, h));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bars) { draw(b, tval(b.h, now)); if (!tdone(b.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The bar whose resting middle is nearest the pointer's x on screen; -1 off the ribbons. */
  const mids = bars.map((b) => P(b.x + BW / 2, (Y0 + Y1) / 2, REST[b.i] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 6 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, j = a < 0 ? -1 : bars[a].i;
    act = a;
    bars.forEach((b, k) => {
      tset(b.h, a < 0 ? REST[b.i] : fall(Math.abs(b.i - j)), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : HZ[j] + " Hz";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aivoiceclone",
  means: "A microphone's wave ribbon flows into a chip that outputs a copy: the wave peaks under the pointer and the clone matches it.",
  rules: [1, 2, 5, 8],
  range: [0, 30, 60],
  tour: [[155, 121], [180, 134], [270, 179], null],
  mount,
});
