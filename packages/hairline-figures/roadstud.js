/**
 * Road stud: a cat's eye, a rounded rubber pad set in the road with a
 * tapered hump in its middle and a reflector lens on the end facing the
 * traffic. The pointer is the wheel: over the stud the hump dips into its pad,
 * deepest at the middle, falling off toward the rim to a floor. At rest it
 * stands proud, the lens bright. The slider is the deepest dip.
 *
 * The pattern: a continuous press (terrain's falloff, on one part); the hit is
 * on the pad's top plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, ringAt, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PT = 5, H = 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let DIP = value;
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-34, -22, 0], [34, 22, 0], [34, -22, 0], [-34, 22, 0], [0, 0, PT + H]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the road joint the stud is set in, behind the pad
  mk("path", { class: "dash", d: open([P(-58, 0, 0), P(-36, 0, 0)]) + open([P(36, 0, 0), P(58, 0, 0)]) }, g);
  const [pr, pi] = rings(-34, -22, 34, 22, 12, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, PT));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-25, -15, 25, 15, 8, 8), PT)) }, g);
  const hump = solid(g), lens = mk("path", { class: "nf hi" }, g), cells = mk("path", { class: "nf lo" }, g);
  const foot = rrect(-22, -12, 22, 12, 6, 6), top = rrect(-13, -8, 13, 8, 4, 6), inner = rrect(-12, -7, 12, 7, 3, 6);
  const dip = spring(0);
  let last = NaN, act = false;

  function draw() {
    const d = Math.round(dip.x * 100) / 100;
    if (d === last) return;
    last = d;
    const z1 = PT + H - d;
    put(hump, { sil: poly(hull(ringAt(P, foot, PT).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) });
    // the lens on the +x slope, between foot (x 22) and top (x 13)
    const on = (f, y) => P(22 - 9 * f, y, PT + (z1 - PT) * f);
    const q = [on(0.2, -7), on(0.2, 7), on(0.78, 5.5), on(0.78, -5.5)];
    lens.setAttribute("d", poly(fillet(q, [1.2, 1.2, 1.2, 1.2], 3)));
    let c = "";
    for (const y of [-3.5, 0, 3.5]) c += open([on(0.3, y), on(0.68, y * 0.8)]);
    cells.setAttribute("d", c);
  }

  const B = register(stage, (dt) => { const m = stepS(dip, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], PT), r = Math.hypot(x / 1.5, y);
      if (r > 26) { set(0, false); return; }
      const f = r < 8 ? 1 : Math.max(0.3, 1 - (r - 8) / 22);
      set(DIP * f, true);
    },
    leave: () => set(0, false),
  }));
  function set(d, on) {
    dip.t = clamp(d, 0, H - 3);
    act = on;
    hump.sil.classList.toggle("hi", act);
    lens.classList.toggle("hi", !act);
    read.textContent = act ? `${Math.round(dip.t * 1.5)} mm` : "rest";
    B.wake();
  }
  bag.add(() => svg.replaceChildren());
  set(0, false);
  return { set: (v) => { DIP = v; }, destroy: bag.dispose };
}

hairline({
  name: "roadstud",
  means: "A cat's-eye road stud: the reflector hump dips into its rubber pad under the pointer, deepest at the middle.",
  rules: [1, 3, 5, 9],
  range: [4, 8, 10],
  tour: [[200, 155], [224, 191], [164, 114], null],
  mount,
});
