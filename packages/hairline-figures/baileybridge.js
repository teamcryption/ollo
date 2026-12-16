/**
 * Bailey bridge: a portable truss bridge of seven steel panels, two side
 * trusses with a deck between, riding on rollers on a launching bed. The
 * pointer's place past the bed's end launches the girder out across the gap
 * toward it, panel by panel; leaving draws it back. At rest two panels hang
 * out past the end, the nose panel bright. The slider is how many panels may
 * go out.
 *
 * The pattern: one continuous value along a line; the hit is on the fixed
 * plane of the deck, never on the moving girder.
 */
const { Cam, clamp, facing, fit, open, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const N = 7, PL = 14, PH = 11, W = 16, ZD = 5, BED = 56, LG = N * PL, REST = BED + 2 * PL - LG;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxOut = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[BED + PL - LG, 0, ZD + PH], [BED + PL - LG, W, ZD], [-8, -6, -6], [BED + 5 * PL, W + 6, ZD], [BED + 5 * PL, 0, ZD + PH], [-8, W + 6, -6], [-8, -6, ZD + PH]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the launching bed and its rollers, far side first
  const [br, bi] = rings(-8, -6, BED, W + 6, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, -6, 0));
  const roller = (x, y) => { const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(x + 2.4 * Math.cos(a), y, 2.4 + 2.4 * Math.sin(a))); } return poly(pts); };
  const RX = [6, BED - 6];
  mk("path", { d: RX.map((x) => roller(x, 0)).join("") }, g);
  const far = mk("path", { class: "nf lo" }, g), deck = solid(g), planks = mk("path", { class: "nf lo" }, g);
  mk("path", { d: RX.map((x) => roller(x, W)).join("") }, g);
  const near = mk("path", { class: "nf" }, g), nose = mk("path", { class: "nf hi" }, g);

  // one panel's members in its side plane: chords, posts, and the V of its bracing
  const panel = (x, y) => {
    const z0 = ZD, z1 = ZD + PH, m = x + PL / 2;
    return open([P(x, y, z0), P(x + PL, y, z0)]) + open([P(x, y, z1), P(x + PL, y, z1)]) +
      open([P(x, y, z0), P(x, y, z1)]) + open([P(m, y, z0), P(m, y, z1)]) +
      open([P(x, y, z0), P(m, y, z1), P(x + PL, y, z0)]);
  };
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const s = sp.x;
    if (s === last) return;
    last = s;
    let f = "", n = "", pk = "";
    for (let k = 0; k < N; k++) {
      const x = s + k * PL;
      f += panel(x, 0);
      if (k < N - 1) n += panel(x, W);
      pk += open([P(x + PL / 2, 0, ZD), P(x + PL / 2, W, ZD)]);
    }
    far.setAttribute("d", f);
    const [r, i] = rings(s, -0.5, s + LG, W + 0.5, 1, 0.5);
    put(deck, prism(P, front, r, i, ZD - 2.4, ZD));
    planks.setAttribute("d", pk);
    near.setAttribute("d", n + open([P(s + LG, W, ZD), P(s + LG, W, ZD + PH)]));
    nose.setAttribute("d", panel(s + LG - PL, W));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the deck's plane; the nose reaches for it
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZD);
    if (x < -12 || x > BED + 5 * PL + 12 || y < -30 || y > W + 30) return leave();
    const out = clamp(Math.round((x - BED) / PL), 1, maxOut);
    sp.t = BED + out * PL - LG;
    read.textContent = out + (out === 1 ? " panel" : " panels");
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxOut = v; }, destroy: bag.dispose };
}

hairline({
  name: "baileybridge",
  means: "A Bailey bridge of steel truss panels on rollers: the girder launches out across the gap toward the pointer, panel by panel.",
  rules: [1, 3, 5, 8],
  range: [3, 5, 5],
  tour: [[230, 198], [292, 226], [340, 248], null],
  mount,
});
