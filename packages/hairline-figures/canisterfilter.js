/**
 * Canister filter, an aquarium canister filter: a round canister with the
 * stacked filter baskets inside and a lid on top carrying the two hose
 * connectors and a priming button. The pointer lifts the lid: the higher it
 * holds over the canister, the farther the lid comes off, and the baskets
 * rise after it, the top one most, so the stack fans open. At rest the lid
 * sits just ajar, bright. The slider is the farthest lift.
 *
 * The pattern: a continuous lift on one spring, fanned over the stack; the
 * hit is the rest pose's box on screen.
 */
const { Cam, circ, clamp, fit, facing, poly, prism, proj, put, ringAt, run, solid, spring, stepS, disposer, mk, pointer, register } = HL;

const R = 22, H = 52, BH = 15, FAN = [0.12, 0.3, 0.52], REST = 3;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lmax = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, H + 30 + 16], [-R, R, H + 30 + 6], [R, -R, H + 30 + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, R), disc(0, 0, R - 2), 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, R - 2), H)) }, g);
  const baskets = FAN.map(() => { const s = solid(g); return { s, slots: mk("path", { class: "nf lo" }, s.g) }; });
  // the canister's near wall, painted over the baskets so they rise out of its mouth
  const near = run(disc(0, 0, R), front);
  mk("path", { class: "sil", d: poly(ringAt(P, near, H).concat(ringAt(P, near, 0).reverse())) }, g);
  for (const z of [10, H - 12]) mk("path", { class: "nf lo", d: "M" + ringAt(P, near, z).map((p) => p.join(",")).join("L") }, g);
  const lid = solid(g), hoses = [solid(g), solid(g), solid(g)];
  lid.sil.classList.add("hi");

  const lf = spring(REST);
  let last = NaN;
  function draw() {
    const L = lf.x;
    if (L === last) return;
    last = L;
    baskets.forEach((b, j) => {
      const z0 = 2 + j * (BH + 1) + Math.max(0, L - REST) * FAN[j];
      put(b.s, prism(P, front, disc(0, 0, R - 3), disc(0, 0, R - 5), z0, z0 + BH));
      const fr = run(disc(0, 0, R - 3, 24), front);
      b.slots.setAttribute("d", [0.35, 0.6].map((t) => "M" + ringAt(P, fr, z0 + BH * t).map((p) => p.join(",")).join("L")).join(""));
    });
    const z = H + L;
    put(lid, prism(P, front, disc(0, 0, R + 1.5), disc(0, 0, R - 0.5), z, z + 6));
    put(hoses[0], prism(P, front, disc(-8, -8, 3.2, 16), disc(-8, -8, 2.2, 16), z + 6, z + 14));
    put(hoses[1], prism(P, front, disc(-12, 2, 3.2, 16), disc(-12, 2, 2.2, 16), z + 6, z + 14));
    put(hoses[2], prism(P, front, disc(7, 7, 4.5, 20), disc(7, 7, 3.5, 20), z + 6, z + 8));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(lf, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the rest pose's box on screen, which never moves
  const l = P(-R, R, 0)[0], r = P(R, -R, 0)[0], top = P(0, 0, H + 36)[1], bot = P(R, R, 0)[1];
  function setAt(p) {
    const on = p && p[0] > l && p[0] < r && p[1] > top && p[1] < bot;
    lf.t = on ? REST + clamp((bot - p[1]) / (bot - top), 0.2, 1) * (lmax - REST) : REST;
    read.textContent = on ? Math.round((1 - (lf.t - REST) / 30) * 120) * 10 + " l/h" : "rest";
    B.wake();
  }
  setAt(null);
  bag.add(pointer(stage, { move: setAt, leave: () => setAt(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "canisterfilter",
  means: "An aquarium canister filter, whose lid lifts toward the pointer and the stacked filter baskets rise after it, fanned open.",
  rules: [1, 3, 5, 6],
  range: [16, 24, 30],
  tour: [[200, 108], [200, 190], [165, 250], null],
  mount,
});
