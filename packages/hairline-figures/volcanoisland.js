/**
 * Volcano island: a steep cone with a crater on a palm-fringed beach. A wedge
 * of the cone facing the reader is cut away, and the nearer the pointer comes
 * to its axis the wider the wedge opens, showing the vent and the magma
 * chamber under it. At rest the cut is narrow and the chamber bright. The
 * slider is the widest the cut may go.
 *
 * The pattern: one continuous angle on a spring (spotlights); the hit is the
 * pointer's distance from the cone's resting axis, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, rad, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 150, CX = 72, CY = 72, Z0 = 5, H = 68, RB = 49, RT = 16, REST = 56;
/** The cone's radius at height fraction t: concave, as ash settles. */
const rad0 = (t) => RT + (RB - RT) * Math.pow(1 - t, 1.55);
const PROFILE = Array.from({ length: 15 }, (_, i) => [rad0(i / 14), Z0 + H * (i / 14)]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[8, 8, -8], [W - 8, W - 8, -8], [W - 8, 8, -8], [8, W - 8, -8], [CX, CY, Z0 + H + 10]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const at = (deg, r, z) => P(CX + r * Math.cos(rad(deg)), CY + r * Math.sin(rad(deg)), z);

  // the sea, its ripples, and the island: a wet edge, then the beach
  put(solid(g), prism(P, front, rrect(0, 0, W, W, 34, 14), rrect(2, 2, W - 2, W - 2, 32, 14), -8, 0));
  const isle = (r) => Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2, k = r * (1 + 0.05 * Math.cos(3 * a + 0.4) + 0.025 * Math.sin(5 * a)); return { u: CX + 2 + Math.cos(a) * k, v: CY + 2 + Math.sin(a) * k, nu: Math.cos(a), nv: Math.sin(a) }; });
  path(poly(ringAt(P, isle(66), 0)), "nf lo");
  put(solid(g), prism(P, front, isle(61), isle(59), 0, Z0));
  for (const [x, y] of [[138, 36], [36, 138], [126, 136], [140, 112]]) { const [a, b] = P(x, y, 0); path(`M${a - 8} ${b}q4 -3.6 8 0t8 0`, "nf lo"); }

  // the cone's outline: each side by its widest point, the rim, the foot
  const arc = (r, z, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(lerp(a, b, i / n), r, z));
  const left = PROFILE.map(([r, z]) => at(135, r, z)), right = PROFILE.map(([r, z]) => at(-45, r, z));
  path(poly([...left, ...arc(RT, Z0 + H, 135, 315), ...right.reverse(), ...arc(RB, Z0, -45, 135)]), "sil");
  // old lava runs down the flanks
  const run = (deg, t0, t1) => path(open(Array.from({ length: 12 }, (_, i) => { const t = lerp(t0, t1, i / 11); return at(deg + 5 * Math.sin(i * 1.1), rad0(t), Z0 + H * t); })), "nf lo");
  run(126, 0.9, 0.18); run(110, 0.86, 0.42); run(-38, 0.94, 0.3); run(-20, 0.8, 0.12);

  const rim = path("", "nf"), bowl = path("", "nf lo"), floor = path("", ""), faces = [path("", "sil"), path("", "sil")];
  const strata = path("", "nf lo"), cham = [path("", "nf hi"), path("", "nf hi")];
  // the magma as a half profile from the floor up: a wide pool narrowing into
  // a vent that flares at the crater, with a dike branching off on one side
  const VENT = [[6.5, 36], [5.5, 48], [8, H - 8]], MAGMA = [
    [[37, 0], [34, 5], [25, 10], [16, 17], [13, 23], [17, 30], [21.5, 39], [15, 35], [9, 30.5], ...VENT],
    [[33, 0], [31, 6], [24, 9], [19, 14], [11, 20], [8, 28], ...VENT],
  ].map((m) => m.map(([r, z]) => [r, z + Z0]));
  const soft = (p) => { let d = `M${p[0]}`; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`; } return d; };
  const A = spring(REST);
  let last = NaN;
  function draw(v) {
    if (Math.abs(v - last) < 0.02) return;
    last = v;
    const a = v / 2, sides = [45 + a, 45 - a];
    rim.setAttribute("d", open(arc(RT, Z0 + H, 45 + a, 405 - a)));
    bowl.setAttribute("d", open(arc(RT * 0.62, Z0 + H - 5, 45 + Math.max(a, 60), 405 - Math.max(a, 60))));
    floor.setAttribute("d", poly([at(0, 0, Z0), ...arc(RB, Z0, 45 - a, 45 + a)]));
    let d = "";
    sides.forEach((s, i) => {
      faces[i].setAttribute("d", poly([at(0, 0, Z0), ...PROFILE.map(([r, z]) => at(s, r, z)), at(s, RT * 0.6, Z0 + H - 7), at(0, 0, Z0 + H - 10)]));
      cham[i].setAttribute("d", soft(MAGMA[i].map(([r, z]) => at(s, r, z))));
      for (const t of [0.2, 0.4, 0.6, 0.8]) { const z = Z0 + H * t, r0 = t < 0.3 ? 27 : t < 0.5 ? 21 : 11; d += open([at(s, r0, z + 4), at(s, lerp(r0, rad0(t), 0.5), z + 2.6), at(s, rad0(t), z)]); }
    });
    strata.setAttribute("d", d);
  }

  function palm(x, y, h, lean, r) {
    const [bx, by] = P(x, y, Z0), tx = bx + lean, ty = by - h, mx = bx + lean * 0.15, my = by - h * 0.55;
    path(`M${bx - 2.2} ${by}Q${mx - 2} ${my} ${tx - 1.2} ${ty}L${tx + 1.2} ${ty}Q${mx + 2} ${my} ${bx + 2.2} ${by}Z`, "");
    for (const a of [-95, -50, -140, -12, -168, 22, 158]) {
      const t = (a * Math.PI) / 180, ex = tx + Math.cos(t) * r, ey = ty + Math.sin(t) * r * 0.62 + r * 0.3, ux = tx + Math.cos(t) * r * 0.55, uy = ty + Math.sin(t) * r * 0.75 - r * 0.22;
      path(`M${tx} ${ty}Q${ux} ${uy - 2.4} ${ex} ${ey}Q${ux} ${uy + r * 0.36} ${tx} ${ty}Z`, "sil");
    }
  }
  palm(46, 120, 38, -8, 18);
  palm(58, 124, 26, 7, 15);
  palm(122, 48, 40, 8, 18);
  palm(124, 62, 25, -5, 14);

  const B = register(stage, (dt) => { const m = stepS(A, dt); draw(A.x); return m; });
  bag.add(B.unregister);
  const mid = P(CX, CY, Z0 + H * 0.35);
  let over = null;
  function aim() {
    if (!over) { A.t = REST; read.textContent = "rest"; }
    else {
      const d = Math.hypot(over[0] - mid[0], (over[1] - mid[1]) * 1.2);
      A.t = lerp(wide, 24, clamp((d - 12) / 130, 0, 1));
      read.textContent = `${Math.round(A.t)}°`;
    }
    B.wake();
  }
  draw(REST);
  aim();
  bag.add(pointer(stage, { move: (p) => { over = p; aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "volcanoisland",
  means: "A volcano on a palm island: as the pointer nears its axis the cone opens wider, showing the vent and the magma chamber.",
  rules: [1, 3, 5, 8],
  range: [110, 150, 172],
  tour: [[200, 136], [326, 193], [130, 190], null],
  mount,
});
