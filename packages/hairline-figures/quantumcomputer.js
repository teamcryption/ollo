/**
 * Quantum computer: a cryostat hangs in a portal frame, round tiers that
 * shrink toward the bottom with straight tubes and coiled lines between them
 * and the chip's can at the lowest, coldest point. The stack drops apart
 * above the tier under the pointer, the gaps near it opening partway. At
 * rest the gaps are uneven and the can is bright. The slider is how far the
 * stack drops.
 *
 * The pattern: a stack parting at the pointer, picked from its rest heights.
 */
const {
  Cam, circ, facing, fit, open, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 170, T = 5, GAP = 8, FALL = [1, 0.3, 0.1, 0.04];
const TIERS = [[38, T], [33, T], [28, T], [22, T], [16, T], [9, 18]];
const REST = [10, 5, 11, 7, 12, 4], TEMP = ["50 K", "4 K", "800 mK", "100 mK", "20 mK", "10 mK"], LAST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value, over = -1;
  const C = Cam(45, 0.5, 1.33);
  fit(C, [[-74, -40, 0], [74, 40, 0], [74, -40, 0], [-74, 40, 0], [-64, -8, TOP + 24], [64, -8, TOP + 24]], 200, 162);
  const P = proj(C), front = facing(C);
  const at = (R, x = 0, y = 0, n = 48) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(svg); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const drum = (s, R, z0, z1) => put(s, prism(P, front, at(R), at(R - 1.6), z0, z1));

  box(-74, -40, 74, 40, 0, 6, 8, 2);
  put(solid(svg), prism(P, front, at(30), at(27), 6, 9));
  box(-70, -22, -56, 22, 6, 11, 3);
  box(-67, -5, -59, 5, 11, TOP + 12, 2);
  const stack = mk("g", {}, svg);

  // tiers from the lowest up, each with the tubes that hang it from the one above
  const items = TIERS.map(([R, h], k) => ({ k, R, h, gap: spring(REST[k]) }));
  for (const it of [...items].reverse()) {
    it.s = solid(stack);
    const r = it.k === LAST ? 5 : it.R * 0.86, n = it.k === LAST ? 3 : it.k > 2 ? 6 : 8;
    it.tubes = Array.from({ length: n }, (_, i) => { const a = (i + 0.5) * 2 * Math.PI / n; return [r * Math.cos(a), r * Math.sin(a)]; })
      .sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([x, y]) => ({ x, y, el: mk("path", {}, stack) }));
    it.coil = it.k === LAST ? null : mk("path", { class: "nf lo" }, stack);
  }
  box(-67, -8, 67, 8, TOP + 12, TOP + 24, 3, 1.4);
  const flange = solid(stack);
  drum(flange, 42, TOP, TOP + 7);
  put(solid(stack), prism(P, front, at(20), at(18), TOP + 7, TOP + 12));
  box(56, -22, 70, 22, 6, 11, 3);
  box(59, -5, 67, 5, 11, TOP + 12, 2);

  const floors = (gaps) => { let z = TOP; return items.map((it, k) => (z -= GAP + gaps[k] + it.h)); };
  const home = floors(REST).map((z, k) => P(0, 0, z + items[k].h)[1]);
  let last = "";
  function draw() {
    const gaps = items.map((it) => it.gap.x), key = gaps.map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const zs = floors(gaps);
    for (const it of items) {
      const z = zs[it.k], a = z + it.h, b = it.k ? zs[it.k - 1] : TOP;
      drum(it.s, it.R, z, a);
      for (const t of it.tubes) t.el.setAttribute("d", prism(P, front, at(1.5, t.x, t.y, 12), null, a, b).sil);
      if (it.coil) it.coil.setAttribute("d", [[0.34, 0.1], [0.1, 0.34]].map(([u, v]) => open(Array.from({ length: 37 }, (_, i) => {
        const w = 3 * Math.sin(i * Math.PI / 6);
        return P(it.R * u + w, it.R * v - w, a + (b - a) * i / 36);
      }))).join(""));
    }
  }
  const B = register(stage, (dt) => { let on = false; for (const it of items) on = stepS(it.gap, dt) || on; draw(); return on; });
  bag.add(B.unregister);

  function aim() {
    const w = items.map((it) => FALL[Math.abs(it.k - over)] ?? 0), sum = w.reduce((a, b) => a + b, 0);
    for (const it of items) {
      it.gap.t = over < 0 ? REST[it.k] : w[it.k] / sum * drop;
      it.s.sil.classList.toggle("hi", it.k === (over < 0 ? LAST : over));
    }
    read.textContent = over < 0 ? "rest" : TEMP[over];
    B.wake();
  }
  const mid = P(0, 0, 0)[0];
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      over = -1;
      if (Math.abs(x - mid) < 100 && y > home[0] - 40 && y < home[LAST] + 60) home.forEach((h, k) => { if (over < 0 || Math.abs(y - h) < Math.abs(y - home[over])) over = k; });
      aim();
    },
    leave: () => { over = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { drop = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "quantumcomputer",
  means: "A quantum computer in its frame: the hanging tiers drop apart at the pointer, colder toward the bottom.",
  rules: [1, 3, 5, 8],
  range: [46, 62, 68],
  tour: [[200, 143], [200, 80], [200, 218], null],
  mount,
});
