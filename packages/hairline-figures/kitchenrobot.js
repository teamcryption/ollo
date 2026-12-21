/**
 * Robot chef: a kitchen counter with a hob, a pot on it and a chopping
 * board, under a gantry rail from which two robot arms hang on carriages.
 * One stirs the pot with its spoon, the other holds a pan. The pointer is
 * where the cooking goes: each arm swings on its own spring towards it,
 * within its reach, and the nearer arm is bright. At rest the stirring arm
 * leans into the pot and the pan is held out over the board, bright.
 * The slider is how quickly the arms follow.
 *
 * The pattern: a continuous aim (officechairs); the hit is on the counter
 * top, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CT = 30, AY = 3.5, LZ = 48;
const ARMS = [{ x: 35, L: 16, rest: 98, lo: 60, hi: 125, fz: 44.5 }, { x: 78, L: 20, rest: 118, lo: 40, hi: 152, fz: 40 }];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const D = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [110, 0, 0], [110, 36, 0], [0, 36, 0], [-1, 0, 80], [111, 7, 80], [44, 36, 36]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(0, 0, 110, 36, 0, CT, 2, 1);
  mk("path", { class: "nf lo", d: [28, 56, 84].map((x) => seg(P(x, 36, 4), P(x, 36, CT - 4))).join("") + seg(P(0.5, 36, 3), P(110, 36, 3)) + seg(P(110, 35.5, 3), P(110, 1, 3)) }, g);
  box(22, 8, 48, 30, CT, CT + 1, 1.5, 0.8);
  box(64, 12, 96, 30, CT, CT + 2, 2, 1);
  box(24.5, 17.5, 27, 20.5, 40, 42, 0.6, 0.3);
  put(solid(g), prism(P, front, disc(35, 19, 8.5, 36), disc(35, 19, 7.4, 36), CT + 1, 44));
  box(43, 17.5, 45.5, 20.5, 40, 42, 0.6, 0.3);

  const arms = ARMS.map((A, k) => {
    const grp = mk("g", {}, g), a = A.rest * D;
    const tool = k === 0 ? mk("path", { class: "nf sil" }, grp) : null;
    const pan = k === 1 ? solid(grp) : null, handle = k === 1 ? mk("path", { class: "nf sil" }, grp) : null;
    const arm = { ...A, k, grp, tool, pan, handle, fore: solid(grp), link: solid(grp), sp: spring(a, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
    arm.linkRing = rings(-2.6, -2.4, A.L + 2.4, 2.4, 2.2, 0.8);
    put(solid(grp), prism(P, front, disc(A.x, AY, 3.6, 24), disc(A.x, AY, 2.8, 24), LZ - 0.5, LZ + 4.5));
    put(solid(grp), prism(P, front, disc(A.x, AY, 2, 18), null, LZ + 4.5, 69));
    return arm;
  });
  box(1, 1, 6, 6, CT, 74, 1.2, 0.6);
  box(104, 1, 109, 6, CT, 74, 1.2, 0.6);
  for (const A of ARMS) box(A.x - 6, -0.5, A.x + 6, 7.5, 69, 74, 1.4, 0.7);
  box(-1, 0, 111, 7, 74, 80, 1.6, 0.8);

  function draw(arm) {
    const a = arm.sp.x;
    if (Math.abs(a - arm.drawn) < 1e-4) return;
    arm.drawn = a;
    const c = Math.cos(a), s = Math.sin(a), tx = arm.x + arm.L * c, ty = AY + arm.L * s;
    if (arm.k === 0) arm.tool.setAttribute("d", seg(P(tx, ty, arm.fz), P(tx + 3 * c, ty + 3 * s, 39)));
    else {
      put(arm.pan, prism(P, front, disc(tx + 10 * c, ty + 10 * s, 6.5), disc(tx + 10 * c, ty + 10 * s, 5.6), 36, 38.6));
      arm.handle.setAttribute("d", seg(P(tx, ty, arm.fz), P(tx + 4 * c, ty + 4 * s, 37.8)));
    }
    put(arm.fore, prism(P, front, disc(tx, ty, 1.8, 16), null, arm.fz, LZ + 0.5));
    put(arm.link, prism(P, front, turn(arm.linkRing[0], a, arm.x, AY), turn(arm.linkRing[1], a, arm.x, AY), LZ, LZ + 4));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const arm of arms) { if (stepS(arm.sp, dt)) m = true; draw(arm); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const arm of arms) {
      if (over) {
        const d = Math.abs(over[0] - arm.x);
        if (d < bd) { bd = d; near = arm; }
        arm.sp.t = clamp(Math.atan2(over[1] - AY, over[0] - arm.x), arm.lo * D, arm.hi * D);
      } else arm.sp.t = arm.rest * D;
    }
    for (const arm of arms) {
      const on = arm === near;
      arm.link.sil.classList.toggle("hi", on);
      arm.fore.sil.classList.toggle("hi", on);
      if (arm.pan) arm.pan.sil.classList.toggle("hi", !near);
    }
    read.textContent = near ? Math.round(near.sp.t / D) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], CT);
      over = x < -10 || x > 120 || y < 4 || y > 60 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const arm of arms) { arm.sp.k = 100 * v; arm.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "kitchenrobot",
  means: "A counter with two rail-mounted robot arms, one stirring a pot, one holding a pan: both swing towards the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[148, 175], [183, 206], [247, 224], null],
  mount,
});
