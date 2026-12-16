/**
 * Shoeing stocks: a farrier's frame of four posts and two long top rails,
 * with a belly sling slung between the rails in strands. The pointer is where
 * along the frame the sling is wound: the strands there rise toward the
 * rails, falling off with distance, and the strand nearest it is bright. At
 * rest the sling sags unevenly, the middle strand bright. The slider is the
 * reach of the wind.
 *
 * The pattern: a falloff along one axis (terrain's spring per strand); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XL = 44, YW = 17, H = 46, N = 7, LIFT = 21;
const XS = Array.from({ length: N }, (_, i) => -30 + i * 10);
const SAG = [18, 22, 24, 25, 24, 21, 19], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-XL - 3, -YW - 3, 0], [XL + 3, YW + 3, 0], [XL + 3, -YW - 3, 0], [-XL - 3, YW + 3, 0], [-XL, -YW, H + 4], [XL, YW, H + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y) => { const [r, i] = rings(x - 3, y - 3, x + 3, y + 3, 1.4, 0.6); put(solid(g), prism(P, front, r, i, 0, H)); };
  const rail = (y) => { const [r, i] = rings(-XL - 4, y - 2.5, XL + 4, y + 2.5, 1.4, 0.7); put(solid(g), prism(P, front, r, i, H, H + 4)); };
  // far rail and its posts, the sling, then the near rail and its posts
  post(-XL, -YW); post(XL, -YW); rail(-YW);
  const strands = XS.map((x, k) => ({ k, x, el: mk("path", { class: "nf sil" }, g), sp: spring(0), last: NaN }));
  post(-XL, YW); post(XL, YW); rail(YW);

  function draw(s) {
    const lift = s.sp.x;
    if (Math.abs(lift - s.last) < 1e-3) return;
    s.last = lift;
    const d = Math.max(3, SAG[s.k] - lift), pts = [];
    for (let i = 0; i <= 16; i++) { const y = -YW + (i / 16) * 2 * YW, t = y / YW; pts.push(P(s.x, y, H - d * (1 - t * t))); }
    s.el.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of strands) { if (stepS(s.sp, dt)) m = true; draw(s); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV;
    if (over !== null) near = strands.reduce((b, s) => (Math.abs(s.x - over) < Math.abs(strands[b].x - over) ? s.k : b), 0);
    for (const s of strands) {
      const f = over === null ? 0 : Math.max(0.12, Math.exp(-((s.x - over) ** 2) / (2 * (14 * reach) ** 2)));
      s.sp.t = LIFT * f;
      s.el.classList.toggle("hi", s.k === near);
    }
    read.textContent = over === null ? "rest" : Math.round(H - SAG[near] + LIFT * 1) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > YW + 30 || Math.abs(x) > XL + 20 ? null : clamp(x, XS[0], XS[N - 1]);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "shoeingstock",
  means: "Shoeing stocks: the pointer winds the belly sling up between the rails, strands near it rising most.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[138, 199], [216, 221], [265, 230], null],
  mount,
});
