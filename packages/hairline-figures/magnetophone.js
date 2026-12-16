/**
 * Magneto phone: a wooden wall-telephone case with a door panel on its face,
 * two bell gongs on top with a clapper between them, and a magneto crank on
 * its side. The nearer the pointer, the faster the crank is wound: it turns
 * forward on a spring and the clapper swings from gong to gong. Leaving lets
 * it run on to a whole turn, the clapper back between the gongs and the crank
 * bright. The slider is the fastest the crank can go.
 *
 * The pattern: a continuous wind (spring on turns) from how near the pointer
 * is to the case's rest point on screen, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, run, circ, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 16, BY = 20, ZT = 56, BYL = 11.5, ZA = 30, CR = 14, CX = BX + 5, REST = 0.04;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [0, -BYL, ZT + 14], [0, BYL, ZT + 14], [CX + 8, CR, ZA], [CX + 8, -CR, ZA]], 200, 166);
  const P = proj(C), front = facing(C);
  const tube = (a, b, r) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((v) => v / n);
    let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [1, 0, 0]; const un = Math.hypot(...u); u = u.map((v) => v / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; for (const p of [a, b]) pts.push(P(p[0] + c * u[0] + s * v[0], p[1] + c * u[1] + s * v[1], p[2] + c * u[2] + s * v[2])); }
    return poly(hull(pts));
  };
  const ball = (x, y, z, r) => {
    const o = P(x, y, z), rs = Math.abs(P(x + r * Math.SQRT1_2, y - r * Math.SQRT1_2, z)[0] - o[0]);
    return poly(Array.from({ length: 20 }, (_, i) => [o[0] + rs * Math.cos((i / 20) * Math.PI * 2), o[1] + rs * Math.sin((i / 20) * Math.PI * 2)]));
  };
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-BX, -BY, BX, BY, 3, 1.4), 0, ZT));
  const door = fillet([P(-11, BY, 6), P(11, BY, 6), P(11, BY, 44), P(-11, BY, 44)], [2, 2, 2, 2]);
  mk("path", { class: "nf lo", d: poly(door) }, g);
  const gong = (y) => {
    put(solid(g), prism(P, front, disc(0, y, 1.2, 12), null, ZT, ZT + 5));
    const s = solid(g), rs = [[7, ZT + 5], [6.7, ZT + 8], [5.6, ZT + 11], [3.4, ZT + 13.2], [1.4, ZT + 14]];
    put(s, { sil: poly(hull([].concat(...rs.map(([r, z]) => ringAt(P, disc(0, y, r), z))))), crease: open(ringAt(P, run(disc(0, y, 6.3), front), ZT + 6)) });
  };
  gong(-BYL);
  put(solid(g), prism(P, front, disc(0, 0, 1.6, 12), null, ZT, ZT + 2));
  const rod = mk("path", { class: "sil" }, g), bob = mk("path", { class: "sil" }, g);
  gong(BYL);
  mk("path", { class: "sil", d: tube([BX, 0, ZA], [CX, 0, ZA], 2.2) }, g);
  const arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil hi" }, g);
  const sp = spring(REST);
  let last = NaN, base = 0;

  function draw() {
    const T = Math.round(sp.x * 2000) / 2000;
    if (T === last) return;
    last = T;
    const phi = 0.36 * clamp(1.5 * Math.sin(T * Math.PI * 6), -1, 1), tip = [0, 8 * Math.sin(phi), ZT + 1 + 8 * Math.cos(phi)];
    rod.setAttribute("d", tube([0, 0, ZT + 1], tip, 0.8));
    bob.setAttribute("d", ball(...tip, 2));
    const a = -T * Math.PI * 2 + 1.1, ex = [CX, CR * Math.cos(a), ZA + CR * Math.sin(a)];
    arm.setAttribute("d", tube([CX, 0, ZA], ex, 1.7));
    knob.setAttribute("d", tube(ex, [CX + 7, ex[1], ex[2]], 2.3));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const Q = P(0, 0, ZA);
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 170;
    const speed = on ? (1 - clamp((d - 15) / 140, 0, 1)) * most : 0;
    if (on) sp.t = Math.max(sp.t, base + REST + speed * 4.6);
    else { sp.t = Math.ceil(sp.t - REST - 1e-6) + REST; base = sp.t - REST; }
    read.textContent = on ? Math.round(speed * 300) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "magnetophone",
  means: "A magneto phone: the nearer the pointer, the faster the side crank turns and the clapper rings the two gongs.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[250, 240], [215, 195], [192, 166], null],
  mount,
});
