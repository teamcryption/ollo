/**
 * Gramme dynamo: a ring armature wound with coils, turning on a shaft between
 * two upright field poles joined by a yoke, a bearing and a crank at the
 * shaft's end, and a lamp on the bed. The pointer turns the crank: its angle
 * round the hub sets the crank's, the ring's windings turn with it on a
 * spring, and the lamp's filament lights. At rest the crank handle is bright.
 * The slider is how quickly the crank follows.
 *
 * The pattern: a continuous aim on an angle (spotlights' spring); the hit is
 * the pointer's angle round the hub's rest point, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 40, RO = 19, RI = 10, TH = 5, PY = RO + 4, PW = 8, ZY = HZ + RO + 5, XC = 31, CR = 13, F0 = 1.0, REACH = 150;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-24, -40, 0], [46, 44, 0], [46, -40, 0], [-24, 44, 0], [0, 0, ZY + 6], [XC + 10, 0, HZ + CR + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const yz = (x, cy, cz, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, cy + r * Math.cos(t), cz + r * Math.sin(t)); });
  const along = (x0, x1, cy, cz, r) => poly(hull(yz(x0, cy, cz, r, 20).concat(yz(x1, cy, cz, r, 20))));
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-24, -40, 46, 44, 0, 6, 6, 2);
  box(-PW / 2, -PY - PW, PW / 2, -PY, 6, ZY);
  mk("path", { class: "sil", d: along(-14, XC, 0, HZ, 2) }, g);
  // the ring armature: a thick ring in the y–z plane, its front face toward +x
  mk("path", { class: "sil", d: poly(hull(yz(-TH, 0, HZ, RO, 48).concat(yz(TH, 0, HZ, RO, 48)))) }, g);
  mk("path", { class: "lo", d: poly(yz(TH, 0, HZ, RI, 40)) }, g);
  const wind = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: along(TH, XC, 0, HZ, 2) }, g);
  box(-PW / 2, PY, PW / 2, PY + PW, 6, ZY);
  box(-PW / 2 - 1, -PY - PW - 1, PW / 2 + 1, PY + PW + 1, ZY, ZY + 6, 3, 1.2);
  box(XC - 9, -4, XC - 3, 4, 6, HZ - 2);
  // the lamp: a socket and a glass bulb, its filament the mark it lights with
  const LX = 30, LY = 30;
  box(LX - 4, LY - 4, LX + 4, LY + 4, 6, 12, 2, 0.8);
  const prof = [[3, 12], [5, 15], [7, 20], [7.4, 24], [6, 29], [3, 32], [0.1, 33]];
  mk("path", { class: "nf lo", d: poly(hull(prof.flatMap(([r, z]) => Array.from({ length: 24 }, (_, i) => P(LX + r * Math.cos(i * 0.2618), LY + r * Math.sin(i * 0.2618), z))))) }, g);
  const fil = mk("path", { class: "nf lo", d: open([P(LX, LY - 1.5, 14), P(LX, LY - 2.5, 23), P(LX, LY - 1, 25), P(LX, LY + 1, 23), P(LX, LY + 2.5, 25), P(LX, LY + 1.5, 14)]) }, g);
  mk("path", { class: "nf lo", d: open([P(LX - 4, LY, 6), P(6, LY, 6), P(6, PY, 6)]) }, g);
  const arm = mk("path", { class: "sil" }, g), handle = mk("path", { class: "sil" }, g);

  const phi = spring(F0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (Math.abs(phi.x - last) < 0.001) return;
    last = phi.x;
    const ey = CR * Math.cos(phi.x), ez = HZ + CR * Math.sin(phi.x);
    arm.setAttribute("d", poly(hull(yz(XC, 0, HZ, 3, 16).concat(yz(XC + 2, 0, HZ, 3, 16), yz(XC, ey, ez, 2.4, 16), yz(XC + 2, ey, ez, 2.4, 16)))));
    handle.setAttribute("d", along(XC + 2, XC + 11, ey, ez, 2));
    let d = "";
    for (let k = 0; k < 12; k++) { const t = phi.x + (k * Math.PI) / 6, c = Math.cos(t), s = Math.sin(t); d += seg(P(TH + 0.2, (RI + 1.5) * c, HZ + (RI + 1.5) * s), P(TH + 0.2, (RO - 1.5) * c, HZ + (RO - 1.5) * s)); }
    wind.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(phi, dt); draw(); return m; });
  bag.add(B.unregister);

  const hub = P(XC, 0, HZ);
  function aim(p) {
    const on = !!p;
    handle.classList.toggle("hi", !on);
    fil.classList.toggle("hi", on); fil.classList.toggle("lo", !on);
    if (!on) { phi.t = F0; read.textContent = "rest"; }
    else {
      let a = Math.atan2(-(p[1] - hub[1]), -(p[0] - hub[0]));
      while (a - phi.x > Math.PI) a -= 2 * Math.PI;
      while (a - phi.x < -Math.PI) a += 2 * Math.PI;
      phi.t = a;
      read.textContent = `${Math.round(30 + 80 * clamp(1 - Math.hypot(p[0] - hub[0], p[1] - hub[1]) / REACH, 0, 1))} V`;
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => aim(Math.hypot(p[0] - hub[0], p[1] - hub[1]) > REACH ? null : p),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { phi.k = 100 * v; phi.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "grammedynamo",
  means: "A Gramme dynamo: the pointer turns the crank, the ring armature turns with it, and the lamp on the bed lights.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.6],
  tour: [[249, 138], [213, 157], [231, 125], null],
  mount,
});
