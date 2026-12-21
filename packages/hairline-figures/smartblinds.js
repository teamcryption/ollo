/**
 * Smart blinds: a window on its sill with motorised slat blinds, a head rail
 * holding the motor and its status light, lift cords and a bottom rail, and
 * the sun outside behind the glass. The pointer picks a slat: it turns open
 * to the light and the slats beside it follow, staggered from it, less the
 * further they are. At rest the blinds are nearly shut, unevenly, one slat
 * cracked open, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the slats'
 * resting centre lines, which never move.
 */
const {
  Cam, fillet, fit, facing, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 9, W0 = 3, W1 = 77, Z0 = 8, Z1 = 74, YC = 3, D = 7.4, FAV = 5, OPEN = 6;
const STEP = (Z1 - Z0 - 8) / (N - 1);
const REST = [70, 64, 72, 66, 74, 40, 68, 62, 72];
const SUN = [40, -30, 40], SR = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-8, -2, 0], [88, 14, 0], [-6, -1, Z1 + 10], [86, 9, Z1 + 10], [SUN[0] + SR + 8, SUN[1], SUN[2] + SR + 8], [SUN[0] - SR - 8, SUN[1], SUN[2] + SR + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the sun outside, behind the glass, and its rays
  const sun = [], rays = [];
  for (let i = 0; i < 36; i++) { const t = (i / 36) * Math.PI * 2; sun.push(P(SUN[0] + SR * Math.cos(t), SUN[1], SUN[2] + SR * Math.sin(t))); }
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2 + 0.2, c = Math.cos(t), s = Math.sin(t);
    rays.push(seg(P(SUN[0] + (SR + 3) * c, SUN[1], SUN[2] + (SR + 3) * s), P(SUN[0] + (SR + 8) * c, SUN[1], SUN[2] + (SR + 8) * s)));
  }
  mk("path", { class: "nf lo", d: rays.join("") }, g);
  mk("path", { class: "lo", d: poly(sun) }, g);

  box(-8, -2, 88, 14, 0, 4, 2, 1);
  box(-4, -1, W0, 9, 4, Z1 + 2);
  mk("path", { class: "nf lo", d: seg(P(20, YC, Z1 + 2), P(20, YC, Z0)) + seg(P(60, YC, Z1 + 2), P(60, YC, Z0)) }, g);
  box(W0, 0.5, W1, 5.5, Z0 - 2, Z0 + 0.5, 1, 0.5);

  const slats = [];
  for (let k = 0; k < N; k++) slats.push({ k, z: Z0 + 4 + k * STEP, el: mk("path", { class: "sil" }, g), a: tween(REST[k]), last: NaN });
  box(W1, -1, 84, 9, 4, Z1 + 2);
  box(-6, -1, 86, 9, Z1 + 2, Z1 + 10, 2, 1);
  const led = flatDot(g, C, 1.2, "dot off");
  place(led, P(80, 9, Z1 + 6));

  function draw(s, deg) {
    if (deg === s.last) return;
    s.last = deg;
    const a = (deg * Math.PI) / 180, dy = (D / 2) * Math.cos(a), dz = (D / 2) * Math.sin(a);
    const pts = [[W0, YC + dy, s.z - dz], [W1, YC + dy, s.z - dz], [W1, YC - dy, s.z + dz], [W0, YC - dy, s.z + dz]].map((p) => P(...p));
    s.el.setAttribute("d", poly(fillet(pts, [1.2, 1.2, 1.2, 1.2], 3)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of slats) { draw(s, tval(s.a, now)); if (!tdone(s.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: distance to each slat's resting centre line on screen
  const lines = slats.map((s) => [P(W0, YC, s.z), P(W1, YC, s.z)]);
  function hit([sx, sy]) {
    let best = -1, bd = 9;
    lines.forEach(([a, b], k) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], t = ((sx - a[0]) * ux + (sy - a[1]) * uy) / (ux * ux + uy * uy);
      if (t < -0.05 || t > 1.05) return;
      const d = Math.abs((sx - a[0]) * uy - (sy - a[1]) * ux) / Math.hypot(ux, uy);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    slats.forEach((s, k) => {
      const d = Math.abs(k - a), to = a < 0 ? REST[k] : REST[k] + (OPEN - REST[k]) * Math.max(0, 1 - d * 0.2);
      tset(s.a, to, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    led.setAttribute("class", a < 0 ? "dot off" : "dot m");
    read.textContent = a < 0 ? "rest" : "s" + (a + 1) + " " + OPEN + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "smartblinds",
  means: "Motorised blinds in a window with the sun outside: the slat under the pointer turns open and its neighbours follow.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[192, 218], [192, 164], [192, 124], null],
  mount,
});
