/**
 * Hammer mill: a farm hammer mill, a round grinding drum lying on its
 * cradle over a skid, a belt pulley on the far end, a feed hopper on top and
 * the inspection end facing us, where the rotor and its four swinging
 * hammers show. The pointer's nearness is the mill's speed: the rotor spins
 * up inside the drum. At rest the rotor stands still and the end rim is
 * bright. The slider is the top speed.
 *
 * The pattern: a continuous rate on a spring, read from the pointer's
 * distance to the drum's fixed centre on screen.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 22, ZC = 40, X1 = 50, REACH = 160, HZ = ZC + R + 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-14, -26, 0], [66, -26, 0], [66, 26, 0], [-14, 26, 0], [8, -16, HZ], [42, 16, HZ], [42, -16, HZ], [X1, R, ZC]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ringX = (x, y, z, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const drum = (x0, x1, z, r) => { const s = solid(g); put(s, { sil: poly(hull(ringX(x0, 0, z, r).concat(ringX(x1, 0, z, r)))), crease: open([P(x0 + 0.6, 0, z + r * 0.8), P(x1 - 0.6, 0, z + r * 0.8)]) }); return s; };

  // the skid, the cradle, the pulley, then the drum and its hopper
  box(-12, -24, 66, 24, 0, 4, 3, 1.2);
  for (const x of [8, 40]) box(x - 5, -15, x + 5, 15, 4, ZC - 12, 2, 0.8);
  drum(-8, 0, ZC, 11);
  drum(0, X1, ZC, R);
  const foot = rrect(15, -9, 35, 9, 3, 6), tp = rrect(8, -16, 42, 16, 4, 6), inner = rrect(9.6, -14.4, 40.4, 14.4, 2.4, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZC + R - 3).concat(ringAt(P, tp, HZ)))), crease: poly(ringAt(P, inner, HZ)) });
  // the inspection end: its rim, then the rotor
  const rim = mk("path", { class: "nf", d: poly(ringX(X1 + 0.2, 0, ZC, R - 3, 48)) }, g);
  const rotor = mk("path", { class: "nf" }, g);

  const sp = spring(0);
  let rot = 0.3, over = null, last = NaN;
  function draw() {
    if (rot === last) return;
    last = rot;
    let d = poly(ringX(X1 + 0.4, 0, ZC, 4.5, 20));
    for (let k = 0; k < 4; k++) {
      const t = rot + (k * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t), w = 1.8;
      const pt = (r, o) => P(X1 + 0.4, r * c - o * s, ZC + r * s + o * c);
      d += poly([pt(5.5, -w), pt(16, -w), pt(16.8, 0), pt(16, w), pt(5.5, w)]);
    }
    rotor.setAttribute("d", d);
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
      const c = P(X1 / 2, 0, ZC), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < REACH) { on = true; rate = lerp(6, top, clamp(1 - d / REACH, 0, 1)); }
    }
    sp.t = rate;
    rim.classList.toggle("hi", !on);
    rotor.classList.toggle("hi", on);
    read.textContent = on ? Math.round(rate) * 100 + " rpm" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: (p) => { over = p; aim(p); }, leave: () => { over = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "hammermill",
  means: "A farm hammer mill with its feed hopper: the rotor and its hammers spin faster inside the drum as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [20, 36, 54],
  tour: [[200, 160], [240, 200], [150, 130], null],
  mount,
});
