/**
 * Ball mill: a shell-supported grinding drum lying on two riding rings, each
 * ring on its pair of rollers, a feed spout at the far end and the open
 * discharge end facing us, the steel balls heaped inside it. The pointer's
 * nearness is the mill's speed: the shell turns, its liner bars sweep past
 * and the charge climbs the rising side and tumbles. At rest the drum stands
 * still with the charge flat in its foot, the discharge rim bright. The
 * slider is the top speed.
 *
 * The pattern: a continuous rate on a spring, read from the pointer's
 * distance to the drum's fixed centre on screen.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 20, ZC = 36, XE = 74, REACH = 160;
const SLOTS = [[-6, 3], [-2, 3], [2, 3], [6, 3], [-4, 6.6], [0, 6.6], [4, 6.6], [-2, 10.2], [2, 10.2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-10, -26, 0], [84, -26, 0], [84, 26, 0], [-10, 26, 0], [-8, 0, 58], [74, -23, ZC + 23], [74, 23, ZC + 23]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ringX = (x, y, z, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  /** A round body along x, from x0 to x1. */
  const drum = (x0, x1, y, z, r) => { const s = solid(g); put(s, { sil: poly(hull(ringX(x0, y, z, r).concat(ringX(x1, y, z, r)))), crease: open([P(x0 + 0.6, y, z + r * 0.75), P(x1 - 0.6, y, z + r * 0.75)]) }); return s; };

  // the base, the rollers on their blocks, far row first
  box(-10, -26, 84, 26, 0, 4, 3, 1.2);
  for (const y of [-12, 12]) for (const x of [16, 58]) { box(x - 6, y - 5, x + 6, y + 5, 4, 7, 2, 0.8); drum(x - 4, x + 4, y, 10.7, 5); }
  // the feed spout, then the shell between its riding rings
  drum(-8, 7, 0, 46, 5);
  drum(6, 14, 0, ZC, R);
  drum(14, 18, 0, ZC, R + 3);
  drum(18, 56, 0, ZC, R);
  const bars = mk("path", { class: "nf lo" }, g);
  drum(56, 60, 0, ZC, R + 3);
  const nearEnd = drum(60, XE, 0, ZC, R);
  const rim = mk("path", { class: "nf", d: poly(ringX(XE + 0.2, 0, ZC, 15)) }, nearEnd.g);
  const balls = SLOTS.map(() => mk("path", { class: "" }, g));

  const sp = spring(0);
  let rot = 0, over = null, last = "";
  const view = [0.61, 0.61, 0.5];
  function draw() {
    const rate = Math.max(0, sp.x), lean = clamp(rate / 26, 0, 1) * 0.75, key = rot.toFixed(3) + lean.toFixed(3);
    if (key === last) return;
    last = key;
    let d = "";
    for (let j = 0; j < 8; j++) {
      const t = rot + (j * Math.PI) / 4, ny = Math.cos(t), nz = Math.sin(t);
      if (view[1] * ny + view[2] * nz > 0.15) d += seg(P(20, R * ny, ZC + R * nz), P(54, R * ny, ZC + R * nz));
    }
    bars.setAttribute("d", d);
    // the charge: slots in the drum's foot, leaned up the rising side, each ball jostling
    SLOTS.forEach(([u, v], i) => {
      const w = u + 1.1 * lean * Math.sin(rot * 3 + i * 2.1), a = -Math.PI / 2 + lean, r0 = 13.6 - v;
      const y = r0 * Math.cos(a) + w * -Math.sin(a), z = r0 * Math.sin(a) + w * Math.cos(a);
      balls[i].setAttribute("d", poly(ringX(XE + 0.4, y, ZC + z, 1.8, 16)));
    });
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt), rate = Math.max(0, sp.x);
    rot += (dt * rate * 2 * Math.PI) / 60;
    draw();
    return m || rate > 0.05;
  });
  bag.add(B.unregister);

  function aim(p) {
    let rate = 0, on = false;
    if (p) {
      const c = P(40, 0, ZC), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < REACH) { on = true; rate = lerp(4, top, clamp(1 - d / REACH, 0, 1)); }
    }
    sp.t = rate;
    rim.classList.toggle("hi", !on);
    balls.forEach((b) => b.classList.toggle("hi", on));
    read.textContent = on ? Math.round(rate) + " rpm" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: (p) => { over = p; aim(p); }, leave: () => { over = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "ballmill",
  means: "A ball mill on its riding rings: the drum turns faster as the pointer nears and the ball charge climbs and tumbles.",
  rules: [1, 3, 5, 8],
  range: [10, 18, 26],
  tour: [[205, 106], [240, 200], [160, 170], null],
  mount,
});
