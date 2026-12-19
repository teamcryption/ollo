/**
 * Round buddle: a round settling basin with a centre post and four sweep arms
 * on stays, a brush hanging from each arm's tip. The pointer is what the
 * sweep turns to: the spider swings on a spring until the nearest arm points
 * at it, and that arm is bright. Nearer the post reads faster. At rest the
 * arms stand askew, one bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous aim (officechairs); the hit is on the basin's top plane.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 40, TOP = 7, AZ = 15, POST = 27, REST = 0.35, Q = Math.PI / 2;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const wrapq = (a) => a - Q * Math.round(a / Q);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, POST]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 64), circ(R - 2.6, 64), 0, TOP));
  const post = solid(g);
  put(post, prism(P, front, circ(3.6, 24), circ(2.8, 24), TOP, POST));
  const ARM = rrect(4, -1.4, R - 5, 1.4, 1, 4), ARMI = rrect(4.5, -0.9, R - 5.5, 0.9, 0.5, 4);
  const arms = [];
  for (let k = 0; k < 4; k++) {
    const grp = mk("g", {}, g);
    arms.push({ k, grp, gear: mk("path", { class: "nf lo" }, grp), s: solid(grp) });
  }
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a0 = sp.x;
    if (Math.abs(a0 - drawn) < 1e-4) return;
    drawn = a0;
    const keyed = [{ el: post.g, d: 0 }];
    for (const arm of arms) {
      const a = a0 + arm.k * Q, c = Math.cos(a), s = Math.sin(a), L = R - 6;
      put(arm.s, prism(P, front, turn(ARM, a), turn(ARMI, a), AZ, AZ + 2.4));
      arm.gear.setAttribute("d", seg(P(0, 0, POST - 1), P(c * L * 0.62, s * L * 0.62, AZ + 2.4)) + seg(P(c * L, s * L, AZ), P(c * L, s * L, TOP + 1.2)));
      keyed.push({ el: arm.grp, d: c + s });
    }
    keyed.sort((p, q) => p.d - q.d).forEach((it) => g.appendChild(it.el));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aimAt(p) {
    let on = 0, txt = "rest";
    if (p) {
      const aim = Math.atan2(p[1], p[0]);
      sp.t = sp.t + wrapq(aim - sp.t);
      on = ((Math.round(wrap(aim - sp.t) / Q) % 4) + 4) % 4;
      txt = Math.round(clamp(4 + 10 * (1 - Math.hypot(p[0], p[1]) / R), 4, 14)) + " rpm";
    } else sp.t = sp.t + wrapq(REST - sp.t);
    arms.forEach((arm) => arm.s.sil.classList.toggle("hi", arm.k === on));
    read.textContent = txt;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (pt) => { const [x, y] = unproj(C, pt[0], pt[1], TOP); aimAt(Math.hypot(x, y) > R + 16 ? null : [x, y]); },
    leave: () => aimAt(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aimAt(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "roundbuddle",
  means: "A round buddle: the sweep arms swing on a spring until the nearest one points at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[244, 172], [140, 136], [200, 214], null],
  mount,
});
