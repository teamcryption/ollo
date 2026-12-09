/**
 * Tandem rotor: a twin-rotor transport helicopter, a long rounded fuselage
 * with a low pylon at the nose and a tall one at the tail, a three-blade rotor
 * on each, a row of round windows and a loading ramp hinged at the rear. The
 * pointer along the fuselage spins the two rotors up, turning against each
 * other, and lowers the ramp to the ground. At rest the rotors are parked and
 * the ramp is just ajar; the rear rotor is bright. The slider is how far the
 * rotors turn.
 *
 * The pattern: a continuous input on a spring; the hit is the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 34, HUBF = [-34, 0, 34], HUBR = [30, 0, 41], RES = 0.1, RAMP = 16, HX = 42, HZ = 6;

function plate(P, pts, r) { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); }
function blades(P, [cx, cy, cz], a, len, w) {
  let d = "";
  for (let i = 0; i < 3; i++) {
    const t = a + (i / 3) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), px = -s * w, py = c * w;
    d += plate(P, [[cx + px, cy + py, cz], [cx + c * len + px, cy + s * len + py, cz], [cx + c * len - px, cy + s * len - py, cz], [cx - px, cy - py, cz]], 0.7);
  }
  return d;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[HUBF[0] - L, -L, 0], [HUBR[0] + L, L, 42], [HUBF[0] - L, L, 34], [HUBR[0] + L, -L, 42], [HUBF[0], -L, 34], [HX + RAMP, 0, 0], [HUBF[0], L, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // far wheels, the fuselage, its windows, near wheels
  block(-32, -12, -26, -9, 1.5, 0.5, 0, 6); block(24, -12, 30, -9, 1.5, 0.5, 0, 6);
  block(-48, -10, HX, 10, 9, 1.6, 4, 28);
  let win = "";
  for (let k = 0; k < 5; k++) {
    const pts = [];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; pts.push(P(-26 + k * 11 + 1.8 * Math.cos(a), 10, 19 + 1.8 * Math.sin(a))); }
    win += poly(pts);
  }
  mk("path", { class: "nf lo", d: win }, g);
  block(-32, 9, -26, 12, 1.5, 0.5, 0, 6); block(24, 9, 30, 12, 1.5, 0.5, 0, 6);
  // nose pylon and rotor, then the tall tail pylon and its rotor
  block(-44, -6, -24, 6, 5, 1, 27, 31);
  block(HUBF[0] - 2.5, -2.5, HUBF[0] + 2.5, 2.5, 2.5, 0.8, 31, HUBF[2] + 1);
  const fb = mk("path", { class: "sil" }, g);
  block(16, -7, HX, 7, 6.5, 1.2, 27, 38);
  block(HUBR[0] - 2.5, -2.5, HUBR[0] + 2.5, 2.5, 2.5, 0.8, 38, HUBR[2] + 1);
  const rb = mk("path", { class: "sil" }, g);
  const ramp = mk("path", { class: "sil" }, g), rampLine = mk("path", { class: "nf lo" }, g);

  const s = spring(RES);
  let last = NaN, on = false;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const u = s.x, turn = (u - RES) * amp * 9;
    fb.setAttribute("d", blades(P, HUBF, 0.35 + turn, L, 1.6));
    rb.setAttribute("d", blades(P, HUBR, 0.9 - turn, L, 1.6));
    const th = rad(lerp(12, 106, clamp(u, 0, 1))), sx = Math.sin(th), cz = Math.cos(th);
    const tip = (y, o) => [HX + RAMP * sx + o * cz, y, HZ + RAMP * cz - o * sx];
    const pts = [[HX, -7, HZ], [HX, 7, HZ], tip(-7, 0), tip(7, 0), [HX + 1.2 * cz, -7, HZ - 1.2 * sx], [HX + 1.2 * cz, 7, HZ - 1.2 * sx], tip(-7, 1.2), tip(7, 1.2)];
    ramp.setAttribute("d", plate(P, pts, 1.2));
    const a = tip(-6, 0), b = tip(6, 0), m = (k) => [HX + (a[0] - HX) * k, 0, HZ + (a[2] - HZ) * k];
    rampLine.setAttribute("d", [0.35, 0.7].map((k) => { const p = m(k); return "M" + P(p[0], -6, p[2]).join(",") + "L" + P(p[0], 6, p[2]).join(","); }).join("") + (b ? "" : ""));
  }

  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(); return mv; });
  bag.add(B.unregister);

  function set(u) {
    on = u >= 0;
    s.t = on ? u : RES;
    rb.classList.toggle("hi", !on);
    ramp.classList.toggle("hi", on);
    read.textContent = on ? Math.round(225 * u) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      set(Math.abs(y) > 70 || x < -100 || x > 90 ? -1 : clamp((x + 50) / 100, 0, 1));
    },
    leave: () => set(-1),
  }));
  set(-1);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "tandemrotor",
  means: "A tandem rotor helicopter: along the pointer its two rotors spin up against each other and the rear ramp lowers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[130, 160], [220, 170], [290, 230], null],
  mount,
});
