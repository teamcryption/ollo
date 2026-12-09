/**
 * Aircraft tug: a low pushback tractor with a cab at its rear, four wheels
 * and a towbar pinned to its nose. The pointer, on the apron, is where the
 * nose gear should go: the towbar swings toward it on a spring and the tug
 * creeps back the more the bar swings. At rest the bar is a little off
 * centre and bright. The slider is how far the tug may creep.
 *
 * The pattern: a continuous aim (spotlights), hit on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 56, W = 28, BAR = 40, PX = 58, PY = 14, MAXA = 45, REST_A = 14, REST_C = 4;

function rimAt(P, c, d, off, r, n = 24) {
  let u = Math.abs(d[2]) > 0.99 ? [1, 0, 0] : [d[1], -d[0], 0];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-18, -2, 0], [L, -16, 0], [PX + BAR, PY - 30, 0], [PX + BAR, PY + 30, 0], [-18, W + 4, 0], [0, W, 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheelsFar = [mk("g", {}, g), mk("g", {}, g)].map((gg) => solid(gg));
  const body = solid(g), cab = solid(g), win = mk("path", { class: "nf lo" }, g);
  const wheelsNear = [solid(g), solid(g)];
  const bar = mk("path", { class: "sil" }, g), eye = mk("path", { class: "nf" }, g), pin = mk("path", { class: "nf" }, g);
  const ang = spring(REST_A), crp = spring(REST_C);
  let last = "", over = null;

  function wheel(s, x, y) {
    const a = rimAt(P, [x, y, 5], [0, 1, 0], -1.6, 5), b = rimAt(P, [x, y, 5], [0, 1, 0], 1.6, 5);
    s.sil.setAttribute("d", poly(hull(a.concat(b))));
    s.cr.setAttribute("d", poly(rimAt(P, [x, y, 5], [0, 1, 0], 1.6, 2.4)));
  }

  function draw() {
    const key = ang.x.toFixed(2) + "," + crp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const o = -crp.x;
    [10, 46].forEach((x, k) => { wheel(wheelsFar[k], x + o, -1.6); wheel(wheelsNear[k], x + o, W + 1.6); });
    put(body, prism(P, front, ...rings(o, 0, o + L, W, 5, 1.6), 4, 14));
    put(cab, prism(P, front, ...rings(o + 2, 3, o + 18, W - 3, 4, 1.4), 14, 27));
    win.setAttribute("d", poly([P(o + 18.2, 7, 18), P(o + 18.2, W - 7, 18), P(o + 18.2, W - 7, 24), P(o + 18.2, 7, 24)]));
    const a = rad(ang.x), d = [Math.cos(a), Math.sin(a), 0], p0 = [o + PX, PY, 7];
    const e = [p0[0] + d[0] * BAR, p0[1] + d[1] * BAR, 4];
    const dir = [e[0] - p0[0], e[1] - p0[1], e[2] - p0[2]], dn = Math.hypot(...dir), du = dir.map((x) => x / dn);
    bar.setAttribute("d", poly(hull(rimAt(P, p0, du, 0, 1.7, 16).concat(rimAt(P, p0, du, dn - 3, 1.7, 16)))));
    const ring = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(e[0] + 3.6 * Math.cos(t), e[1] + 3.6 * Math.sin(t), e[2]); });
    eye.setAttribute("d", poly(ring));
    pin.setAttribute("d", seg(P(o + L, PY, 7), P(p0[0], PY, 7)));
  }

  const B = register(stage, (dt) => { const m1 = stepS(ang, dt), m2 = stepS(crp, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const a = clamp(Math.atan2(over[1] - PY, over[0] - PX) * 180 / Math.PI, -MAXA, MAXA);
      ang.t = a; crp.t = (Math.abs(a) / MAXA) * 14 * reach;
    } else { ang.t = REST_A; crp.t = REST_C; }
    bar.classList.add("hi");
    read.textContent = over ? (crp.t / 4).toFixed(1) + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -30 && x < PX + BAR + 30 && y > PY - 60 && y < PY + 60 ? [Math.max(x, PX + 6), y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "aircrafttug",
  means: "A pushback tug: its towbar swings toward the pointer and the tug creeps back as the bar swings.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1.3],
  tour: [[250, 193], [300, 170], [246, 240], null],
  mount,
});
