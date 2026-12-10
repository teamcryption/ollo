/**
 * Hank dyer: an open dye vat under a gantry, and a rack of yarn hanks hung
 * from a bar. The pointer's height over the vat is how far the rack is drawn
 * up: the hanks rise out of the dye on a spring, the bar bright. At rest the
 * rack hangs a third out, the middle hank bright. The slider is the reach.
 *
 * The pattern: a continuous lift (terrain's spring, on one height); the hit
 * reads the pointer's screen height against the fixed vat, never the rack.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VL = 100, VW = 40, VT = 26, R0 = 30, RISE = 44, TOPZ = 90;
const HX = [14, 32, 50, 68, 86], HL_ = [30, 34, 31, 35, 29];
const REST = 0.35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-12, 0, 0], [VL + 12, VW, 0], [-12, 0, TOPZ + 6], [VL + 12, VW, TOPZ + 6], [0, VW, 0], [VL, 0, TOPZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const g = mk("g", {}, svg);
  const cy = VW / 2;
  box(g, -12, cy - 3, -6, cy + 3, 0, TOPZ, 2, 0.8);
  box(g, 0, 0, VL, VW, 0, VT, 5, 2);
  // the dye's surface, a little under the rim
  const [sr] = rings(3, 3, VL - 3, VW - 3, 3, 1);
  mk("path", { d: poly(sr.map((q) => P(q.u, q.v, VT - 2))), class: "nf lo" }, g);
  const rackG = mk("g", {}, g);
  const hanks = HX.map((x, k) => ({ x, L: HL_[k], s: solid(rackG) }));
  const rod = mk("path", { class: "nf lo" }, rackG);
  const bar = solid(rackG);
  box(g, VL + 6, cy - 3, VL + 12, cy + 3, 0, TOPZ, 2, 0.8);
  box(g, -12, cy - 3.5, VL + 12, cy + 3.5, TOPZ, TOPZ + 6, 2, 0.9);

  const f = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(f.x * 400) / 400;
    if (v === last) return;
    last = v;
    const R = R0 + v * RISE;
    for (const h of hanks) {
      const z0 = Math.max(VT - 2, R - h.L);
      const [a, i] = rings(h.x - 3.5, cy - 8, h.x + 3.5, cy + 8, 3, 1.2);
      put(h.s, prism(P, front, a, i, z0, Math.max(z0 + 0.5, R)));
    }
    const [a, i] = rings(4, cy - 2.5, VL - 4, cy + 2.5, 1.5, 0.7);
    put(bar, prism(P, front, a, i, R, R + 4));
    rod.setAttribute("d", seg(P(VL / 2, cy, R + 4), P(VL / 2, cy, TOPZ)));
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const s0 = P(VL / 2, cy, VT)[1], s1 = P(VL / 2, cy, R0 + RISE + 10)[1], xs = [P(-12, cy, 0)[0], P(VL + 12, cy, 0)[0]];
  function set(t) {
    over = t !== null;
    f.t = over ? t * reach : REST;
    hanks.forEach((h, k) => h.s.sil.classList.toggle("hi", !over && k === 2));
    bar.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round(f.t * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < Math.min(...xs) - 20 || sx > Math.max(...xs) + 20) return set(null);
      set(clamp((s0 - sy) / (s0 - s1), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hankdyer",
  means: "A rack of yarn hanks over a dye vat: the pointer's height draws the rack up out of the dye, the hanks rising on a spring.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[200, 180], [200, 135], [200, 95], null],
  mount,
});
