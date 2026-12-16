/**
 * Rotary clothesline: a mast in a ground socket, a hub at its top with four
 * arms tilted up, a strut under each arm and three rings of line strung
 * between the arms, sagging between them. The nearer the pointer comes to
 * the mast, the faster the line spins: the arms swing round on a spring to
 * an angle that grows with it, and the read-out gives the speed. At rest the
 * hub is bright. The slider is how hard the pointer spins it.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the ground, which never moves. Back half, mast, front half: paint order
 * follows the arms' depth each frame.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 44, HZ = 64, TZ = 70, SZ = 46, SR = 20, RAD = [16, 28, 40], REST = 20, SPAN = 120;
const zAt = (r) => HZ + 2 + (TZ - HZ - 2) * (r / R);
const disc = (r, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { u: r * Math.cos(a), v: r * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R, -R, TZ], [R, R, TZ], [R, -R, TZ], [-R, R, TZ]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-9, -9, 9, 9, 9, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 2.5));
  const half = () => ({ lines: mk("path", { class: "nf lo" }, g), struts: mk("path", { class: "nf lo" }, g), arms: mk("path", { class: "nf" }, g) });
  const back = half();
  put(solid(g), prism(P, front, disc(1.6, 16), disc(1.1, 16), 2.5, HZ));
  const hub = solid(g), collar = solid(g);
  put(collar, prism(P, front, disc(3, 20), disc(2.2, 20), SZ - 2, SZ + 2));
  put(hub, prism(P, front, disc(4, 20), disc(3, 20), HZ - 1, HZ + 4));
  const fore = half();

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const d = { b: { lines: "", struts: "", arms: "" }, f: { lines: "", struts: "", arms: "" } };
    const side = (x, y) => (x + y >= 0 ? d.f : d.b);
    const at = (phi, r) => [r * Math.cos(phi), r * Math.sin(phi), zAt(r)];
    for (let i = 0; i < 4; i++) {
      const phi = rad(deg + i * 90), tip = at(phi, R), s = at(phi, SR), q = side(tip[0], tip[1]);
      q.arms += seg(P(Math.cos(phi) * 3, Math.sin(phi) * 3, HZ + 2), P(...tip));
      q.struts += seg(P(Math.cos(phi) * 3, Math.sin(phi) * 3, SZ), P(...s));
      const phi2 = rad(deg + (i + 1) * 90);
      for (const r of RAD) {
        const a = at(phi, r), b = at(phi2, r), m = at((phi + phi2) / 2, r * 0.82);
        m[2] = zAt(r) - 2.5;
        side(m[0], m[1]).lines += open([P(...a), P(...m), P(...b)]);
      }
    }
    for (const k of ["lines", "struts", "arms"]) { back[k].setAttribute("d", d.b[k]); fore[k].setAttribute("d", d.f[k]); }
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, which never moves; nearer the mast spins faster
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, HZ / 2);
    const dd = Math.hypot(x, y);
    return dd > R * 1.6 ? -1 : clamp(1 - dd / (R * 1.6), 0.15, 1);
  }

  let act = -2;
  function setActive(t) {
    if (t === act) return;
    act = t;
    sp.t = t < 0 ? REST : REST + SPAN * t * reach;
    hub.sil.classList.toggle("hi", t < 0);
    back.arms.classList.toggle("hi", t >= 0);
    fore.arms.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(40 * t * reach) + " rpm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const t = act; act = -2; setActive(t); }, destroy: bag.dispose };
}

hairline({
  name: "rotaryclothesline",
  means: "A rotary clothesline: the nearer the pointer comes to the mast, the faster the arms and their lines spin round it.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[200, 194], [130, 200], [280, 170], null],
  mount,
});
