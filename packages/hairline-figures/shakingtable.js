/**
 * Shaking table: a Wilfley table, a long rectangular deck ribbed with riffles
 * that taper off toward its far end, a wash-water launder along one side, on
 * four legs, and the head motion that drives it from the near end. The
 * pointer shakes the deck: where it is along the deck sets how far the deck
 * is thrown along its length, on a spring, so a hand moving to and fro shakes
 * it. At rest the deck sits square, the head motion bright. The slider is
 * the length of the stroke.
 *
 * The pattern: a continuous offset (terrain's spring, on one plate); the hit
 * is on a fixed plane through the deck's resting top.
 */
const {
  Cam, clamp, fit, facing, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 110, W = 56, Z = 22, TH = 3, NR = 9, STROKE = 7, REST = 1.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-20, 0, 0], [L + 12, W, 0], [L + 12, 0, Z + 8], [-20, W, 0], [-20, 14, 34], [L + 12, W, Z]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  for (const [x, y] of [[8, 6], [L - 8, 6], [8, W - 6], [L - 8, W - 6]].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const [r, i] = rings(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 1.2, 0.5);
    put(solid(g), prism(P, front, r, i, 0, Z - 1));
  }
  // the head motion, at the near end of x's start, and its rod
  const head = solid(g), [hr, hi] = rings(-22, 16, -7, 40, 3, 1.1);
  put(head, prism(P, front, hr, hi, 8, 34));
  const rod = mk("path", { class: "nf sil" }, g);

  const deck = mk("g", {}, g);
  const plate = solid(deck), launder = solid(deck);
  const riff = mk("path", { class: "nf lo" }, deck);
  const dots = [];
  for (let j = 0; j < NR; j++) dots.push(flatDot(deck, C, 1.2, j < 3 ? "dot m" : "dot off"));
  const [pr, pi] = rings(0, 0, L, W, 3, 1.2);
  const lr = rings(2, 2, L - 2, 7, 1.5, 0.6);

  const off = spring(REST);
  let last = NaN;
  function draw() {
    const d = off.x;
    if (Math.abs(d - last) < 1e-3) return;
    last = d;
    const sh = (r) => r.map((q) => ({ ...q, u: q.u + d }));
    put(plate, prism(P, front, sh(pr), sh(pi), Z, Z + TH));
    put(launder, prism(P, front, sh(lr[0]), sh(lr[1]), Z + TH, Z + TH + 4));
    let s = "";
    for (let j = 0; j < NR; j++) {
      const y = 12 + j * 4.8, x1 = L - 6 - j * 9, x0 = 6 + j * 2.5;
      s += open([P(x0 + d, y, Z + TH), P(x1 + d, y, Z + TH)]);
      place(dots[j], P(x1 + 4 + d, y + 2.4, Z + TH));
    }
    riff.setAttribute("d", s);
    rod.setAttribute("d", seg(P(-7, 28, 24), P(d, 28, Z + 1.5)));
  }

  const B = register(stage, (dt) => { const m = stepS(off, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    off.t = over == null ? REST : clamp(over / L, 0, 1) * STROKE * amp;
    plate.sil.classList.toggle("hi", over != null);
    head.sil.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(250 + off.t * 10) + "/min";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z + TH);
      over = x < -22 || x > L + 12 || y < -10 || y > W + 10 ? null : clamp(x, 0, L);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "shakingtable",
  means: "A Wilfley shaking table: the riffled deck is thrown along its length by the pointer, and the head motion drives it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[175, 105], [220, 160], [268, 181], null],
  mount,
});
