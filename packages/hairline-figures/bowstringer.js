/**
 * Bow stringer: a recurve bow held by a stringer cord, the cord's pockets
 * over both limb tips and its loop running under a foot pad on the ground,
 * the bowstring hanging slack between the tips. The pointer's height over
 * the bow is how far the riser is drawn up: the limbs flex on a spring, the
 * tips draw in and the bowstring tightens. At rest the bow is half flexed,
 * bright. The slider is the spring.
 *
 * The pattern: a continuous aim (terrain's spring), one value from the
 * pointer's screen height over a fixed band.
 */
const {
  Cam, clamp, fillet, fit, open, poly, proj, rings, prism, facing, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 9, N = 24, TH = 3, REST = 0.4;
const shape = (f) => ({ L: 54 - 6 * f, D: 8 + 16 * f, zr: 16 + 26 * f });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-56, 0, 0], [56, 0, 0], [0, -8, 0], [0, 8, 0], [0, 0, 46], [-50, -TH, 30], [50, 0, 30]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [pr, pi] = rings(-9, -7, 9, 7, 4, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 1.6));
  const cord = mk("path", { class: "nf lo" }, g), string = mk("path", { class: "nf lo" }, g);
  const far = mk("path", { class: "lo" }, g), near = mk("path", { class: "sil hi" }, g);
  const pockets = [mk("path", {}, g), mk("path", {}, g)];

  // the bow's outline in the x–z plane: a flat riser, two limbs that bend down and taper
  function outline(f) {
    const { L, D, zr } = shape(f), top = [], bot = [];
    for (let i = 0; i <= 2 * N; i++) {
      const x = -L + (i / (2 * N)) * 2 * L, u = Math.max(0, (Math.abs(x) - RW) / (L - RW));
      const zc = zr - D * u * u, w = Math.abs(x) <= RW ? 7 : 4.2 - 2.4 * u;
      top.push([x, zc + w / 2]); bot.unshift([x, zc - w / 2]);
    }
    return top.concat(bot);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(f) {
    if (f === last) return;
    last = f;
    const o = outline(f), { L, D, zr } = shape(f), tz = zr - D;
    far.setAttribute("d", poly(o.map(([x, z]) => P(x, -TH, z))));
    near.setAttribute("d", poly(o.map(([x, z]) => P(x, 0, z))));
    const st = [], cd = [];
    for (let i = 0; i <= 20; i++) {
      const s = i / 20, x = -L + 2 * L * s, b = 4 * s * (1 - s);
      st.push(P(x, -TH / 2, tz - (1 - f) * 7 * b));
      cd.push(P(x * (1 - 0.15 * b), 3, tz * (1 - 2 * b) + 1.6 * b * b));
    }
    string.setAttribute("d", open(st));
    cord.setAttribute("d", open(cd));
    [-1, 1].forEach((sgn, k) => {
      const cx = sgn * (L - 1.5);
      const sq = [[cx - 4, tz - 3.5], [cx + 4, tz - 3.5], [cx + 4, tz + 3.5], [cx - 4, tz + 3.5]];
      pockets[k].setAttribute("d", poly(fillet(sq, [2, 2, 2, 2], 3).map(([x, z]) => P(x, 2, z))));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const lo = P(0, 0, 16)[1], hiY = P(0, 0, 42)[1];
  const xl = P(-56, 0, 0)[0] - 10, xr = P(56, 0, 0)[0] + 10;
  function move([sx, sy]) {
    if (sx < xl || sx > xr || sy < hiY - 40 || sy > P(56, 0, 0)[1] + 20) return leave();
    const f = clamp((lo - sy) / (lo - hiY), 0, 1);
    sp.t = f;
    read.textContent = Math.round(10 + 12 * f) + " cm";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bowstringer",
  means: "A bow on its stringer cord: the riser draws up toward the pointer, the limbs flex and the bowstring tightens between the tips.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 109], [200, 87], [200, 125], null],
  mount,
});
