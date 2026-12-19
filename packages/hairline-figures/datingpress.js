/**
 * Dating press: a ticket dating press, a tapered cast housing on a rounded
 * base, a hinge boss on top, a long lever with a ball knob, a die hanging
 * from the lever and a card ticket pushed into the slot in front. The
 * pointer's height over the press is how far the lever goes down: the die
 * comes down onto the ticket, and every full press adds one to the count.
 * At rest the lever is up, bright. The slider is how deep the press goes.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's
 * screen height against fixed rest points, never the moving lever.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 28, PY = 6, PZ = 44, ARM = 42, DIE = 24, UP = 16, DOWN = -27;

function tube(P, a, b, r, n = 20) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const t = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => {
    const s = (i / n) * Math.PI * 2, cs = Math.cos(s), sn = Math.sin(s);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  return poly(hull(ring(a).concat(ring(b))));
}
const ball = (P, c, r) => {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t);
    pts.push(P(c[0] + a, c[1] + b, c[2]), P(c[0] + a, c[1], c[2] + b), P(c[0], c[1] + a, c[2] + b));
  }
  return poly(hull(pts));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 3.1);
  const tip = (a) => [PX, PY + ARM * Math.cos(rad(a)), PZ + ARM * Math.sin(rad(a))];
  fit(C, [[0, 0, 0], [56, 42, 0], [56, 0, 0], [0, 42, 0], tip(UP).map((v, i) => v + (i === 2 ? 6 : 0)), tip(DOWN)], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base and the tapered housing, with the slot on its front face
  const [br, bi] = rings(0, 0, 56, 42, 9, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const foot = rrect(8, 2, 48, 22, 7, 8), top = rrect(14, 4, 42, 16, 5, 8), inner = rrect(15.2, 5.2, 40.8, 14.8, 3.8, 8);
  const house = solid(g);
  put(house, { sil: poly(hull(ringAt(P, foot, 5).concat(ringAt(P, top, 40)))), crease: open(ringAt(P, run(inner, front), 40)) });
  mk("path", { class: "nf lo", d: poly([P(19, 20.6, 19), P(37, 20.6, 19), P(37, 20.3, 21), P(19, 20.3, 21)]) }, house.g);
  // the ticket in the slot, a card with a clipped corner
  const [tr, ti] = rings(20, 18, 36, 38, 1.4, 0.5);
  put(solid(g), prism(P, front, tr, ti, 19.4, 20));
  // the hinge boss on top of the housing
  mk("path", { class: "sil", d: tube(P, [PX - 6, PY, PZ], [PX + 6, PY, PZ], 4) }, g);
  const die = mk("path", { class: "sil" }, g), arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const a = spring(UP);
  let last = NaN;

  function draw(ang) {
    if (ang === last) return;
    last = ang;
    const c = Math.cos(rad(ang)), s = Math.sin(rad(ang)), d = [PX, PY + DIE * c, PZ + DIE * s];
    die.setAttribute("d", tube(P, d, [d[0], d[1], d[2] - 14], 3) + tube(P, [d[0], d[1], d[2] - 14], [d[0], d[1], d[2] - 15.5], 4.2));
    arm.setAttribute("d", tube(P, [PX, PY, PZ], tip(ang), 2.2) + tube(P, [PX, PY + DIE * c, PZ + DIE * s], [PX, PY + (DIE + 0.1) * c, PZ + (DIE + 0.1) * s], 3.2));
    knob.setAttribute("d", ball(P, tip(ang), 5.5));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(Math.round(a.x * 50) / 50); return m; });
  bag.add(B.unregister);

  // the hit: screen height between the knob's fixed rest-up and full-down points
  const yUp = P(...tip(UP))[1], yDn = P(...tip(DOWN))[1], xc = P(28, 21, 0)[0];
  let on = null, count = 411, pressed = false;
  function set(t) {
    on = t;
    a.t = t == null ? UP : lerp(UP, lerp(UP, DOWN, depth), t);
    const now = t != null && t * depth > 0.75;
    if (now && !pressed) count++;
    pressed = now;
    [arm, knob].forEach((el) => el.classList.add("hi"));
    read.textContent = t == null ? "rest" : "#" + count;
    B.wake();
  }
  function move([sx, sy]) {
    if (Math.abs(sx - xc) > 110 || sy < yUp - 40 || sy > P(56, 42, 0)[1] + 10) return set(null);
    set(clamp((sy - yUp) / (yDn - yUp), 0, 1));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; set(on); }, destroy: bag.dispose };
}

hairline({
  name: "datingpress",
  means: "A ticket dating press: the lever comes down with the pointer, the die stamps the ticket, and each full press counts.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[141, 73], [176, 158], [150, 171], null],
  mount,
});
