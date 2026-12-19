/**
 * Disinfectant jar: a tall glass jar on a round foot, filled to a line with
 * the blue liquid, a lid with a knob, and three combs standing in the tray
 * that hangs from the lid. The pointer's height over the jar is where the
 * lid comes up to, on a spring, and the combs rise out of the liquid with it,
 * clamped to the tray's reach. At rest the lid sits just open, the comb tops
 * showing, and the liquid's line is bright. The slider is the tray's reach.
 *
 * The pattern: a continuous input driving one part (spring); the hit is the
 * pointer's height on the jar's own column, from fixed screen points.
 */
const {
  Cam, circ, clamp, fit, facing, lerp, open, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 16, FOOT = 4, RIM = 54, LIQ = 42, CH = 30, MAXL = 34, REST = 9;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-R - 2, -R - 2, 0], [R + 2, R + 2, 0], [R + 2, -R - 2, 0], [-R - 2, R + 2, 0], [0, 0, RIM + MAXL + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, disc(R + 2), disc(R + 0.8), 0, FOOT));
  const jar = solid(g);
  put(jar, prism(P, front, disc(R), disc(R - 1.4), FOOT, RIM));
  const liquid = mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(R), front), LIQ)) }, jar.g);

  const combs = [-6, 0, 6].map((y) => {
    const s = solid(g), teeth = mk("path", { class: "nf lo" }, s.g);
    return { y, s, teeth, ring: rings(-11, y - 0.7, 11, y + 0.7, 0.6, 0.3) };
  });
  const lid = solid(g), knob = solid(g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const L = Math.round(sp.x * 50) / 50;
    if (L === last) return;
    last = L;
    const z = RIM + L, top = z - 1, bot = top - CH, lo = Math.max(bot, RIM);
    for (const c of combs) {
      if (top <= RIM + 0.2) { c.s.sil.setAttribute("d", ""); c.s.cr.setAttribute("d", ""); c.teeth.setAttribute("d", ""); continue; }
      put(c.s, prism(P, front, c.ring[0], c.ring[1], lo, top));
      const tt = Math.min(top - 8, bot + 18);
      let d = tt > lo ? seg(P(-11, c.y + 0.7, tt), P(11, c.y + 0.7, tt)) : "";
      for (let x = -9; x <= 9; x += 2) if (tt > lo) d += seg(P(x, c.y + 0.7, lo), P(x, c.y + 0.7, tt));
      c.teeth.setAttribute("d", d);
    }
    put(lid, prism(P, front, disc(R + 1.5), disc(R), z, z + 4));
    put(knob, prism(P, front, disc(4, 20), disc(3, 20), z + 4, z + 8));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(0, 0, 0), unit = base[1] - P(0, 0, 1)[1];
  function aim(on, p) {
    let L = REST;
    if (on) {
      const z = (base[1] - p[1]) / unit;
      on = Math.abs(p[0] - base[0]) < 120 && z > -10 && z < RIM + MAXL + 40;
      if (on) L = clamp(z - RIM, REST, Math.min(reach, MAXL));
    }
    sp.t = L;
    lid.sil.classList.toggle("hi", on);
    liquid.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(L * 0.4) + "cm" : "rest";
    B.wake();
  }
  aim(false);
  bag.add(pointer(stage, { move: (p) => aim(true, p), leave: () => aim(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "disinfectantjar",
  means: "A jar of disinfectant holding combs in a tray: the lid and the combs rise out of the liquid to the pointer's height.",
  rules: [1, 3, 5, 6],
  range: [18, 26, 34],
  tour: [[200, 150], [200, 90], [200, 40], null],
  mount,
});
