/**
 * Store window: a shop's display window, a raised floor between a back wall,
 * two side walls and a valance across the top, with three mannequins on
 * turntables. Each mannequin is a turntable, a stand, a tapered torso with
 * broad shoulders and a head. The pointer is the passer-by: every mannequin
 * turns on its own spring to face it, and the nearest is bright. At rest they
 * face the street, each a little askew, the middle one bright. The slider is
 * how quickly they follow.
 *
 * The pattern: a continuous aim (officechairs); the hit is on the window
 * floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -10, X1 = 96, Y0 = -22, Y1 = 20, FL = 6, WH = 66, N = 3;
const SPOT = [[14, -2], [44, 2], [74, -3]], SKEW = [-30, 10, 34], FAV = 1;
const ell = (a, b, n = 24) => circ(1, n).map((q) => {
  const nu = q.nu / a, nv = q.nv / b, l = Math.hypot(nu, nv);
  return { u: q.u * a, v: q.v * b, nu: nu / l, nv: nv / l };
});
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X0, Y1, 0], [X1, Y0, 0], [X0, Y0, WH], [X1, Y1, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the window: back wall and left wall, then the floor, then the mannequins, then the right wall and valance
  box(X0, Y0, X1, Y0 + 4, 0, WH);
  box(X0, Y0, X0 + 4, Y1, 0, WH);
  box(X0 + 2, Y0 + 2, X1 - 2, Y1, 0, FL, 2, 1.2);
  box(X0, Y0, X1 + 2, Y0 + 9, WH - 6, WH, 1.5, 0.8);
  mk("path", { class: "nf lo", d: open([P(X0 + 4, Y0 + 4, WH - 16), P(X1, Y0 + 4, WH - 16)]) + open([P(X0 + 4, Y0 + 4, FL + 2), P(X0 + 4, Y1 - 2, FL + 2)]) }, g);

  const HIP = ell(4, 6.5), SH = ell(3.6, 12), SHI = ell(2.8, 11.2), HEAD = [ell(2.8, 2.8, 16), ell(3.9, 3.9, 16)];
  const mq = SPOT.map(([cx, cy], k) => {
    const rest = Math.PI / 4 + SKEW[k] * (Math.PI / 180);
    return { k, cx, cy, rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
  });
  for (const m of mq) {
    const disc = circ(10, 40).map((q) => ({ ...q, u: q.u + m.cx, v: q.v + m.cy }));
    const discI = circ(8.8, 40).map((q) => ({ ...q, u: q.u + m.cx, v: q.v + m.cy }));
    m.table = solid(g);
    put(m.table, prism(P, front, disc, discI, FL, FL + 2.4));
    put(solid(g), prism(P, front, circ(1.1, 12).map((q) => ({ ...q, u: q.u + m.cx, v: q.v + m.cy })), null, FL + 2.4, FL + 14));
    m.torso = solid(g);
    m.head = solid(g);
  }
  box(X0 + 2, Y1 - 3, X1 - 2, Y1, FL, FL + 3, 1, 0.5);

  function draw(m) {
    const a = m.sp.x;
    if (Math.abs(a - m.drawn) < 1e-4) return;
    m.drawn = a;
    const T = (r) => turn(r, a, m.cx, m.cy);
    const z0 = FL + 14, z1 = FL + 42;
    m.torso.sil.setAttribute("d", poly(hull(ringAt(P, T(HIP), z0).concat(ringAt(P, T(SH), z1)))));
    m.torso.cr.setAttribute("d", open(ringAt(P, run(T(SHI), front), z1)));
    const hz = z1 + 1;
    m.head.sil.setAttribute("d", poly(hull(ringAt(P, T(HEAD[0]), hz).concat(ringAt(P, T(HEAD[1]), hz + 4.5), ringAt(P, T(HEAD[0]), hz + 9)))));
    m.head.cr.setAttribute("d", open([P(m.cx + 3.9 * Math.cos(a), m.cy + 3.9 * Math.sin(a), hz + 5.5), P(m.cx + 4.1 * Math.cos(a), m.cy + 4.1 * Math.sin(a), hz + 3.2)]));
  }

  const B = register(stage, (dt) => {
    let mv = false;
    for (const m of mq) { if (stepS(m.sp, dt)) mv = true; draw(m); }
    return mv;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const m of mq) {
      if (over) {
        const d = Math.hypot(over[0] - m.cx, over[1] - m.cy);
        if (d < bd) { bd = d; near = m; }
        const aim = d < 5 ? m.sp.t : Math.atan2(over[1] - m.cy, over[0] - m.cx);
        m.sp.t = m.sp.t + wrap(aim - m.sp.t);
      } else m.sp.t = m.sp.t + wrap(m.rest - m.sp.t);
    }
    for (const m of mq) {
      const on = over ? m === near : m.k === FAV;
      m.torso.sil.classList.toggle("hi", on);
      m.head.sil.classList.toggle("hi", on);
    }
    if (near) {
      const deg = Math.round((((near.sp.t * 180) / Math.PI) % 360 + 360) % 360);
      read.textContent = deg + "°";
    } else read.textContent = "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], FL + 16);
      over = x < X0 - 8 || x > X1 + 8 || y < Y0 - 30 || y > Y1 + 40 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const m of mq) { m.sp.k = 100 * v; m.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "storewindow",
  means: "A shop window with three mannequins on turntables: each turns to face the pointer, and the nearest one is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[80, 165], [174, 203], [250, 240], null],
  mount,
});
