/**
 * Drain auger: a round drum standing on its foot, a hub and a hand crank on
 * the near face, a nozzle out of its rim, and a coiled steel cable running
 * from the nozzle along the floor to a corkscrew tip. The pointer's place
 * along the floor is where the tip reaches: the cable feeds out to it on a
 * spring, clamped to the cable's length, and the crank turns as it pays out.
 * At rest a short length lies out and the crank's handle is bright. The
 * slider is the cable's length.
 *
 * The pattern: a continuous input driving one part (spring); the hit is the
 * ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DZ = 27, DR = 22, DW = 8, NX = 32, MAXL = 70, REST = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-DR, -DW - 4, 0], [NX + MAXL + 2, 4, 0], [NX + MAXL + 2, -4, 0], [-DR, 22, 0], [0, 0, DZ + DR], [0, DW, DZ + DR]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const xz = (cx, y, cz, r, n = 40) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(P(cx + r * Math.cos(t), y, cz + r * Math.sin(t))); } return o; };
  const yz = (x, cy, cz, r, n = 20) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(P(x, cy + r * Math.cos(t), cz + r * Math.sin(t))); } return o; };

  const [fr, fi] = rings(-18, -12, 18, 12, 4, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  mk("path", { class: "sil", d: poly(hull(xz(0, -DW, DZ, DR).concat(xz(0, DW, DZ, DR)))) }, g);
  mk("path", { class: "nf lo", d: poly(xz(0, DW, DZ, DR - 2.5)) }, g);
  mk("path", { d: poly(hull(xz(0, DW, DZ, 5.5, 24).concat(xz(0, DW + 2, DZ, 5.5, 24)))) }, g);
  const arm = mk("path", {}, g), handle = mk("path", { class: "sil" }, g);
  mk("path", { class: "sil", d: poly(hull(yz(NX - 16, 0, DZ, 3.6).concat(yz(NX, 0, DZ, 3.6)))) }, g);
  mk("path", { class: "nf lo", d: poly(yz(NX, 0, DZ, 2)) }, g);
  const cable = mk("path", { class: "nf" }, g), tip = mk("path", { class: "nf" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const L = Math.round(sp.x * 20) / 20;
    if (L === last) return;
    last = L;
    const a = -L / 7, px = 13 * Math.cos(a), pz = DZ + 13 * Math.sin(a);
    arm.setAttribute("d", poly(hull(xz(0, DW + 2.5, DZ, 2.6, 16).concat(xz(px, DW + 2.5, pz, 2.6, 16)))));
    handle.setAttribute("d", poly(hull(xz(px, DW + 3, pz, 2.4, 16).concat(xz(px, DW + 13, pz, 2.4, 16)))));
    const pts = [], end = NX + L;
    for (let i = 0; i <= 24; i++) { const u = i / 24, x = NX + (L - 6) * u; pts.push(P(x, 0, 2 + (DZ - 2) * (1 - u) ** 2.2)); }
    cable.setAttribute("d", open(pts));
    const coil = [];
    for (let i = 0; i <= 36; i++) { const t = (i / 36) * Math.PI * 6; coil.push(P(end - 6 + (6 * i) / 36, 1.8 * Math.cos(t), 2 + 1.8 * Math.sin(t))); }
    tip.setAttribute("d", open(coil));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(on, wx) {
    const L = on ? clamp(wx - NX, 8, Math.min(len, MAXL)) : REST;
    sp.t = L;
    tip.classList.toggle("hi", on);
    cable.classList.toggle("hi", on);
    handle.classList.toggle("hi", !on);
    read.textContent = on ? (L / 12).toFixed(1) + "m" : "rest";
    B.wake();
  }
  aim(false, 0);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(true, unproj(C, sx, sy, 0)[0]),
    leave: () => aim(false, 0),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { len = v; }, destroy: bag.dispose };
}

hairline({
  name: "drainauger",
  means: "A drain auger: the steel cable feeds out of the drum's nozzle toward the pointer as the crank turns.",
  rules: [1, 3, 5, 8],
  range: [40, 55, 70],
  tour: [[240, 215], [293, 247], [330, 268], null],
  mount,
});
