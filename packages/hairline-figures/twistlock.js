/**
 * Twist lock: a container corner lock, a flanged body with a lower cone that
 * seats in the chassis, an upper cone that enters the box's corner casting,
 * and a handle on the shaft. The pointer's place across the lock twists the
 * upper cone and its handle up to a quarter turn on a spring, to lock. At
 * rest the cone stands a little turned and the handle is the bright mark.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, proj, rad, rings, prism, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid, unproj,
} = HL;

const REST = 18, F0 = 0, F1 = 7;

const turn = (ring, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 4.3);
  fit(C, [[0, 0, -22], [0, 0, 31], [-24, 24, -4], [24, -24, -4], [24, 24, -4], [-24, -24, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const base = rrect(-10, -5, 10, 5, 4.5, 6), tip = rrect(-5, -2.5, 5, 2.5, 2.4, 6);
  const tipIn = rrect(-4, -1.6, 4, 1.6, 1.5, 6);
  // the lower cone, fixed, pointing down
  mk("path", { class: "sil", d: poly(hull(ringAt(P, base, F0).concat(ringAt(P, base, -8), ringAt(P, tip, -22)))) }, g);
  // the handle on the shaft, under the flange
  const handle = solid(g);
  // the flange
  const [fr, fi] = rings(-17, -13, 17, 13, 5, 1.6);
  put(solid(g), prism(P, front, fr, fi, F0, F1));
  // the neck and the upper cone, which turns
  const neck = solid(g), cone = solid(g);

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const a = Math.round(th.x * 10) / 10;
    if (a === last) return;
    last = a;
    const b = turn(base, a), t = turn(tip, a), ti = turn(tipIn, a);
    const nk = turn(rrect(-7, -4, 7, 4, 3.5, 6), a);
    neck.sil.setAttribute("d", poly(hull(ringAt(P, nk, F1).concat(ringAt(P, nk, F1 + 3)))));
    neck.cr.setAttribute("d", "");
    cone.sil.setAttribute("d", poly(hull(ringAt(P, b, F1 + 3).concat(ringAt(P, b, F1 + 11), ringAt(P, t, F1 + 24)))));
    cone.cr.setAttribute("d", open(ringAt(P, run(ti, front), F1 + 24)) + open(ringAt(P, run(b, front), F1 + 11)));
    // the handle: a bar out from the shaft, turning with it, and its grip
    const c = Math.cos(rad(a + 60)), s = Math.sin(rad(a + 60)), L = 30;
    const bar = [];
    for (const [u, w] of [[0, -2], [L, -2], [L, 2], [0, 2]]) bar.push([u * c - w * s, u * s + w * c]);
    const ring = bar.map(([x, y]) => ({ u: x, v: y }));
    const grip = rrect(L - 3, -3.5, L + 4, 3.5, 3, 4).map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c }));
    handle.sil.setAttribute("d", poly(hull(ringAt(P, ring, -3).concat(ringAt(P, ring, -1), ringAt(P, grip, -4.5), ringAt(P, grip, 0)))));
    handle.cr.setAttribute("d", "");
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const sx0 = P(-24, 24, 0)[0], sx1 = P(24, -24, 0)[0];
  let on = null;
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, F1);
    if (!(wx > -30 && wx < 40 && wy > -30 && wy < 40)) return leave();
    const t = clamp((sx - sx0) / (sx1 - sx0), 0, 1);
    th.t = lerp(REST, 90, t * reach / 100);
    if (on !== true) { on = true; cone.sil.classList.add("hi"); handle.sil.classList.remove("hi"); }
    read.textContent = Math.round(th.t) + "°";
    B.wake();
  }
  function leave() {
    th.t = REST;
    if (on !== false) { on = false; cone.sil.classList.remove("hi"); handle.sil.classList.add("hi"); }
    read.textContent = "rest";
    B.wake();
  }

  leave();
  draw();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "twistlock",
  means: "A container twist lock: the pointer across it turns the upper cone and its handle up to a quarter turn, to lock.",
  rules: [1, 3, 5, 8],
  range: [20, 100, 100],
  tour: [[110, 170], [200, 120], [300, 170], null],
  mount,
});
