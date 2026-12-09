/**
 * Storm glass: a sealed glass tube with a rounded top, set in a collar on a
 * wooden block. Crystal fronds stand in the liquid. The pointer is weather
 * coming: the nearer it comes, the taller the fronds grow and the more flakes
 * cloud up through the glass, on a spring. At rest the fronds stand a third
 * high, the one bright mark. The slider is how quickly they follow.
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = 22, ZB = 10, ZC = 16, RG = 11, ZT = 96, ZL = 84, H0 = 0.35, REACH = 110;
const FRONDS = [[-4, -3, 0.9], [3, -4, 0.7], [-5, 3, 0.6], [4, 3, 1], [0, 0, 0.8]];
const FLAKES = [[-3, 2, 0.30], [4, -2, 0.42], [-1, -5, 0.55], [2, 5, 0.66], [-6, 0, 0.78], [5, 1, 0.9]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-B0, -B0, 0], [B0, B0, 0], [B0, -B0, 0], [-B0, B0, 0], [0, 0, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the block and the collar
  const [br, bi] = rings(-B0, -B0, B0, B0, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  put(solid(g), prism(P, front, circ(RG + 3, 48), circ(RG + 1.8, 48), ZB, ZC));
  // the glass: see-through, a dim outline, its domed top a lathe
  const prof = [[RG, ZC]];
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); prof.push([RG * Math.cos(t) + 0.01, ZT - RG + RG * Math.sin(t)]); }
  mk("path", { class: "nf lo", d: poly(hull(prof.flatMap(([r, z]) => ringAt(P, circ(r, 40), z)))) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RG - 0.5, 40), front), ZL)) }, g);
  const fr = mk("path", { class: "nf hi" }, g);
  const flakes = FLAKES.map(() => mk("circle", { class: "dot off", r: 1.6 }, g));

  const h = spring(H0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(h.x - drawn) < 0.002) return;
    drawn = h.x;
    let d = "";
    for (const [x, y, s] of FRONDS) {
      const top = ZC + 2 + (ZL - ZC - 8) * h.x * s, n = Math.max(1, Math.floor((top - ZC) / 6));
      d += open([P(x, y, ZC + 1), P(x, y, top)]);
      for (let i = 1; i <= n; i++) {
        const z = ZC + 1 + ((top - ZC - 1) * i) / (n + 1), w = 2.6 * (1 - i / (n + 2));
        d += open([P(x - w * 0.7, y + w * 0.7, z + w), P(x, y, z), P(x + w * 0.7, y - w * 0.7, z + w)]);
      }
    }
    fr.setAttribute("d", d);
    FLAKES.forEach(([x, y, f], i) => {
      const [sx, sy] = P(x, y, ZC + 3 + (ZL - ZC - 6) * f * h.x);
      flakes[i].setAttribute("cx", sx.toFixed(2)); flakes[i].setAttribute("cy", sy.toFixed(2));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    h.t = t == null ? H0 : 0.2 + 0.8 * t;
    read.textContent = t == null ? "rest" : `${Math.round(h.t * 100)}%`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      aim(r > REACH ? null : clamp((REACH - r) / (REACH - 20), 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "stormglass",
  means: "A storm glass: crystal fronds grow and flakes cloud up inside the tube as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 229], [122, 250], [200, 289], null],
  mount,
});
