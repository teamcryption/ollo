/**
 * Franking machine: a long feed deck with the printing head standing at its
 * back, an arm reaching over the deck and the print roller hanging under it.
 * An envelope lies on the deck, its flap a shallow V. The pointer's place
 * along the deck is where the envelope goes: once it has passed under the
 * roller it carries the franking mark. At rest the envelope waits half under
 * the roller, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on a spring; the hit is on the deck's top
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DECK = 10, EMIN = -32, EMAX = 32, REST = -6, RZ = DECK + 3.4, RR = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-50, -20, 0], [50, 20, 0], [50, -20, 0], [-50, 20, 0], [-18, -20, 34], [16, -4, 34], [EMAX + 15, 14, DECK]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the deck, with its guide fence along the back, and a foot under each end
  const [fr] = rings(-46, -16, -36, 16, 2, 0.8), [fr2] = rings(36, -16, 46, 16, 2, 0.8);
  put(solid(g), prism(P, front, fr, null, 0, 2));
  put(solid(g), prism(P, front, fr2, null, 0, 2));
  const [dr, di] = rings(-50, -20, 50, 20, 3.5, 1.4);
  put(solid(g), prism(P, front, dr, di, 2, DECK));
  const [gr, gi] = rings(-48, -4, 48, -2.5, 0.7, 0.3);
  put(solid(g), prism(P, front, gr, gi, DECK, DECK + 2.5));
  // the head: a tall housing at the back, a screen-less dial plate on its side
  const [hr, hi] = rings(-18, -20, 16, -5, 4, 1.4);
  const head = solid(g);
  put(head, prism(P, front, hr, hi, DECK, 34));
  mk("path", { class: "nf lo", d: seg(P(-14, -5, 30), P(12, -5, 30)) + seg(P(16, -16, 28), P(16, -9, 28)) + seg(P(16, -16, 24), P(16, -9, 24)) }, g);

  // the envelope, under everything that hangs over the deck
  const env = solid(g);
  env.sil.classList.add("hi");
  const mark = mk("path", { class: "nf lo" }, g);
  // the roller: a cylinder across the deck, and the arm that holds it
  const roll = [], rollEnd = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, x = RR * Math.cos(a), z = RZ + RR * Math.sin(a);
    roll.push(P(x, -2, z), P(x, 15, z)); rollEnd.push(P(x, 15, z));
  }
  mk("path", { class: "sil", d: poly(hull(roll)) }, g);
  mk("path", { class: "nf lo", d: poly(rollEnd) + seg(P(0, 15, RZ), P(0, 15, 24)) }, g);
  const [ar, ai] = rings(-13, -6, 13, 17, 4, 1.4);
  put(solid(g), prism(P, front, ar, ai, 24, 28.5));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(e) {
    if (e === last) return;
    last = e;
    const [r1, i1] = rings(e - 15, -1, e + 15, 14, 1.2, 0.5);
    put(env, prism(P, front, r1, i1, DECK, DECK + 0.9));
    const z = DECK + 0.9;
    env.cr.setAttribute("d", env.cr.getAttribute("d") + open([P(e - 14.5, -0.5, z), P(e, 7, z), P(e + 14.5, -0.5, z)]));
    // the franking mark, once the envelope's right end has passed the roller
    if (e + 9 > 2) {
      const [m] = rings(e + 7, 1.5, e + 12.5, 6.5, 2.5, 0.5);
      const w = [];
      for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 8; i++) pts.push(P(e - 2 + i * 1.1, 2.5 + k * 1.6 + 0.5 * Math.sin(i * 1.6), z)); w.push(open(pts)); }
      mark.setAttribute("d", poly(m.map((q) => P(q.u, q.v, z))) + w.join(""));
    } else mark.setAttribute("d", "");
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(x) {
    sp.t = x == null ? REST : x;
    read.textContent = x == null ? "rest" : "ltr " + (sp.t + 9 > 2 ? 42 : 41);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DECK);
      if (Math.abs(x) > 54 || Math.abs(y) > 24) return aim(null);
      aim(clamp(x, EMIN, EMAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "frankingmachine",
  means: "A franking machine: the envelope slides along the deck under the print roller and comes out carrying its mark.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[168, 140], [205, 165], [244, 201], null],
  mount,
});
