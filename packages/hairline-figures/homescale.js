/**
 * Home scale: a beam balance on a round foot, a small house standing on one
 * pan and stacks of coins on the other. The pointer is the hand on the beam:
 * the side it is over goes down and the other rises, farther the nearer it is
 * to the end. At rest the house weighs a little more, bright. The slider is
 * how far the beam may tip.
 *
 * The pattern: a continuous lean (terrain's spring, on one angle); the hit is
 * the pointer's screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ARM = 50, Q = Math.SQRT1_2, ZB = 40, RISE = 9, PR = 29, REST = -6;
const disc = (x, y, r, n = 44) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.15), top = ZB + RISE + 18;
  fit(C, [[-ARM * Q - 20, ARM * Q + 20, 30], [ARM * Q + 20, -ARM * Q - 20, 30], [22, 22, 0], [-ARM * Q, ARM * Q, top + 48]], 200, 173);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const cyl = (par, x, y, r, z0, z1, b = 1.4) => { const s = solid(par); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };

  cyl(g, 0, 0, 30, 0, 5, 2);
  const col = solid(g), neck = disc(0, 0, 5);
  put(col, { sil: poly(hull([...ringAt(P, disc(0, 0, 19), 5), ...ringAt(P, disc(0, 0, 10), 17), ...ringAt(P, neck, 34), ...ringAt(P, neck, ZB + 3)])), crease: open(ringAt(P, disc(0, 0, 10).filter(front), 17)) });
  const beam = solid(g), hub = mk("path", { class: "sil" }, g), pin = flatDot(g, C, 1.6, "dot off");
  // the hub faces us: a round boss on the beam
  const boss = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; boss.push(P(6 * Q * Math.cos(a) + 4, -6 * Q * Math.cos(a) + 4, ZB + 6 * Math.sin(a))); }
  hub.setAttribute("d", poly(boss));
  place(pin, P(4, 4, ZB));

  // one side: a stem from the beam's end, a dished pan, and its load, drawn at height 0 and moved as one
  function side(sg) {
    const x = sg * ARM * Q, y = -x, grp = mk("g", {}, g);
    cyl(grp, x, y, 3, 0, RISE, 0.8);
    const s = solid(grp), z = RISE;
    put(s, { sil: poly(hull([...ringAt(P, disc(x, y, 12), z - 2), ...ringAt(P, disc(x, y, PR - 3), z + 2), ...ringAt(P, disc(x, y, PR), z + 6)])), crease: poly(ringAt(P, disc(x, y, PR - 2), z + 6)) });
    return { x, y, grp, pan: s.sil, marks: [s.sil], last: NaN };
  }
  const L = side(-1), R = side(1), Z = RISE + 6;

  // the house: gable wall to the right, the long wall and its slope to the left
  {
    const x0 = L.x - 17, x1 = L.x + 17, y0 = L.y - 14, y1 = L.y + 14, zw = Z + 20, zr = Z + 37, ym = L.y, par = L.grp;
    const path = (cls, d) => mk("path", { class: cls, d }, par);
    const G = (x) => fillet([[y0, Z], [y1, Z], [y1, zw], [ym, zr], [y0, zw]], [1, 1, 1, 1, 1], 3).map(([y, z]) => P(x, y, z));
    L.marks.push(path("sil", poly(hull([...G(x0), ...G(x1)]))));
    const win = (a, b, c, d) => poly([P(a, y1, c), P(b, y1, c), P(b, y1, d), P(a, y1, d)]) + seg(P((a + b) / 2, y1, c), P((a + b) / 2, y1, d));
    path("nf lo", win(x0 + 4, x0 + 13, Z + 4, Z + 12) + win(x1 - 13, x1 - 4, Z + 4, Z + 12));
    path("nf", open([P(x1, ym + 5, Z), P(x1, ym + 5, Z + 14), P(x1, ym - 4, Z + 14), P(x1, ym - 4, Z)]));
    const k = (zr - zw) / 14, o = 4;
    const slab = (ye) => {
      const q = [[ye, zw - o * k], [ym, zr], [ym, zr + 4], [ye, zw - o * k + 4]];
      const E = (x) => fillet(q, [0.6, 0.6, 0.6, 0.6], 3).map(([y, z]) => P(x, y, z));
      L.marks.push(path("sil", poly(hull([...E(x0 - o), ...E(x1 + o)]))));
      path("nf lo", poly(E(x1 + o)));
    };
    slab(y0 - o);
    const cx = x0 + 6, s = solid(par);
    put(s, prism(P, front, ...rings(cx - 4, ym - 4, cx + 4, ym + 4, 0.8, 1.6), zr - 4, zr + 13));
    slab(y1 + o);
  }
  // the coins: four stacks, back to front
  for (const [dx, dy, n] of [[-12, -5, 10], [6, -13, 6], [-4, 13, 4], [13, 6, 8]]) {
    const x = R.x + dx, y = R.y + dy, r = 8.6, h = 3.4, s = cyl(R.grp, x, y, r, Z, Z + n * h, 2.4), f = disc(x, y, r).filter(front);
    const arcs = [];
    f.sort((a, b) => (b.u - x) - (b.v - y) - ((a.u - x) - (a.v - y)));
    for (let i = 1; i < n; i++) arcs.push(open(ringAt(P, f.slice(2, -2), Z + i * h)));
    mk("path", { class: "nf lo", d: arcs.join("") }, s.g);
    R.marks.push(s.sil);
  }

  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), e = [];
    for (const n of [-3, 3]) for (const [t, w] of [[-ARM - 5, 2], [0, 4.5], [ARM + 5, 2]]) for (const u of [-w, w])
      e.push(P((t * c + u * s) * Q + n * Q, -(t * c + u * s) * Q + n * Q, ZB - t * s + u * c));
    const l = (t, u) => P((t * c + u * s) * Q + 3 * Q, -(t * c + u * s) * Q + 3 * Q, ZB - t * s + u * c);
    put(beam, { sil: poly(hull(e)), crease: open([l(-ARM - 4, 1.2), l(0, 3), l(ARM + 4, 1.2)]) });
    const o = P(0, 0, 0);
    for (const [it, sg] of [[L, -1], [R, 1]]) {
      const p = P(sg * (c - 1) * ARM * Q, -sg * (c - 1) * ARM * Q, ZB + 2 - sg * ARM * s);
      it.grp.setAttribute("transform", `translate(${(p[0] - o[0]).toFixed(2)} ${(p[1] - o[1]).toFixed(2)})`);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, 0)[0];
  let over = null;
  function aim() {
    sp.t = over === null ? REST : clamp(over / 100, -1, 1) * max;
    const right = over !== null && over > 0;
    for (const m of L.marks) m.classList.toggle("hi", !right);
    for (const m of R.marks) m.classList.toggle("hi", right);
    read.textContent = over === null ? "rest" : Math.round(Math.abs(sp.t)) + "°";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = p[0] - mid; aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "homescale",
  means: "A house weighed against coins: the beam tips toward the side the pointer is on, farther near its end.",
  rules: [1, 3, 5, 8],
  range: [8, 15, 20],
  tour: [[90, 160], [250, 150], [306, 145], null],
  mount,
});
