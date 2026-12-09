/**
 * Twin tub washer: a wide cabinet with a control strip along the back, a big
 * wash lid and a small spin lid on top. Over the machine the spin lid swings
 * open on its back hinge and the perforated spin drum under it spins up.
 * At rest the spin lid stands ajar, bright. The slider is how many turns the
 * drum makes as it spins up.
 *
 * The pattern: one discrete open (tween) driving a hinge and a drum; the hit
 * is on the cabinet's top plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 62, D = 36, H = 40, HY = 10, LD = 23, OPEN = 1.75, AJAR = 0.16, DC = [49, 21.5], DR = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [0, 0, H + 7], [W, 0, H + 7], [38, HY, H + LD + 2], [60, HY, H + LD + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, H));
  // the control strip along the back, two timer dials on its face
  const [cr, ci] = rings(1, 1, W - 1, 8, 2.5, 0.8);
  const strip = solid(g);
  put(strip, prism(P, front, cr, ci, H, H + 7));
  const dial = (x) => { const o = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; o.push(P(x + 2.2 * Math.cos(a), 8, H + 3.5 + 2.2 * Math.sin(a))); } return poly(o); };
  mk("path", { class: "nf lo", d: dial(10) + dial(54) + seg(P(10, 8, H + 3.5), P(10, 8, H + 5.4)) + seg(P(54, 8, H + 3.5), P(55.6, 8, H + 4.6)) }, strip.g);
  // the spin drum's mouth on the top, and the perforations that turn in it
  const mouth = circ(DR, 40).map((q) => P(DC[0] + q.u, DC[1] + q.v, H));
  const rim = mk("path", { class: "nf lo", d: poly(mouth) + poly(circ(DR - 1.6, 40).map((q) => P(DC[0] + q.u, DC[1] + q.v, H - 2))) }, g);
  const holes = [0, 1, 2, 3, 4, 5].map(() => mk("circle", { class: "dot off", r: 0.9 }, g));
  // the wash lid, flat
  const [wr, wi] = rings(3, HY, 37, HY + LD, 3, 1);
  put(solid(g), prism(P, front, wr, wi, H, H + 1.2));
  // the spin lid, hinged on its back edge
  const lid = solid(g);
  const LR = rrect(39, 0, 59, LD, 3, 4);
  let lastA = NaN, lastS = NaN;
  function drawLid(a) {
    if (a === lastA) return;
    lastA = a;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (q, t) => P(q.u, HY + q.v * c - t * s, H + q.v * s + t * c);
    const top = LR.map((q) => at(q, 1.2)), bot = LR.map((q) => at(q, 0));
    lid.sil.setAttribute("d", poly(hull(top.concat(bot))));
    lid.cr.setAttribute("d", open(run(LR, (q) => q.nv > 0.3 || q.nu > 0.3).map((q) => at(q, 1.2))));
  }
  function drawDrum(sp) {
    if (sp === lastS) return;
    lastS = sp;
    holes.forEach((h, k) => {
      const t = sp + (k / 6) * Math.PI * 2, p = P(DC[0] + 4.6 * Math.cos(t), DC[1] + 4.6 * Math.sin(t), H - 4);
      h.setAttribute("cx", p[0]); h.setAttribute("cy", p[1]);
    });
  }
  const lidT = tween(AJAR), spin = tween(0.4);
  drawLid(AJAR); drawDrum(0.4);

  const B = register(stage, (_dt, now) => {
    drawLid(tval(lidT, now));
    drawDrum(tval(spin, now));
    return !tdone(lidT, now) || !tdone(spin, now);
  });
  bag.add(B.unregister);

  let act = null;
  function setActive(on) {
    if (on === act) return;
    act = on;
    const now = performance.now();
    tset(lidT, on ? OPEN : AJAR, now, 0);
    tset(spin, on ? 0.4 + turns * Math.PI * 2 : 0.4, now, on ? 120 : 0);
    lid.sil.classList.toggle("hi", !on);
    rim.classList.toggle("hi", on);
    rim.classList.toggle("lo", !on);
    read.textContent = on ? Math.round(turns * 470) + "rpm" : "rest";
    B.wake();
  }
  setActive(false);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, H);
      setActive(x > -6 && x < W + 40 && y > -6 && y < D + 40);
    },
    leave: () => setActive(false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turns = v; if (act) { read.textContent = Math.round(v * 470) + "rpm"; } }, destroy: bag.dispose };
}

hairline({
  name: "twintub",
  means: "A twin tub washer: over it the spin lid swings open on its hinge and the perforated spin drum spins up.",
  rules: [1, 4, 5, 8],
  range: [1, 3, 5],
  tour: [[232, 149], [180, 170], [262, 222], null],
  mount,
});
