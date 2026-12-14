/**
 * Mitad: a round clay griddle on its clay stove, with the fire mouth on the
 * stove's side, an injera spread on the plate full of its eyes, and the domed
 * lid with its knob. The pointer's place on the plate lifts the lid from its
 * far hinge: nearer the front, the higher it opens, and the injera's eyes
 * near the pointer show up. At rest the lid sits barely ajar, bright. The
 * slider is the reach of the lift.
 *
 * The pattern: one continuous value (a spring) from the pointer on a fixed
 * plane through the plate; eyes fall off with distance from the pointer.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 40, ZS = 16, ZP = 19, H = 15, REST = 9;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.5);
  const lift = (x, y, h, A) => { const dx = x + R, c = Math.cos(A), s = Math.sin(A); return [-R + dx * c - h * s, y, ZP + dx * s + h * c]; };
  fit(C, [[-R - 4, -R - 4, 0], [R + 4, R + 4, 0], [R + 4, -R - 4, 0], [-R - 4, R + 4, 0], lift(R, 0, H + 4, rad(62))], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const stove = solid(g);
  put(stove, prism(P, front, disc(0, 0, R - 3), disc(0, 0, R - 5), 0, ZS));
  const mouth = [], a0 = Math.PI / 4, rs = R - 3;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, a = a0 - 0.32 + t * 0.64;
    mouth.push(P(rs * Math.cos(a), rs * Math.sin(a), 1 + 8 * Math.sin(t * Math.PI) + (t > 0 && t < 1 ? 1.5 : 0)));
  }
  mk("path", { class: "nf lo", d: open(mouth) }, stove.g);
  put(solid(g), prism(P, front, disc(0, 0, R + 3), disc(0, 0, R + 1), ZS, ZP));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, R - 4), ZP + 0.4)) }, g);
  const eyes = [];
  for (let x = -30; x <= 30; x += 8) for (let y = -30; y <= 30; y += 8) {
    const jx = x + ((y / 8) % 2 ? 4 : 0);
    if (Math.hypot(jx, y) > R - 9) continue;
    const el = flatDot(g, C, 1.1, "dot off");
    place(el, P(jx, y, ZP + 0.5));
    eyes.push({ el, x: jx, y });
  }
  const lid = mk("path", { class: "sil" }, g), rim = mk("path", { class: "nf lo" }, g), knob = mk("path", { class: "nf" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const A = rad(deg), pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * (Math.PI / 2);
      for (const q of disc(0, 0, R * Math.cos(t), 40)) pts.push(P(...lift(q.u, q.v, H * Math.sin(t), A)));
    }
    lid.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", poly(disc(0, 0, R - 2, 48).map((q) => P(...lift(q.u, q.v, 1.6, A)))));
    const kp = [];
    for (const h of [H, H + 4]) for (const q of disc(0, 0, 4, 16)) kp.push(P(...lift(q.u, q.v, h, A)));
    knob.setAttribute("d", poly(hull(kp)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZP);
    return Math.hypot(x, y) > R + 10 ? null : [x, y];
  }
  let key = "";
  function setActive(p) {
    const k = p ? Math.round(p[0]) + "," + Math.round(p[1]) : "rest";
    if (k === key) return;
    key = k;
    const deg = p ? lerp(16, 16 + 46 * amt, clamp((p[0] + p[1] + R) / (2.4 * R), 0, 1)) : REST;
    sp.t = deg;
    eyes.forEach((e) => e.el.setAttribute("class", p && Math.hypot(e.x - p[0], e.y - p[1]) < 15 ? "dot m" : "dot off"));
    read.textContent = p ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  lid.classList.add("hi");
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; }, destroy: bag.dispose };
}

hairline({
  name: "mitad",
  means: "A clay mitad griddle: its domed lid lifts from the far hinge toward the pointer, showing the injera's eyes near it.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1],
  tour: [[180, 205], [200, 238], [235, 222], null],
  mount,
});
