/**
 * Lewis: a dressed stone block hung from a lewis, the wedged pin set in its
 * top, with a shackle ring through the pin's eye and a crane line running up
 * from the ring. The pointer is how high to lift: the higher it is held over
 * the block, the higher the ring draws the block off its footprint, on a
 * spring. At rest the block hangs just clear, the pin's eye bright. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous height (spotlights' spring, on z); the hit reads
 * the pointer's screen height over the block's resting place, which never moves.
 */
const {
  Cam, clamp, facing, fit, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const BX = 60, BY = 42, BZ = 32, MAX = 46, REST = 6, TOP = BZ + MAX + 22, CX = BX / 2, CY = BY / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [BX, BY, 0], [BX, 0, 0], [0, BY, 0], [CX, CY, TOP]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr] = rings(0, 0, BX, BY, 3, 1);
  mk("path", { class: "nf dash", d: poly(fr.map((q) => P(q.u, q.v, 0))) }, g);
  const block = solid(g), pin = solid(g);
  const ringBack = mk("path", { class: "nf lo" }, g), ring = mk("path", { class: "nf sil" }, g), line = mk("path", { class: "nf" }, g);
  const eye = mk("circle", { r: 2.4, class: "dot" }, g);
  const [br, bi] = rings(0, 0, BX, BY, 3, 1.4), [pr, pi] = rings(CX - 5, CY - 4, CX + 5, CY + 4, 1.5, 0.7);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  const loop = (cz, y) => Array.from({ length: 28 }, (_, k) => {
    const t = (k / 28) * Math.PI * 2;
    return P(CX + 8 * Math.cos(t), y, cz + 10 * Math.sin(t));
  });
  function draw() {
    const h = sp.x, key = h.toFixed(2);
    if (key === last) return;
    last = key;
    put(block, prism(P, front, br, bi, h, h + BZ));
    put(pin, prism(P, front, pr, pi, h + BZ, h + BZ + 6));
    const rz = h + BZ + 15;
    ringBack.setAttribute("d", poly(loop(rz, CY - 1.2)));
    ring.setAttribute("d", poly(loop(rz, CY + 1.2)));
    line.setAttribute("d", seg(P(CX, CY, rz + 10), P(CX, CY, TOP)));
    place(eye, P(CX, CY + 4.2, h + BZ + 3.5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(t) {
    const on = t !== null;
    sp.t = on ? t : REST;
    block.sil.classList.toggle("hi", on);
    ring.classList.toggle("hi", on);
    eye.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(t * 2.5)} cm` : "rest";
    B.wake();
  }
  // the block's resting place on screen, from its foot to the top of the line
  const foot = P(BX, BY, 0)[1], head = P(CX, CY, TOP)[1], mid = P(CX, CY, 0)[0];
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(Math.abs(sx - mid) < 90 && sy < foot + 20 ? Math.round(lerp(0, MAX, clamp((foot - sy) / (foot - head - 40), 0, 1))) : null),
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "lewis",
  means: "A stone block on a lewis: the shackle ring lifts it off its footprint as high as the pointer is held.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 240], [200, 100], [200, 163], null],
  mount,
});
