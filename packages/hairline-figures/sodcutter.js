/**
 * Sod cutter: a walk-behind cutter on a lawn slab, a rounded engine body on
 * two wheels with its handle raised behind and its blade across the front.
 * The pointer along the lawn sets how far the blade has sliced: the cut turf
 * strip runs out to it and its end peels up toward the pointer, bright. At
 * rest a short strip is cut and the blade is bright. The slider is how
 * quickly the strip follows (a stiffer or softer spring).
 *
 * The pattern: a continuous length along one axis; the hit is on the ground.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 72, LY = 30, SX = -38, SW = 12, F = 22, FA = 55, LMIN = 22, LMAX = 104, REST = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-LX - 14, -LY, -5], [LX, LY, -5], [LX, -LY, -5], [-LX - 14, LY, -5], [-80, 0, 46], [LX, 0, 14]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-LX, -LY, LX, LY, 10, 1.6), -5, 0));
  mk("path", { class: "dash", d: open([P(SX, -SW, 0), P(LX - 6, -SW, 0)]) + open([P(SX, SW, 0), P(LX - 6, SW, 0)]) }, g);
  // the handle behind, then the body, its near wheels and the blade
  mk("path", { class: "nf sil", d: open([P(-62, -11, 18), P(-80, -11, 44), P(-80, 11, 44), P(-62, 11, 18)]) }, g);
  put(solid(g), prism(P, front, ...rings(-66, -14, -42, 14, 5, 1.2), 4, 22));
  for (const wx of [-61, -47]) {
    const w = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; w.push(P(wx + 5.5 * Math.cos(a), 15, 5.5 + 5.5 * Math.sin(a))); }
    mk("path", { class: "sil", d: poly(w) }, g);
  }
  const blade = mk("path", { class: "nf hi", d: open([P(-41, -12, 1), P(-41, 12, 1)]) }, g);
  const strip = solid(g), flap = mk("path", { class: "sil" }, g), flapCr = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(L) {
    if (L === last) return;
    last = L;
    const fc = F * Math.cos(FA * Math.PI / 180), fs = F * Math.sin(FA * Math.PI / 180), xe = SX + L - fc;
    put(strip, prism(P, front, ...rings(SX, -SW, xe, SW, 1.5, 0.6), 0, 2));
    const top = [[xe, -SW, 2], [xe, SW, 2], [xe + fc, SW, 2 + fs], [xe + fc, -SW, 2 + fs]];
    const bot = top.map(([x, y, z]) => [x + 1.2, y, z - 1.6]);
    flap.setAttribute("d", poly(hull(top.concat(bot).map((p) => P(...p)))));
    flapCr.setAttribute("d", poly(top.map((p) => P(...p))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(L) {
    const on = L !== null;
    sp.t = on ? L : REST;
    flap.classList.toggle("hi", on);
    blade.setAttribute("class", on ? "nf lo" : "nf hi");
    read.textContent = on ? Math.round(L) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < SX - 10 || x > LX + 14 || Math.abs(y) > LY + 14) { set(null); return; }
      set(clamp(x - SX + 4, LMIN, LMAX));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sodcutter",
  means: "A sod cutter on a lawn: the blade slices a turf strip out to the pointer and its end peels up there.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[183, 181], [263, 221], [290, 248], null],
  mount,
});
