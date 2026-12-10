/**
 * Rheostat: a sliding rheostat, a wound tube held between two end stands with
 * a square bar above it and a slider riding the bar, its finger on the coil.
 * The pointer is where the contact should be: the slider runs along the coil
 * to it on a spring. At rest the slider sits a third of the way in, bright.
 * The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position (a spring on one number); the hit is on a
 * fixed plane at the coil's height, which never moves.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 50, RT = 11, ZT = 16, TOP = 34, LIM = 40, REST = -14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-58, -14, 0], [58, 14, 0], [-58, 14, 0], [58, -14, 0], [-58, 0, TOP + 9], [58, 0, TOP + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const tubeRing = (x, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), ZT + r * Math.sin(t)); });
  const stand = (x0, x1) => { const [r, i] = rings(x0, -14, x1, 14, 3, 1); put(solid(g), prism(P, front, r, i, 0, TOP)); };
  // far stand, the wound tube and its turns, the finger, near stand, bar, slider
  stand(-58, -50);
  mk("path", { class: "sil", d: poly(hull(tubeRing(-L, RT).concat(tubeRing(L, RT)))) }, g);
  const turns = [];
  for (let x = -46; x <= 46; x += 3.6) {
    const arc = [];
    for (let i = 0; i <= 20; i++) { const t = -0.69 + (i / 20) * Math.PI; arc.push(P(x, RT * Math.cos(t), ZT + RT * Math.sin(t))); }
    turns.push(open(arc));
  }
  mk("path", { class: "nf lo", d: turns.join("") }, g);
  const finger = solid(g);
  stand(50, 58);
  const [br, bi] = rings(-58, -2.5, 58, 2.5, 1.2, 0.5);
  put(solid(g), prism(P, front, br, bi, TOP, TOP + 4));
  const slide = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [fr, fi] = rings(x - 1.5, -1.5, x + 1.5, 1.5, 0.7, 0.4);
    put(finger, prism(P, front, fr, fi, ZT + RT - 1, TOP - 2));
    const [sr, si] = rings(x - 6, -5, x + 6, 5, 2.4, 1.1);
    put(slide, prism(P, front, sr, si, TOP - 3, TOP + 9));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    slide.sil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(((over + LIM) / (2 * LIM)) * 100) + " Ω";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      over = Math.abs(x) > L + 26 || Math.abs(y) > 34 ? null : Math.max(-LIM, Math.min(LIM, x));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rheostat",
  means: "A sliding rheostat: the slider runs along the wound coil to where the pointer is, and reads out the resistance.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 150], [252, 198], [200, 175], null],
  mount,
});
