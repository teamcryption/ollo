/**
 * Savart wheel: a brass toothed disc standing on an axle over a board, a
 * crank on the axle's near end, and a card held on a post against the teeth.
 * The nearer the pointer, the faster the crank is wound: the wheel spins
 * forward on a spring and each passing tooth flicks the card. Leaving lets it
 * run on to a whole turn, the crank back where it started, bright. The slider
 * is the fastest the crank can go.
 *
 * The pattern: a continuous wind (spring on turns) from how near the pointer
 * is to the axle's rest point on screen, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, rings, circ, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 48, R = 38, RR = 34, NT = 36, CR = 14, CX = 16, REST = 0.1;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-16, -48, 0], [16, 48, 0], [16, -48, 0], [-16, 48, 0], [0, 0, ZC + R + 2], [0, -R, ZC], [CX + 8, 0, ZC + CR + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const tube = (a, b, r) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((v) => v / n);
    let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [1, 0, 0]; const un = Math.hypot(...u); u = u.map((v) => v / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; for (const p of [a, b]) pts.push(P(p[0] + c * u[0] + s * v[0], p[1] + c * u[1] + s * v[1], p[2] + c * u[2] + s * v[2])); }
    return poly(hull(pts));
  };
  const teeth = (x, ph) => {
    const pts = [], w = (Math.PI * 2) / NT;
    for (let i = 0; i < NT; i++) {
      const a = ph + i * w;
      for (const [o, r] of [[0, RR], [0.22, R], [0.5, R], [0.72, RR]]) pts.push(P(x, r * Math.cos(a + o * w), ZC + r * Math.sin(a + o * w)));
    }
    return poly(pts);
  };
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-16, -48, 16, 48, 3, 1.2), 0, 5));
  put(solid(g), prism(P, front, ...rings(-10, -3, -4, 3, 1, 0.6), 5, ZC + 3));
  mk("path", { class: "sil", d: tube([-12, 0, ZC], [-1.2, 0, ZC], 2.2) }, g);
  const back = mk("path", {}, g), face = mk("path", { class: "sil" }, g);
  mk("path", { class: "nf lo", d: poly(circ(29, 48).map((q) => P(1.2, q.u, ZC + q.v))) }, g);
  mk("path", { class: "sil", d: tube([1.2, 0, ZC], [CX, 0, ZC], 2.2) }, g);
  const arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil hi" }, g);
  put(solid(g), prism(P, front, disc(0, 52, 2), null, 5, ZC - 1.5));
  put(solid(g), prism(P, front, ...rings(-4, 49, 4, 55, 1, 0.5), ZC - 2, ZC));
  const card = mk("path", { class: "sil" }, g);
  const sp = spring(REST);
  let last = NaN, base = 0;

  function draw() {
    const T = Math.round(sp.x * 2000) / 2000;
    if (T === last) return;
    last = T;
    const ph = -T * Math.PI * 2;
    back.setAttribute("d", teeth(-1.2, ph));
    face.setAttribute("d", teeth(1.2, ph));
    const a = ph + 0.9, ex = [CX, CR * Math.cos(a), ZC + CR * Math.sin(a)];
    arm.setAttribute("d", tube([CX, 0, ZC], ex, 1.7));
    knob.setAttribute("d", tube(ex, [CX + 8, ex[1], ex[2]], 2.3));
    const s = ((T * NT) % 1 + 1) % 1, f = 2.2 * (s < 0.5 ? s * 2 : (1 - s) * 2);
    card.setAttribute("d", poly([P(-6, 37, ZC + f), P(6, 37, ZC + f), P(6, 56, ZC), P(-6, 56, ZC)]));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const Q = P(0, 0, ZC);
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 170;
    const speed = on ? (1 - clamp((d - 15) / 140, 0, 1)) * most : 0;
    if (on) sp.t = Math.max(sp.t, base + REST + speed * 5.55);
    else { sp.t = Math.ceil(sp.t - REST - 1e-6) + REST; base = sp.t - REST; }
    read.textContent = on ? Math.round(speed * 600) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "savartwheel",
  means: "A Savart wheel: the nearer the pointer, the faster the crank spins the toothed wheel against the card.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[260, 240], [220, 170], [200, 133], null],
  mount,
});
