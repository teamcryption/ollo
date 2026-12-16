/**
 * Trotting sulky: a light two-wheeled racing cart, two tall spoked wheels on
 * one axle, a small seat on a post over it, and two long shafts with a cross
 * bar, pivoting on the axle. The pointer is where the horse would be: the
 * shafts tilt on the axle to point at it, on a spring, clamped between
 * resting on the ground and raised high. At rest the shafts lie down, tips
 * near the floor, the seat bright. The slider is how high they may rise.
 *
 * The pattern: a continuous aim (a spring on one angle); the pointer is read
 * on the shafts' own vertical plane, which never moves.
 */
const { Cam, fit, facing, hull, poly, prism, proj, rings, seg, unproj, clamp, spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid } = HL;

const R = 28, W = 22, SW = 13, L = 96, BACK = 12, REST = -0.29, TW = 1.4;
const ring = (P, c, r, off, n = 40) => {
  const o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI; o.push(P(c[0] + r * Math.cos(t), c[1] + off, c[2] + r * Math.sin(t))); }
  return o;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-R - 4, -W - 4, 0], [L + 2, SW, 0], [-R, -W, 2 * R + 2], [L * Math.cos(0.5) + 2, 0, R + L * Math.sin(0.5) + 2], [0, W + 4, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (y) => {
    const c = [0, y, R];
    mk("path", { class: "sil", d: poly(hull(ring(P, c, R, -TW).concat(ring(P, c, R, TW)))) }, g);
    mk("path", { class: "nf lo", d: poly(ring(P, c, R - 2.4, TW)) }, g);
    mk("path", { class: "nf lo", d: ring(P, c, R - 2.4, TW, 14).map((q) => seg(P(0, y + TW, R), q)).join("") }, g);
  };
  place(flatDot(g, C, 1.6, "dot off"), P(0, -W, 0));
  wheel(-W);
  const farShaft = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "nf sil", d: seg(P(0, -W, R), P(0, W, R)) + seg(P(-2, -5, R), P(-6, 0, R + 16)) + seg(P(-2, 5, R), P(-6, 0, R + 16)) }, g);
  const [sr, si] = rings(-15, -9, 1, 9, 4, 1.4);
  const seat = solid(g);
  put(seat, prism(P, front, sr, si, R + 16, R + 20));
  const cross = mk("path", { class: "nf sil" }, g), nearShaft = mk("path", { class: "nf sil" }, g);
  place(flatDot(g, C, 1.6, "dot off"), P(0, W, 0));
  wheel(W);
  const sp = spring(REST);
  let drawn = NaN, over = false;
  const at = (s, y, a) => P(s * Math.cos(a), y, R + s * Math.sin(a));

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const shaft = (y) => seg(at(-BACK, y, a), at(L, y * 0.55, a)) + seg(at(-BACK, y + 1.6, a), at(L, y * 0.55 + 1.6, a));
    farShaft.setAttribute("d", shaft(-SW));
    nearShaft.setAttribute("d", shaft(SW - 1.6));
    cross.setAttribute("d", seg(at(56, -SW * 0.8, a), at(56, SW * 0.8, a)) + seg(at(58, -SW * 0.8, a), at(58, SW * 0.8, a)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t;
    seat.sil.classList.toggle("hi", !over);
    for (const e of [farShaft, nearShaft, cross]) e.classList.toggle("hi", over);
    read.textContent = over ? Math.round((t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      // where the pointer's ray meets the plane y = 0, the shafts' own plane
      const [x0, y0] = unproj(C, p[0], p[1], 0), [x1, y1] = unproj(C, p[0], p[1], 10);
      const z = (-y0 / (y1 - y0)) * 10, x = x0 + (z / 10) * (x1 - x0);
      over = x > -40 && x < L + 50 && z > -30 && z < 130;
      if (!over) return aim(REST);
      aim(clamp(Math.atan2(z - R, Math.max(x, 10)), REST, 0.08 + 0.42 * lift));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim(REST);
  return { set: (v) => { lift = v; }, destroy: bag.dispose };
}

hairline({
  name: "sulky",
  means: "A trotting sulky: its two long shafts tilt up on the axle to point at the pointer, from resting on the ground to raised high.",
  rules: [1, 3, 5, 8],
  range: [0.2, 1, 1],
  tour: [[255, 144], [320, 112], [240, 190], null],
  mount,
});
