/**
 * Hoosier cabinet: a base of drawers and doors on short legs, a deep
 * worktop, a back panel and a shallow upper cabinet with side doors and a
 * slatted tambour in the middle. The pointer's nearness rolls the tambour up
 * on a spring to show the flour bin and its sifter. At rest the tambour is
 * lifted a little, bright. The slider is how far it may roll.
 *
 * The pattern: one part answering the pointer's distance (a falloff to a floor).
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 60, YB = 26, YU = 14, TX0 = 21, TX1 = 39, TZ0 = 54, TZ1 = 80, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, near = -1;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-2, -2, 0], [X + 2, YB + 4, 0], [X + 2, -2, 98], [-2, YU + 2, 98], [X + 2, YB + 4, 38], [-2, YB + 4, 38]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const slab = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  for (const [x, y] of [[1, 1], [X - 4, 1], [1, YB - 4], [X - 4, YB - 4]]) slab(x, y, x + 3, y + 3, 1, 0.5, 0, 4);
  slab(0, 0, X, YB, 2, 1, 4, 36);
  mk("path", { class: "nf lo", d: open([P(1.5, YB, 29), P(X - 1.5, YB, 29)]) + open([P(X / 2, YB, 5), P(X / 2, YB, 35)]) + open([P(X / 2 - 5, YB, 18), P(X / 2 - 5, YB, 24)]) + open([P(X / 2 + 5, YB, 18), P(X / 2 + 5, YB, 24)]) }, g);
  slab(-2, -2, X + 2, YB + 4, 1.5, 0.8, 36, 38.5);
  slab(0, 0, X, 2, 0.8, 0.4, 38.5, 50);
  slab(0, 0, X, YU, 2, 1, 50, 94);
  slab(-2, -2, X + 2, YU + 2, 1.5, 0.8, 94, 97);
  mk("path", { class: "nf lo", d: open([P(20, YU, 51.5), P(20, YU, 92.5)]) + open([P(40, YU, 51.5), P(40, YU, 92.5)]) + open([P(20, YU, 82), P(40, YU, 82)]) }, g);

  // the recess, then the flour bin and its sifter standing in it
  mk("path", { d: poly([P(TX0, YU, TZ0), P(TX1, YU, TZ0), P(TX1, YU, TZ1), P(TX0, YU, TZ1)]) }, g);
  const F = (pts) => poly(pts.map(([x, z]) => P(x, YU - 2, z)));
  const bin = mk("path", { d: F([[24, 66], [36, 66], [36, 78], [24, 78]]) + F([[24, 66], [36, 66], [32, 60], [28, 60]]) + F([[27, 56], [33, 56], [33, 60], [27, 60]]) }, g);
  mk("path", { class: "nf lo", d: open([P(33, YU - 2, 58), P(35.5, YU - 2, 58), P(35.5, YU - 2, 61)]) }, g);

  const tam = mk("path", { class: "sil hi" }, g), slats = mk("path", { class: "nf lo" }, g);
  let last = NaN;
  function draw(lift) {
    if (Math.abs(lift - last) < 0.01) return;
    last = lift;
    const z0 = TZ0 + lift;
    tam.setAttribute("d", poly([P(TX0, YU + 0.6, z0), P(TX1, YU + 0.6, z0), P(TX1, YU + 0.6, TZ1), P(TX0, YU + 0.6, TZ1)]));
    let d = "";
    for (let z = z0 + 2.6; z < TZ1 - 0.5; z += 2.6) d += open([P(TX0 + 0.8, YU + 0.6, z), P(TX1 - 0.8, YU + 0.6, z)]);
    slats.setAttribute("d", d);
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(X / 2, YU, 66);
  function aim() {
    const f = near < 0 ? 0 : near < 50 ? 1 : clamp(1 - (near - 50) / 110, 0.12, 1);
    sp.t = near < 0 ? REST : REST + (max - REST) * f;
    read.textContent = near < 0 ? "rest" : Math.round(sp.t * 1.5) + "cm";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { near = Math.hypot(sx - mid[0], sy - mid[1]); aim(); },
    leave: () => { near = -1; aim(); },
  }));
  bag.add(() => { bin.remove(); svg.replaceChildren(); });
  return { set: (v) => { max = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "hoosiercabinet",
  means: "A Hoosier kitchen cabinet: as the pointer nears, the slatted tambour rolls up to show the flour bin and its sifter.",
  rules: [1, 3, 5, 6],
  range: [10, 24, 25],
  tour: [[200, 128], [176, 60], [227, 260], null],
  mount,
});
