/**
 * Ram air turbine: a section of an airliner's fuselage, a round barrel with a
 * row of windows and its skin cut clean at the near end, and under it the
 * emergency turbine on its strut, a small two-blade propeller with a pointed
 * hub. The pointer along the fuselage swings the strut down out of its bay
 * and spins the propeller up as it deploys. At rest the strut hangs part way
 * out, bright, its blades level. The slider is how fast the blades turn.
 *
 * The pattern: a continuous input on a spring; the hit is the rest pose's
 * screen box, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const X0 = -26, X1 = 26, ZC = 54, R = 16, H = [12, 9, 40], LS = 28, BL = 13, REST = 0.15;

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
function tube(P, a, b, r, rb = r) {
  const d = b.map((x, i) => x - a[i]), m = Math.hypot(...d), dn = d.map((x) => x / m);
  return poly(hull(ring(P, a, dn, r, 24).concat(ring(P, b, dn, rb, 24))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[X0, -R, ZC + R], [X1, R, ZC - R], [X0, R, ZC], [X1, -R, ZC + R], [H[0], H[1] + BL, H[2] - LS], [H[0], H[1], H[2] - LS - BL], [H[0] - LS, H[1], H[2] - BL]], 200, 160);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the fuselage: a barrel along x, its cut end facing us, the skin's thickness and a row of windows
  const body = solid(g);
  body.sil.setAttribute("d", tube(P, [X0, 0, ZC], [X1, 0, ZC], R));
  body.cr.setAttribute("d", poly(ring(P, [X1, 0, ZC], [1, 0, 0], R - 1.4, 40)));
  let win = "";
  const sk = (x, th, rr = R) => [x, rr * Math.cos(rad(th)), ZC + rr * Math.sin(rad(th))];
  for (let x = X0 + 6; x < X1 - 6; x += 9) win += plate(P, [sk(x, 6), sk(x + 3.4, 6), sk(x + 3.4, 22), sk(x, 22)], 1.2);
  mk("path", { class: "nf lo", d: win }, g);

  // the turbine: strut, blades, hub, redrawn as it swings
  const strut = mk("path", { class: "sil" }, g), blades = mk("path", { class: "sil" }, g), hub = mk("path", { class: "sil" }, g);

  const s = spring(REST);
  let last = NaN;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const u = s.x, a = rad(lerp(18, 92, clamp(u, 0, 1.05)));
    const tip = [H[0] - LS * Math.cos(a), H[1], H[2] - LS * Math.sin(a)];
    strut.setAttribute("d", tube(P, H, tip, 2.2, 1.7));
    const f = (u - REST) * amp * 12;
    let d = "";
    for (let i = 0; i < 2; i++) {
      const b = f + i * Math.PI, c = Math.cos(b), sn = Math.sin(b), q = (r, o) => [tip[0] - 1.5, tip[1] + r * c - o * sn, tip[2] + r * sn + o * c];
      d += plate(P, [q(1, -2.4), q(BL, -1.4), q(BL, 1), q(1, 2.4)], 0.8);
    }
    blades.setAttribute("d", d);
    hub.setAttribute("d", tube(P, [tip[0] - 6, tip[1], tip[2]], [tip[0] + 3, tip[1], tip[2]], 0.8, 3.4));
  }

  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(); return mv; });
  bag.add(B.unregister);

  function set(u) {
    const on = u >= 0;
    s.t = on ? u : REST;
    strut.classList.toggle("hi", !on);
    blades.classList.toggle("hi", on);
    read.textContent = on ? Math.round(u * 48) * 100 + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      // the rest pose's screen box: across it, left to right, is how far the turbine deploys
      const xl = P(X0, R, ZC)[0], xr = P(X1, -R, ZC)[0], yt = P(X0, -R, ZC + R)[1], yb = P(H[0], H[1], 0)[1];
      set(sx < xl - 20 || sx > xr + 20 || sy < yt - 20 || sy > yb + 20 ? -1 : clamp((sx - xl) / (xr - xl), 0, 1));
    },
    leave: () => set(-1),
  }));
  set(-1);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "ramairturbine",
  means: "A ram air turbine under a fuselage section: along the pointer it swings down on its strut and its propeller spins up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[110, 110], [200, 75], [290, 135], null],
  mount,
});
