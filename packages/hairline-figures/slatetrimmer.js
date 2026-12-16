/**
 * Slate trimmer: a roofer's bench trimmer, a long base with a straight
 * counter-edge and a post at one end carrying a curved blade on a pivot, a
 * long handle past the blade. The pointer is how far the cut has gone: along
 * the base toward the handle's end the blade swings down onto the edge, back
 * toward the pivot it opens. At rest it stands half open, the pivot bright.
 * The slider is how quickly the blade follows (a stiffer or softer spring).
 *
 * The pattern: a continuous angle (spotlights' spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const BL = 110, PX = 6, PZ = 19, YB = 5, OPEN = 58, SHUT = 3, REST = 30, L = 82, HL_ = 26;

/** The blade's outline in its own plane: u along the arm, w across; curved cutting edge below. */
const SHAPE = (() => {
  const top = [], bot = [];
  for (let k = 0; k <= 10; k++) { const u = (k / 10) * L; top.push([u, 4 - 1.5 * Math.sin((Math.PI * u) / L)]); bot.push([u, -3 - 6 * Math.sin((Math.PI * u) / L)]); }
  return [[-4, 3], ...top, [L + 2, 2.4], [L + HL_, 2.4], [L + HL_, -2.4], [L + 2, -2.4], ...bot.reverse(), [-4, -3]];
})();

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const tip = [PX + (L + HL_) * Math.cos(rad(OPEN)), YB, PZ + (L + HL_) * Math.sin(rad(OPEN))];
  fit(C, [[0, -14, 0], [BL, 14, 0], [BL, -14, 0], [0, 14, 0], tip, [BL, 0, 20]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let [r, i] = rings(0, -14, BL, 14, 3, 1.4);
  put(solid(g), prism(P, front, r, i, 0, 9));
  [r, i] = rings(0, -5, 12, 4, 2, 0.8);
  put(solid(g), prism(P, front, r, i, 9, 24));
  [r, i] = rings(12, -3, BL - 6, YB - 0.6, 0.8, 0.5);
  put(solid(g), prism(P, front, r, i, 9, 13));
  const back = mk("path", { class: "nf lo" }, g), blade = mk("path", { class: "sil" }, g);
  const pin = mk("circle", { r: 2.4, class: "dot" }, g);
  place(pin, P(PX, YB + 1.6, PZ));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  const outline = (th, y) => SHAPE.map(([u, w]) => P(PX + u * Math.cos(th) - w * Math.sin(th), y, PZ + u * Math.sin(th) + w * Math.cos(th)));
  function draw() {
    const key = sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const th = rad(sp.x), radii = SHAPE.map(() => 1.2);
    back.setAttribute("d", poly(fillet(outline(th, YB), radii)));
    blade.setAttribute("d", poly(fillet(outline(th, YB + 1.6), radii)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(t) {
    const on = t !== null;
    sp.t = on ? t : REST;
    blade.classList.toggle("hi", on);
    pin.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      set(Math.abs(y) < 50 && x > -20 && x < BL + 30 ? Math.round(lerp(OPEN, SHUT, clamp((x - 14) / (BL - 24), 0, 1))) : null);
    },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "slatetrimmer",
  means: "A slate trimmer on its bench: the curved blade swings down onto the edge as the pointer moves toward its handle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 215], [256, 271], [200, 240], null],
  mount,
});
