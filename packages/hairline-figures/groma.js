/**
 * Groma: the Roman surveyor's cross on its staff, a stone foot, a tall staff,
 * and two crossed arms on top with a plumb line and bob at each of the four
 * ends. The pointer is the line to be laid out: the cross turns on a spring
 * until its first arm points at it, and that arm's plumb line is bright. At
 * rest the cross sits a little askew, first bob bright. The slider is how
 * quickly the cross follows.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const L = 30, ZT = 74, ZB = 44, REST = 0.42;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([(L + 3) * Math.cos(a), (L + 3) * Math.sin(a), ZT + 4], [16 * Math.cos(a), 16 * Math.sin(a), 0]); }
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-14, -14, 14, 14, 4, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  const [cr, ci] = rings(-6, -6, 6, 6, 2.5, 1);
  put(solid(g), prism(P, front, cr, ci, 5, 9));
  const backBobs = mk("g", {}, g);
  const staff = solid(g);
  put(staff, prism(P, front, circ(2.2, 20), null, 9, ZT - 1));
  const frontBobs = mk("g", {}, g);
  const barA = solid(g), barB = solid(g);
  const hub = solid(g);
  put(hub, prism(P, front, circ(3.6, 24), circ(2.6, 24), ZT + 4.4, ZT + 6));
  const [ar, ai] = rings(-L, -1.8, L, 1.8, 1.2, 0.6);
  const bobs = [0, 1, 2, 3].map((k) => {
    const grp = mk("g", {}, backBobs);
    const line = mk("path", { class: "nf lo" }, grp);
    const body = solid(grp);
    const dot = mk("circle", { r: 1.7, class: "dot off" }, grp);
    return { k, grp, line, body, dot, side: null };
  });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, aim = -1;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(barA, prism(P, front, turn(ar, a), turn(ai, a), ZT, ZT + 2.2));
    put(barB, prism(P, front, turn(ar, a + Math.PI / 2), turn(ai, a + Math.PI / 2), ZT + 2.2, ZT + 4.4));
    for (const b of bobs) {
      const t = a + (b.k * Math.PI) / 2, x = (L - 2) * Math.cos(t), y = (L - 2) * Math.sin(t);
      b.line.setAttribute("d", seg(P(x, y, ZT), P(x, y, ZB + 6)));
      const bob = circ(2.4, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
      put(b.body, prism(P, front, bob, null, ZB, ZB + 6));
      place(b.dot, P(x, y, ZB - 2.5));
      const side = x + y > 0;
      if (side !== b.side) { b.side = side; (side ? frontBobs : backBobs).appendChild(b.grp); }
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over) { const phi = Math.atan2(over[1], over[0]); sp.t = sp.t + wrap(phi - sp.t); }
    else sp.t = sp.t + wrap(REST - sp.t);
    for (const b of bobs) {
      const on = b.k === 0;
      b.dot.setAttribute("class", on ? "dot" : "dot off");
      b.line.setAttribute("class", on && over ? "nf hi" : "nf lo");
    }
    const deg = Math.round(((sp.t * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r < 6 || r > L + 40 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "groma",
  means: "A Roman surveyor's groma: the cross on its staff turns until its first arm points at the pointer, plumb bobs swinging round.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[329, 268], [62, 291], [250, 300], null],
  mount,
});
