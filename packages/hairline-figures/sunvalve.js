/**
 * Sun valve: a lighthouse's daylight valve on its plinth, a cage of polished
 * rods round one dark rod under a cap, piped to a burner. The pointer is the
 * dark: the nearer it comes, the more the dark rod shrinks from the cap and
 * the higher the burner's flame stands. At rest only a pilot flame burns.
 * The slider is how quickly the flame answers (a stiffer or softer spring).
 *
 * The pattern: a continuous falloff (terrain's spring), hit on the ground.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, proj, prism, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VX = -18, BX = 22, ZB = 8, ZC = 54, REST = 0.12;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-46, -22, 0], [42, 22, 0], [42, -22, 0], [-46, 22, 0], [VX, 0, ZC + 4], [BX, 0, 76]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-46, -22, 42, 22, 7, 2);
  put(solid(g), prism(P, front, pr, pi, 0, ZB));
  // the cage: rods far to near, the dark rod in its place among them
  const rods = [0.25, 0.75, 1.25, 1.75].map((t) => [VX + Math.cos(t * Math.PI) * 10, Math.sin(t * Math.PI) * 10]);
  rods.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const dark = solid(g), darkAt = 2;
  rods.forEach(([x, y], i) => {
    if (i === darkAt) g.appendChild(dark.g);
    put(solid(g), prism(P, front, disc(x, y, 1.8, 12), null, ZB, ZC));
  });
  put(solid(g), prism(P, front, disc(VX, 0, 14, 40), disc(VX, 0, 12.6, 40), ZC, ZC + 4));
  // the pipe and the burner
  const [tr, ti] = rings(VX + 12, -2.2, BX, 2.2, 2, 0.6);
  put(solid(g), prism(P, front, tr, ti, ZB, ZB + 4));
  put(solid(g), prism(P, front, disc(BX, 0, 4.5), disc(BX, 0, 3.6), ZB, 24));
  put(solid(g), prism(P, front, disc(BX, 0, 6.5, 32), disc(BX, 0, 5.4, 32), 24, 27));
  const flame = mk("path", { class: "hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const d = Math.round(sp.x * 400) / 400;
    if (d === last) return;
    last = d;
    put(dark, prism(P, front, disc(VX, 0, 3.6, 20), disc(VX, 0, 2.8, 20), ZB, ZC - 1 - 8 * d));
    const [bx, by] = P(BX, 0, 27), ty = P(BX, 0, 31 + 44 * d)[1], hw = (2.4 + 4.2 * d) * 2.3;
    const R = [], L = [];
    for (let i = 0; i <= 16; i++) {
      const s = i / 16, w = hw * Math.sin(Math.PI * (1 - s) ** 2), y = by + (ty - by) * s;
      R.push([bx + w, y]); L.unshift([bx - w, y]);
    }
    flame.setAttribute("d", poly(R.concat(L)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function setDark(d) {
    sp.t = d === null ? REST : d;
    read.textContent = d === null ? "rest" : Math.round(d * 100) + "%";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x - VX, y);
      setDark(r > 130 ? null : clamp(1 - (r - 12) / 100, 0.15, 1));
    },
    leave: () => setDark(null),
  }));
  bag.add(() => svg.replaceChildren());
  setDark(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sunvalve",
  means: "A lighthouse sun valve: as the pointer brings the dark, the dark rod shrinks and the burner's flame rises.",
  rules: [3, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[174, 176], [236, 259], [164, 151], null],
  mount,
});
