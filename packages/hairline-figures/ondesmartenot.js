/**
 * Ondes Martenot: an early electronic keyboard, a case with a back panel and a
 * keybed of white and raised black keys, a ribbon wire on two posts in front
 * with a ring threaded on it, a tick strip under the wire, and a speaker
 * cabinet with a round diffuser beside it. The ring slides along the wire to
 * the pointer on a spring, drawing the wire out toward the player; the
 * read-out is the pitch. At rest the ring waits
 * left of middle, bright. The slider is how quickly the ring follows.
 *
 * The pattern: a continuous slide (spotlights' spring, on one axis); the hit
 * is on the wire's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 110, WY = 39, WZ = 10, NW = 14, KW = 104 / NW, BLK = [0, 1, 3, 4, 5], REST = 40, RR = 4.6, PULL = 14;
const SX0 = 118, SX1 = 148, SY0 = -10, SY1 = 22, SZ = 62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, -10, 0], [SX1, SY1, 0], [SX1, -10, 0], [0, 46 + PULL, 0], [SX0, -10, SZ], [SX1, -10, SZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the case: base slab with the ribbon ledge, back panel, keybed
  block(0, -10, X1, 46, 3, 1.2, 0, 6);
  const panel = block(0, -10, X1, -1, 2.5, 1.2, 6, 22);
  mk("path", { class: "nf lo", d: seg(P(12, -1, 16), P(X1 - 12, -1, 16)) }, panel.g);
  const bed = block(2, 0, X1 - 2, 32, 2, 1, 6, 12);
  let keyLines = "";
  for (let k = 1; k < NW; k++) keyLines += seg(P(3 + k * KW, 2, 12), P(3 + k * KW, 31, 12));
  mk("path", { class: "nf lo", d: keyLines }, bed.g);
  for (let k = 0; k < NW - 1; k++) if (BLK.includes(k % 7)) { const cx = 3 + (k + 1) * KW; block(cx - 2.4, 1, cx + 2.4, 18, 0.9, 0.5, 12, 15); }

  // the tick strip under the wire, the two posts, the wire, the ring
  let ticks = "";
  for (let k = 0; k <= NW; k++) ticks += seg(P(3 + k * KW, 42, 6), P(3 + k * KW, 44.5, 6));
  mk("path", { class: "nf lo", d: ticks }, g);
  const post = (x) => block(x - 1.6, WY - 1.6, x + 1.6, WY + 1.6, 1.4, 0.5, 6, WZ + 1.5);
  post(3);
  const wire = mk("path", { class: "nf" }, g);
  const ring = mk("path", { class: "nf sil" }, g);
  post(X1 - 3);

  // the speaker cabinet beside it, with its diffuser on the front face
  const spk = block(SX0, SY0, SX1, SY1, 3, 1.3, 0, SZ);
  const cone = (r) => poly(circ(r, 40).map((q) => P((SX0 + SX1) / 2 + q.u, SY1, 36 + q.v)));
  mk("path", { class: "nf lo", d: cone(11) + cone(4) }, spk.g);
  mk("path", { class: "nf lo", d: seg(P(SX0 + 5, SY1, 14), P(SX1 - 5, SY1, 14)) }, spk.g);

  const sx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const py = spring(3, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = null;
  function draw() {
    const key = sx.x.toFixed(3) + "," + py.x.toFixed(3);
    if (key === last) return;
    last = key;
    const y = WY + py.x, c = P(sx.x, y, WZ);
    wire.setAttribute("d", seg(P(3, WY, WZ), c) + seg(c, P(X1 - 3, WY, WZ)));
    ring.setAttribute("d", poly(circ(RR, 28).map((q) => P(sx.x, y + q.u, WZ + q.v))));
  }
  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(py, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const hz = (x) => Math.round(65.4 * Math.pow(2, ((x - 3) / (X1 - 6)) * 6));
  function retarget() {
    sx.t = over ?? REST; py.t = over === null ? 3 : PULL;
    read.textContent = over === null ? "rest" : hz(over) + " Hz";
    B.wake();
  }
  ring.classList.add("hi");
  wire.classList.add("lo");

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], WZ);
      over = x > -8 && x < X1 + 6 && y > -14 && y < 62 ? clamp(x, 3 + RR, X1 - 3 - RR) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sx.k = py.k = 100 * v; sx.c = py.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ondesmartenot",
  means: "An Ondes Martenot: the ring on the ribbon wire in front of the keys slides along to the pointer, and the pitch follows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[100, 145], [196, 191], [150, 168], null],
  mount,
});
