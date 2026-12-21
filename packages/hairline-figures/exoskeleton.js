/**
 * Exoskeleton: a worker in a powered frame suit standing on a mat, a back
 * plate and hip belt, frame bars down the outside of each leg with joint
 * caps at hip and knee, holding a slatted crate out in front, a second crate
 * waiting on the floor. The pointer's height sets the lift: the crate rises
 * from the knees to the chest on a spring and the arms follow. At rest the
 * crate is held half way, bright. The slider is the reach of the lift.
 *
 * The pattern: one continuous value; the pointer's screen y against a fixed
 * band sets the spring's target, never the pose on screen.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SC = 3.5, CZ0 = 12, CZ1 = 30, REST = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, SC);
  fit(C, [[-14, -10, -3], [26, 22, -3], [26, -10, -3], [-14, 22, -3], [0, 0, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const circle = (c, r) => { const o = []; for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; o.push([c[0] + r * SC * Math.cos(a), c[1] + r * SC * Math.sin(a)]); } return o; };
  const cap = (a, b, r) => poly(hull(circle(P(...a), r).concat(circle(P(...b), r))));
  const limb = (parent) => { const s = solid(parent); s.cr.remove(); return s.sil; };
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return { s, ri }; };

  box(-14, -10, 26, 22, -3, 0, 3, 1.4);
  // back plate of the suit, then the legs with their frame bars and joint caps
  const back = box(-5, -6, 5, -3, 26, 50, 1.6, 0.7);
  mk("path", { class: "nf lo", d: seg(P(-3, -6, 30), P(-3, -6, 46)) + seg(P(3, -6, 30), P(3, -6, 46)) }, back.s.g);
  for (const sx of [-1, 1]) {
    limb(g).setAttribute("d", cap([sx * 3, 0, 27], [sx * 3, 0, 2], 2.2));
    mk("path", { class: "nf lo", d: cap([sx * 5.6, 0, 27], [sx * 5.6, 0, 3], 0.7) }, g);
    [27, 14].forEach((z) => mk("path", { class: "", d: poly(circle(P(sx * 5.6, 0, z), 1.3)) }, g));
  }
  const torso = box(-6, -3, 6, 3, 25, 46, 2.5, 1);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(torso.ri, front), 29)) }, torso.s.g);
  mk("path", { class: "", d: poly(circle(P(0, 0, 51), 4.6)) }, g);
  mk("path", { class: "nf lo", d: open(circle(P(0, 1.5, 51.5), 3).slice(1, 8)) }, g);

  const farArm = limb(g), farBar = mk("path", { class: "nf lo" }, g);
  const crate = solid(g), slats = mk("path", { class: "nf lo" }, crate.g);
  const nearArm = limb(g), nearBar = mk("path", { class: "nf lo" }, g);
  crate.sil.classList.add("hi");
  box(13, 6, 25, 17, 0, 10, 1.4, 0.7);
  const floorSlats = mk("path", { class: "nf lo" }, g);
  floorSlats.setAttribute("d", [3.5, 6.5].map((z) => seg(P(13.5, 17, z), P(24.5, 17, z)) + seg(P(25, 6.5, z), P(25, 16.5, z))).join(""));

  const t = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const cz = lerp(CZ0, CZ1, v), [r, i] = rings(-8, 5, 8, 15, 1.4, 0.7);
    put(crate, prism(P, front, r, i, cz, cz + 10));
    slats.setAttribute("d", [3.5, 6.5].map((z) => seg(P(-7.5, 15, cz + z), P(7.5, 15, cz + z)) + seg(P(8, 5.5, cz + z), P(8, 14.5, cz + z))).join(""));
    const arm = (sx) => { const sh = [sx * 7, 0, 44], hand = [sx * 8.6, 10, cz + 6], el = [sx * 8.4, 4, (44 + cz + 6) / 2 - 4]; return [cap(sh, el, 1.8) + cap(el, hand, 1.6), seg(P(sh[0] + sx * 1.8, sh[1], sh[2]), P(el[0] + sx * 1.8, el[1], el[2])) + seg(P(el[0] + sx * 1.8, el[1], el[2]), P(hand[0] + sx * 1.6, hand[1] - 2, hand[2]))]; };
    const [fa, fb] = arm(-1), [na, nb] = arm(1);
    farArm.setAttribute("d", fa); farBar.setAttribute("d", fb); nearArm.setAttribute("d", na); nearBar.setAttribute("d", nb);
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band beside the figure; higher pointer, higher lift
  const yLo = P(0, 10, CZ0)[1] + 20, yHi = P(0, 10, CZ1 + 10)[1] - 10, cx = P(0, 5, 30)[0];
  function move([sx, sy]) {
    if (Math.abs(sx - cx) > 110 || sy < yHi - 30 || sy > yLo + 40) return leave();
    t.t = clamp((yLo - sy) / (yLo - yHi), 0, 1) * reach;
    read.textContent = Math.round(lerp(6, 30, t.t)) + " kg";
    B.wake();
  }
  function leave() { t.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "exoskeleton",
  means: "A worker in an exoskeleton frame: the higher the pointer, the higher the crate is lifted, from the knees up to the chest.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[175, 202], [175, 141], [175, 74], null],
  mount,
});
