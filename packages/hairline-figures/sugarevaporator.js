/**
 * Sugar evaporator: a maple-sugaring arch, a long firebox with its door on
 * the near end and a smokestack at the back, and the flat pan on top, split
 * by baffles into channels the sap winds through as it boils down. The
 * pointer picks a channel along the pan: its syrup stands highest and the
 * levels fall off on either side, staggered from it. At rest the levels climb
 * toward the draw-off end, which is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the fixed
 * plane of the pan's rim. Paint: pan, then each channel's syrup and the baffle
 * in front of it, then the pan's near walls again over the lot.
 */
const {
  Cam, clamp, fit, facing, fillet, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, PX0 = 15.2, PX1 = 108.8, W = (PX1 - PX0) / N, PY = 14.8, Z0 = 28, Z1 = 38;
const REST = [2.4, 3.6, 3, 4.8, 6, 8], FAV = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, -16, 0], [112, 16, 0], [0, 16, 0], [112, -16, 0], [6, 0, 86], [110, 16, Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the arch: firebox, its door on the near end, the stack and its cap
  const [fr, fi] = rings(0, -15, 112, 15, 3, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, Z0));
  const door = fillet([[-8, 4], [8, 4], [8, 17], [-8, 17]], [2, 2, 2, 2], 3).map(([y, z]) => P(112, y, z));
  mk("path", { class: "nf lo", d: poly(door) + seg(P(112, -5, 10.5), P(112, 5, 10.5)) }, g);
  const [sr, si] = rings(-0.5, -6.5, 12.5, 6.5, 6.5, 1);
  put(solid(g), prism(P, front, sr, si, Z0, 82));
  const [cr, ci] = rings(-2.5, -8.5, 14.5, 8.5, 8.5, 1);
  put(solid(g), prism(P, front, cr, ci, 82, 86));
  // the pan
  const [pr, pi] = rings(14, -16, 110, 16, 2.5, 1);
  put(solid(g), prism(P, front, pr, pi, Z0, Z1));
  const chans = [];
  for (let k = 0; k < N; k++) {
    const x0 = PX0 + k * W + (k ? 0.4 : 0), x1 = PX0 + (k + 1) * W - 0.4;
    const surf = mk("path", {}, g);
    const baffle = k < N - 1 ? mk("path", { class: "lo", d: poly([P(x1 + 0.4, -PY, Z1), P(x1 + 0.4, PY, Z1), P(x1 + 0.4, PY, Z0), P(x1 + 0.4, -PY, Z0)]) }, g) : null;
    chans.push({ ring: rrect(x0, -PY, x1, PY, 1.2, 3), surf, baffle, h: tween(REST[k]), last: NaN });
  }
  // the pan's near walls over the syrup, then its rim crease
  const near = run(pr, front);
  mk("path", { class: "sil", d: poly(ringAt(P, near, Z1).concat(ringAt(P, near, Z0).reverse())) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, pi, Z1)) }, g);

  function drawChan(c, h) {
    if (h === c.last) return;
    c.last = h;
    c.surf.setAttribute("d", poly(ringAt(P, c.ring, Z0 + h)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    chans.forEach((c) => { drawChan(c, tval(c.h, now)); if (!tdone(c.h, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z1);
    if (x < 8 || x > 118 || Math.abs(y) > 26) return -1;
    return clamp(Math.floor((x - PX0) / W), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    chans.forEach((c, k) => {
      const h = a < 0 ? REST[k] : clamp(9.4 - 2.6 * Math.abs(k - a), 1.2, 9.4);
      tset(c.h, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.surf.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(2 + 64 * Math.pow(a / (N - 1), 1.6)) + " °Brix";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sugarevaporator",
  means: "A maple evaporator: the syrup stands highest in the pan's channel under the pointer and falls off along the pan.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[166, 148], [197, 165], [232, 184], null],
  mount,
});
