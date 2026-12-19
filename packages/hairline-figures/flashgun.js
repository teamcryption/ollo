/**
 * Fan flash gun: a vintage flash on a battery handle, a bulb in its socket and
 * a pleated fan reflector behind it. The pointer readies the flash: the closer
 * it comes to the fan, the wider the pleats fan open and the higher the bulb
 * rises. At rest the fan is half open and tilted, its bulb bright. The slider
 * is the reach.
 *
 * The pattern: one spring on the opening; the hit is the distance to the fan's
 * resting centre on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 40, R = 34, NR = 14, Q = Math.SQRT1_2, OZ = H + 14, DV = -7;
const w = (s, dv, z) => [Q * s + Q * dv, -Q * s + Q * dv, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 110 * value, over = null, drawn = NaN;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [w(-R, DV, OZ), w(R, DV, OZ), w(0, DV, OZ + R), w(0, 9, 0), w(-9, 0, 0), w(9, 0, 0), w(0, -9, 0)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const panels = Array.from({ length: NR }, () => mk("path", { class: "lo" }, g));
  const rim = mk("path", { class: "sil nf" }, g);
  // the handle with a grip band, a neck, and the socket cup
  put(solid(g), prism(P, front, circ(7.5, 40), circ(6.4, 40), 0, 3));
  const handle = solid(g);
  put(handle, prism(P, front, circ(5.5, 32), circ(4.6, 32), 3, H));
  mk("path", { class: "nf lo", d: open(circ(5.5, 32).filter(front).map((q) => P(q.u, q.v, 14))) }, handle.g);
  put(solid(g), prism(P, front, circ(3, 24), null, H, H + 5));
  put(solid(g), prism(P, front, circ(5, 32), circ(4.1, 32), H + 5, H + 9));
  const bulb = mk("ellipse", { class: "sil" }, g);
  const c0 = P(...w(0, DV, OZ));
  const sp = spring(0);

  function draw() {
    const t = clamp(sp.x, 0, 1);
    if (t === drawn) return;
    drawn = t;
    const th = rad(lerp(150, 360, t)), tilt = rad(lerp(16, 0, t));
    const tips = [];
    for (let k = 0; k <= NR; k++) {
      const a = -th / 2 + tilt + (th * k) / NR, dv = DV + (k % 2 ? -1.8 : 1.8);
      tips.push(P(...w(R * Math.sin(a), dv, OZ + R * Math.cos(a))));
    }
    const c = P(...w(0, DV, OZ));
    panels.forEach((el, k) => el.setAttribute("d", poly([c, tips[k], tips[k + 1]])));
    rim.setAttribute("d", open([c, ...tips, c]));
    const b = P(0, 0, H + 12.5 + 6 * t), e = P(...w(3.8, 0, H + 12.5 + 6 * t));
    bulb.setAttribute("cx", b[0].toFixed(2)); bulb.setAttribute("cy", b[1].toFixed(2));
    const r = Math.hypot(e[0] - b[0], e[1] - b[1]).toFixed(2);
    bulb.setAttribute("rx", r); bulb.setAttribute("ry", r);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? 0 : 0.2 + 0.8 * clamp(1 - over / reach, 0, 1);
    bulb.classList.toggle("hi", over === null);
    rim.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(lerp(150, 360, sp.t)) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const d = Math.hypot(p[0] - c0[0], p[1] - c0[1]); over = d < 150 ? d : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = 110 * v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "flashgun",
  means: "A vintage fan flash gun: near the pointer its pleated reflector fans open and the bulb rises in its socket.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 97], [140, 132], [262, 140], null],
  mount,
});
