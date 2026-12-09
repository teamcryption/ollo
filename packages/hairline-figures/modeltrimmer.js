/**
 * Model trimmer: a dental lab trimmer, a motor block with a round guard over
 * an upright abrasive wheel and a work table in front. The pointer's distance
 * from the wheel is the speed: as it comes near, the wheel turns up on a
 * spring and its rim goes bright. At rest the wheel stands still and one
 * bright dot on its rim says where to look. The slider is the top speed.
 *
 * The pattern: one continuous value from a fixed screen point (spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], WX = 28, WZ = 48, WR = 18;

function cyl(P, a, b, r0, r1 = r0, n = 32) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map((x) => x / L);
  const ref = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [w[1] * ref[2] - w[2] * ref[1], w[2] * ref[0] - w[0] * ref[2], w[0] * ref[1] - w[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const toB = w[0] * V[0] + w[1] * V[1] + w[2] * V[2] > 0;
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: poly(toB ? ring(b, r1 - 1) : ring(a, r0 - 1)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[0, 0, 0], [56, 44, 0], [56, 0, 0], [0, 44, 0], [WX - 22, 14, WZ + 22], [WX + 22, 14, WZ + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, 56, 40, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 26));
  const [tr, ti] = rings(4, 26, 52, 46, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, 26, 28.5));
  put(solid(g), cyl(P, [WX, 4, WZ], [WX, 24, WZ], 22));
  const wheel = solid(g);
  put(wheel, cyl(P, [WX, 24, WZ], [WX, 27, WZ], WR));
  const slots = mk("path", { class: "nf lo" }, g);
  const hub = mk("path", { class: "nf" }, g);
  hub.setAttribute("d", poly(circ(3.5, 20).map((q) => P(WX + q.u, 27, WZ + q.v))));
  const mark = mk("circle", { r: 2.6, class: "dot" }, g);

  const ang = spring(0.6);
  let last = NaN, t = 0, over = false;
  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    let d = "";
    for (let k = 0; k < 3; k++) {
      const a = ang.x + (k * 2 * Math.PI) / 3;
      d += seg(P(WX + 6 * Math.cos(a), 27, WZ + 6 * Math.sin(a)), P(WX + 14 * Math.cos(a), 27, WZ + 14 * Math.sin(a)));
    }
    slots.setAttribute("d", d);
    place(mark, P(WX + 15.5 * Math.cos(ang.x + Math.PI / 3), 27, WZ + 15.5 * Math.sin(ang.x + Math.PI / 3)));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const AT = P(WX, 27, WZ);
  function retarget() {
    ang.t = 0.6 + (over ? t * 1.3 * Math.PI * top : 0);
    wheel.sil.classList.toggle("hi", over && t > 0.05);
    mark.setAttribute("class", over && t > 0.05 ? "dot m" : "dot");
    read.textContent = over ? Math.round(t * 3000 * top) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - AT[0], p[1] - AT[1]);
      over = d < 220; t = clamp(1 - (d - 30) / 140, 0, 1); retarget();
    },
    leave: () => { over = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { top = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "modeltrimmer",
  means: "A model trimmer: as the pointer comes near the wheel it spins up, faster the closer it gets, and its rim goes bright.",
  rules: [3, 4, 5, 8],
  range: [0.4, 1, 1],
  tour: [[103, 234], [150, 180], [190, 130], null],
  mount,
});
