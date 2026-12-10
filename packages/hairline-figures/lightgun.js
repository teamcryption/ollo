/**
 * Light gun: a tower signal lamp on a post, a long can with a hooded lens, a
 * rear grip and a sight on top. The pointer is the aircraft to signal: the
 * lamp turns and dips to aim at it on a spring, a dashed beam runs to the
 * spot, and the lens is the one bright ring. At rest it aims left and low.
 * The read-out is the bearing in degrees. The slider is how quickly it aims.
 *
 * The pattern: a continuous aim (two springs on the ground target, as
 * spotlights does); the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 34, LEN = 34, REST = [-18, 52];

function frame(d) {
  let u = [d[1], -d[0], 0]; const un = Math.hypot(...u);
  u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
  return [u, [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]];
}
function ring(P, c, d, uv, o, r, n = 24) {
  const [u, v] = uv;
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [-24, 0, H + 14], [24, 0, H + 14], [0, 0, H + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const beam = mk("path", { class: "nf dash" }, g);
  put(solid(g), prism(P, front, circ(13, 40), circ(11.6, 40), 0, 3));
  put(solid(g), prism(P, front, circ(2.6, 20), null, 3, H - 6));
  const yoke = mk("path", { class: "nf sil" }, g);
  const lg = mk("g", {}, g);
  const grip = mk("path", { class: "sil" }, lg), body = mk("path", { class: "sil" }, lg);
  const hood = mk("path", { class: "sil" }, lg), lens = mk("path", { class: "nf hi" }, lg);
  const sight = mk("path", { class: "nf lo" }, lg);
  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const tx = spring(REST[0], sp), ty = spring(REST[1], sp);
  let key = "", over = null;
  const c = [0, 0, H];

  function draw() {
    const k = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (k === key) return;
    key = k;
    const raw = [tx.x, ty.x, -H * 0.55], n = Math.hypot(...raw), d = raw.map((x) => x / n), uv = frame(d);
    const back = ring(P, c, d, uv, -LEN / 2, 7), fr = ring(P, c, d, uv, LEN / 2 - 4, 8);
    body.setAttribute("d", poly(hull(back.concat(fr))));
    const h0 = ring(P, c, d, uv, LEN / 2 - 4, 9.5), h1 = ring(P, c, d, uv, LEN / 2 + 3, 10);
    hood.setAttribute("d", poly(hull(h0.concat(h1))));
    lens.setAttribute("d", poly(ring(P, c, d, uv, LEN / 2 + 3, 8.2)));
    const gb = ring(P, c, d, uv, -LEN / 2 - 7, 2.6, 12), gf = ring(P, c, d, uv, -LEN / 2, 2.6, 12);
    grip.setAttribute("d", poly(hull(gb.concat(gf))));
    const top = (o) => P(...[0, 1, 2].map((j) => c[j] + d[j] * o + 8.6 * uv[1][j]));
    sight.setAttribute("d", seg(top(-8), top(8)));
    // the far end is behind the hood when the lamp faces the viewer
    if (d[0] + d[1] > 0) lg.append(grip, body, sight, hood, lens); else lg.append(lens, hood, body, sight, grip);
    yoke.setAttribute("d", seg(P(0, 0, H - 6), P(0, 0, H)));
    const tip = P(...[0, 1, 2].map((j) => c[j] + d[j] * (LEN / 2 + 3)));
    beam.setAttribute("d", seg(tip, P(tx.x, ty.x, 0)));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    read.textContent = over ? Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), k = Math.min(1, 56 / (r || 1));
      over = r > 90 || r < 16 ? null : [x * k, y * k];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lightgun",
  means: "A signal light gun on a post: the lamp turns and dips to aim at the pointer, a dashed beam marking where it shines.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[310, 210], [90, 210], [200, 270], null],
  mount,
});
