/**
 * Ointment mill: a three-roll mill, a rounded base with two side frames and
 * three steel rollers between them, driven by a crank on the near frame. The
 * pointer sets the speed by where it is across the mill: the crank turns to
 * it on a spring and the three rollers turn with it, in opposite senses, at
 * their own ratios. At rest the crank is part-way round, the crank bright.
 * The slider is how quickly the crank follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XF = 30, XO = 36, ZR = 34, R = 6.5, YS = [-15, 0, 15], RATIO = [-1.6, 1, -0.6], ARM = 12, REST = 0.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-46, -32, 0], [46, 32, 0], [46, -32, 0], [-46, 32, 0], [XO + 14, 0, ZR + ARM + 3], [-XO, -22, ZR + 10]], 200, 168);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), ax = P(1, 0, 0), ay = P(0, 1, 0), az = P(0, 0, 1);
  const rx = [ax[0] - o[0], ay[0] - o[0], az[0] - o[0]], ry = [ax[1] - o[1], ay[1] - o[1], az[1] - o[1]];
  let V = [rx[1] * ry[2] - rx[2] * ry[1], rx[2] * ry[0] - rx[0] * ry[2], rx[0] * ry[1] - rx[1] * ry[0]];
  if (V[2] < 0) V = V.map((q) => -q);
  const g = mk("g", {}, svg);
  // a ring in the plane x = const: u runs along y, v along z
  const ringX = (ring, x) => ring.map((q) => P(x, q.u, q.v));
  const slabX = (x0, x1, y0, z0, y1, z1, r, b) => {
    const s = solid(g), out = rrect(y0, z0, y1, z1, r, 4), inn = rrect(y0 + b, z0 + b, y1 - b, z1 - b, r - b, 4);
    s.sil.setAttribute("d", poly(hull(ringX(out, x0).concat(ringX(out, x1)))));
    s.cr.setAttribute("d", poly(ringX(inn, x1)));
    return s;
  };
  const cylX = (s, x0, x1, y, z, r) => {
    const ring = Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return { u: y + r * Math.cos(t), v: z + r * Math.sin(t) }; });
    s.sil.setAttribute("d", poly(hull(ringX(ring, x0).concat(ringX(ring, x1)))));
    s.cr.setAttribute("d", poly(ringX(ring, x1)));
  };

  const [br, bi] = rings(-46, -32, 46, 32, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  slabX(-XO, -XF, -26, 8, 26, ZR + 10, 6, 1.4);
  const rollers = YS.map((y, i) => {
    const s = solid(g);
    const ring = Array.from({ length: 28 }, (_, k) => { const t = (k / 28) * Math.PI * 2; return { u: y + R * Math.cos(t), v: ZR + R * Math.sin(t) }; });
    s.sil.setAttribute("d", poly(hull(ringX(ring, -XF).concat(ringX(ring, XF)))));
    s.cr.remove();
    const mark = mk("path", { class: "nf lo" }, g);
    return { i, y, s, mark };
  });
  slabX(XF, XO, -26, 8, 26, ZR + 10, 6, 1.4);
  cylX(solid(g), XO, XO + 4, 0, ZR, 3);
  const arm = mk("path", { class: "nf sil" }, g);
  const handle = solid(g);

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(th.x - drawn) < 1e-4) return;
    drawn = th.x;
    for (const r of rollers) {
      const f = th.x * RATIO[r.i];
      let d = "";
      for (const ph of [f, f + Math.PI]) {
        const n = [0, Math.cos(ph), Math.sin(ph)];
        if (n[1] * V[1] + n[2] * V[2] > 0.15) d += seg(P(-XF + 1, r.y + R * n[1], ZR + R * n[2]), P(XF - 1, r.y + R * n[1], ZR + R * n[2]));
      }
      r.mark.setAttribute("d", d);
    }
    const hy = ARM * Math.cos(th.x), hz = ZR + ARM * Math.sin(th.x);
    arm.setAttribute("d", seg(P(XO + 4, 0, ZR), P(XO + 4, hy, hz)));
    cylX(handle, XO + 4, XO + 13, hy, hz, 1.9);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    th.t = over == null ? REST : REST + (over / 120) * Math.PI * 2;
    const rest = over == null;
    arm.classList.toggle("hi", rest);
    handle.sil.classList.toggle("hi", rest);
    rollers.forEach((r) => r.s.sil.classList.toggle("hi", !rest && r.i === 1));
    read.textContent = over == null ? "rest" : over + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > 80 || Math.abs(y) > 80 ? null : Math.round(clamp((p[0] - 90) / 220, 0, 1) * 120);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ointmentmill",
  means: "A three-roll ointment mill: the pointer sets the speed, the crank turns to it and the three rollers turn with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 131], [150, 200], [260, 220], null],
  mount,
});
