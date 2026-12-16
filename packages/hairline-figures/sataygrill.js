/**
 * Satay grill: a long charcoal trough on four short legs, skewers of meat laid
 * across it with their sticks running out both sides, and a bed of coals in
 * the gaps between them. The pointer is the fan: the coals under it heap up
 * and flare, falling off along the trough, and the coal it is over is bright.
 * At rest the coals smoulder low, one bright near the left. The slider is how
 * hard the fan blows.
 *
 * The pattern: a continuous position on a spring (terrain); the hit is on the
 * trough's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 84, W = 24, Z0 = 8, TOP = 22, S = 2.85, SY0 = -10, SY1 = 34;
const SK = [10, 26, 42, 58, 74], CX = [18, 34, 50, 66], CY = [7, 17], MEAT = [4, 10.5, 17], REST_X = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let mul = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, SY0, 0], [L, SY1, 0], [L, SY0, TOP + 14], [0, SY1, TOP + 14], [0, 0, 0], [L, W, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cap = (a, b, r) => {
    const pa = P(...a), pb = P(...b), pts = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r * S, s = Math.sin(t) * r * S; pts.push([pa[0] + c, pa[1] + s], [pb[0] + c, pb[1] + s]); }
    return poly(hull(pts));
  };
  // legs, then the trough with its opening
  for (const [lx, ly] of [[3, 2], [3, W - 6], [L - 7, 2], [L - 7, W - 6]]) {
    const [r, i] = rings(lx, ly, lx + 4, ly + 4, 1.5, 0.6);
    put(solid(g), prism(P, front, r, i, 0, Z0 + 2));
  }
  const [br, bi] = rings(0, 0, L, W, 5, 1.4);
  const body = solid(g);
  put(body, prism(P, front, br, bi, Z0, TOP));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(3.2, 3.2, L - 3.2, W - 3.2, 3, 6), TOP)) }, body.g);

  // coals and skewers, far to near along x
  const coals = [];
  const items = [];
  CX.forEach((x) => CY.forEach((y) => items.push({ x, y, coal: true })));
  SK.forEach((x) => items.push({ x, y: 0, coal: false }));
  items.sort((a, b) => a.x - b.x || a.y - b.y);
  for (const it of items) {
    if (it.coal) { coals.push({ x: it.x, y: it.y, s: solid(g), last: NaN }); continue; }
    mk("path", { class: "sil", d: cap([it.x, SY0, TOP + 3], [it.x, SY1, TOP + 3], 0.7) }, g);
    for (const my of MEAT) {
      const [r, i] = rings(it.x - 2.5, my, it.x + 2.5, my + 5, 1.3, 0.6);
      put(solid(g), prism(P, front, r, i, TOP + 0.6, TOP + 5.4));
    }
  }
  const fx = spring(REST_X), amp = spring(0.25);
  let over = null;
  const fall = (d) => Math.max(0.12, Math.exp(-((d / 17) ** 2)));
  function draw() {
    for (const c of coals) {
      const h = Math.round((1.4 + mul * amp.x * 8.5 * fall(Math.abs(c.x - fx.x)) * (c.y > 10 ? 1 : 0.8)) * 50) / 50;
      if (h === c.last) continue;
      c.last = h;
      const [r, i] = rings(c.x - 4.5, c.y - 3.3, c.x + 4.5, c.y + 3.3, 3, 1);
      put(c.s, prism(P, front, r, i, TOP - 1, TOP + h));
    }
  }
  const B = register(stage, (dt) => { const a = stepS(fx, dt), b = stepS(amp, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const x = over ?? REST_X;
    fx.t = x; amp.t = over === null ? 0.25 : 1;
    let near = 0;
    CX.forEach((cx, k) => { if (Math.abs(cx - x) < Math.abs(CX[near] - x)) near = k; });
    coals.forEach((c) => c.s.sil.classList.toggle("hi", c.x === CX[near] && c.y > 10));
    read.textContent = over === null ? "rest" : `${Math.round((420 + 200 * mul - 3 * Math.abs(CX[near] - 42)) / 10) * 10}°C`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      over = x < -4 || x > L + 4 || y < SY0 - 2 || y > SY1 + 2 ? null : clamp(x, CX[0], CX[CX.length - 1]);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { mul = v; coals.forEach((c) => { c.last = NaN; }); draw(); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "sataygrill",
  means: "A satay grill: the pointer fans the coals between the skewers, and they heap up and flare hotter under it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[142, 110], [206, 142], [238, 158], null],
  mount,
});
