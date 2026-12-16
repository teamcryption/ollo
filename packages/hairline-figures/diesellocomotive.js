/**
 * Diesel locomotive: a road switcher on two bogies, a long hood with a
 * radiator fan in its roof and a tall cab at the near end with a headlight on
 * its nose. The pointer's place along the locomotive sets the throttle: the
 * fan spins up on a spring and the headlight brightens. At rest the fan is
 * still and its ring is the bright mark. The slider is how far the throttle
 * reaches.
 */
const {
  Cam, clamp, fit, facing, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, unproj,
} = HL;

const L = 120, W = 24, DECK = 12, HOOD = 31, CAB = 41, FX = 34, FY = 12, FR = 8.5, MAX = 1800;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, CAB], [0, W, 0], [0, 0, HOOD], [L, W, CAB]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // bogies with their wheels, then the deck
  for (const x0 of [10, 78]) {
    const [r, i] = rings(x0, 3, x0 + 32, W - 3, 4, 1.2);
    put(solid(g), prism(P, front, r, i, 2, 8));
    let d = "";
    for (const wx of [x0 + 8, x0 + 24]) {
      const c = [];
      for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; c.push(P(wx + 5 * Math.cos(a), W - 2.5, 5 + 5 * Math.sin(a))); }
      d += poly(c);
    }
    mk("path", { d }, g);
  }
  const [dr, di] = rings(-2, -1, L + 2, W + 1, 3, 1.2);
  put(solid(g), prism(P, front, dr, di, 8, DECK));

  // the long hood, its fan, then the cab nearest the viewer
  const [hr, hi] = rings(4, 5, 92, W - 5, 4, 1.4);
  put(solid(g), prism(P, front, hr, hi, DECK, HOOD));
  const fanRing = [];
  for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; fanRing.push(P(FX + FR * Math.cos(a), FY + FR * Math.sin(a), HOOD)); }
  const fan = mk("path", { class: "nf", d: poly(fanRing) }, g);
  const blades = mk("path", { class: "nf lo" }, g);
  const [cr, ci] = rings(92, 2, L - 2, W - 2, 4, 1.4);
  put(solid(g), prism(P, front, cr, ci, DECK, CAB));
  const [rr, ri] = rings(90, 0, L, W, 3, 1);
  put(solid(g), prism(P, front, rr, ri, CAB, CAB + 2));
  // the nose: two windows on the cab's end and the headlight under them
  const win = (y0, y1) => poly([[y0, 30], [y1, 30], [y1, 37], [y0, 37]].map(([y, z]) => P(L - 2, y, z)));
  mk("path", { class: "nf lo", d: win(5, 10.5) + win(13.5, 19) }, g);
  const lamp = [];
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; lamp.push(P(L - 2, W / 2 + 2.6 * Math.cos(a), 23 + 2.6 * Math.sin(a))); }
  const light = mk("path", { class: "nf", d: poly(lamp) }, g);

  const rpm = spring(0);
  let ang = 0.35, last = NaN;
  function draw() {
    const a = Math.round(ang * 100) / 100;
    if (a === last) return;
    last = a;
    let d = "";
    for (let k = 0; k < 5; k++) {
      const t = a + (k / 5) * Math.PI * 2;
      d += seg(P(FX, FY, HOOD), P(FX + (FR - 1) * Math.cos(t), FY + (FR - 1) * Math.sin(t), HOOD));
    }
    blades.setAttribute("d", d);
  }
  const B = register(stage, (dt) => {
    const m = stepS(rpm, dt);
    ang += (rpm.x / 60) * dt * 0.5;
    draw();
    return m || rpm.x > 1;
  });
  bag.add(B.unregister);

  let on = null;
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, DECK);
    if (!(wx > -10 && wx < L + 10 && wy > -14 && wy < W + 14)) return leave();
    const t = clamp((wx + 6) / (L + 12), 0, 1);
    rpm.t = lerp(300, MAX, t) * reach / 100;
    if (on !== true) { on = true; fan.classList.remove("hi"); light.classList.add("hi"); }
    read.textContent = Math.round(rpm.t / 10) * 10 + " rpm";
    B.wake();
  }
  function leave() {
    rpm.t = 0;
    if (on !== false) { on = false; fan.classList.add("hi"); light.classList.remove("hi"); }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  draw();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "diesellocomotive",
  means: "A diesel locomotive on two bogies: the pointer along it opens the throttle, the radiator fan spins up and the headlight brightens.",
  rules: [1, 3, 5, 8],
  range: [20, 100, 100],
  tour: [[120, 150], [200, 134], [290, 165], null],
  mount,
});
