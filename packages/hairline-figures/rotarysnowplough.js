/**
 * Rotary snowplough: a railway snow-clearing car, a long rounded house on two
 * bogies with a lookout cupola at the back, and at the front a round shroud
 * holding a bladed rotor wheel, a chute rising from its top. The pointer
 * along the car spins the wheel up, and the snow it throws from the chute
 * flies further, a falling arc of flakes off the far side. At rest the wheel idles, a short
 * puff leaves the chute and the chute is bright. The slider is how hard it
 * throws.
 *
 * The pattern: a continuous input on a spring; the hit is the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, place, put, register, solid,
} = HL;

const RX = 26, RZ = 21, RR = 15, CH0 = [20, -2, 33], CH1 = [20, -10, 45], REST = 0.12, N = 9;

function plate(P, pts, r) { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); }
function ring(P, c, d, r, n) {
  const k = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * k[2] - d[2] * k[1], d[2] * k[0] - d[0] * k[2], d[0] * k[1] - d[1] * k[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]);
  });
}
function tube(P, el, a, b, r) {
  const d = b.map((x, i) => x - a[i]), m = Math.hypot(...d), dn = d.map((x) => x / m);
  const ra = ring(P, a, dn, r, 28), rb = ring(P, b, dn, r, 28);
  el.sil.setAttribute("d", poly(hull(ra.concat(rb))));
  el.cr.setAttribute("d", poly(ring(P, b, dn, r - 1, 28)));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-46, -12, 0], [RX, 12, 0], [-46, 12, 0], [RX, -12, 36], [RX, -66, 0], [20, -36, 52], [-46, -12, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the snow is thrown off the far side, so it goes first, behind the car
  const flakes = Array.from({ length: N }, (_, i) => mk("circle", { r: i % 3 === 1 ? 1.9 : 1.4, class: "dot off" }, g));
  // bogies, the house, its cupola, then the shroud, the wheel and the chute
  box(-38, -9, -22, 9, 2.5, 0.8, 0, 7); box(-6, -9, 10, 9, 2.5, 0.8, 0, 7);
  box(-46, -12, 16, 12, 5, 1.4, 6, 34);
  mk("path", { class: "nf lo", d: [-36, -26, -16, -6].map((x) => plate(P, [[x, 12, 22], [x + 6, 12, 22], [x + 6, 12, 28], [x, 12, 28]], 1)).join("") }, g);
  box(-42, -7, -28, 7, 3, 1, 34, 41);
  const shroud = solid(g);
  tube(P, shroud, [14, 0, RZ], [RX, 0, RZ], RR);
  const wheel = mk("path", { class: "sil" }, g);
  const hub = mk("path", { class: "nf" }, g);
  hub.setAttribute("d", poly(ring(P, [RX + 0.6, 0, RZ], [1, 0, 0], 3, 16)));
  const chute = solid(g);
  tube(P, chute, CH0, CH1, 3.2);

  const s = spring(REST);
  let last = NaN;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const u = s.x, turn = 0.3 + (u - REST) * amp * 10;
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = turn + (i / 6) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), q = (r, o) => [RX + 0.4, r * c - o * sn, RZ + r * sn + o * c];
      d += plate(P, [q(3, -1.4), q(12.5, -2.6), q(12.5, 1), q(3, 1.4)], 0.8);
    }
    wheel.setAttribute("d", d);
    const rg = lerp(10, 56, clamp(u * amp, 0, 1)), h = CH1[2] + rg * 0.5;
    flakes.forEach((f, i) => {
      const t = (i + 1) / N, y = CH1[1] - 2 - rg * t, z = CH1[2] + 2 + rg * 0.5 * t - h * t * t;
      place(f, P(CH1[0] + Math.sin(i * 2.3) * 2, y, Math.max(0.5, z)));
      f.setAttribute("class", t < rg / 60 ? "dot m" : "dot off");
    });
  }

  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(); return mv; });
  bag.add(B.unregister);

  function set(u) {
    const on = u >= 0;
    s.t = on ? u : REST;
    chute.sil.classList.toggle("hi", !on);
    wheel.classList.toggle("hi", on);
    read.textContent = on ? Math.round(180 * u) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      set(x < -80 || x > 60 || y < -60 || y > 80 ? -1 : clamp((x + 50) / 76, 0, 1));
    },
    leave: () => set(-1),
  }));
  set(-1);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "rotarysnowplough",
  means: "A rotary snowplough: along the pointer its bladed wheel spins up and the chute throws an arc of snow further.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[90, 180], [186, 154], [220, 240], null],
  mount,
});
