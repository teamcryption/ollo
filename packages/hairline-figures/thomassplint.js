/**
 * Thomas splint: an upright padded ring, two side bars running from it to a
 * cross bar resting on a small stand, a foot piece between the bars and the
 * traction cord from it to the cross bar, with a windlass stick through the
 * cord. The pointer, along the splint, is how far the windlass is wound: the
 * stick turns, the cord twists tighter and draws the foot piece toward the
 * cross bar, the stick bright. The read-out is the traction. At rest it is
 * wound a little and the stick is bright. The slider is the most pull.
 *
 * The pattern: a continuous value on a spring; the hit is on the bars' plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = -60, RR = 18, ZC = 20.5, BY = 14.5, BZ = 10, XE = 56, WX = 38, SL = 11.5, F0 = 10, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pull = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[RX - 2, -22, 0], [RX - 2, 22, 0], [64, -16, 0], [64, 16, 0], [RX, 0, ZC + RR + 3], [WX, 0, BZ + SL + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the ring: a hoop standing across the bars, as an outline with its hole
  const circle = (x, r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const outer = hull(circle(RX - 2, RR + 2.6).concat(circle(RX + 2, RR + 2.6)));
  let hole = circle(RX + 2, RR - 2.6);
  const area = (q) => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  if (Math.sign(area(hole)) === Math.sign(area(outer))) hole = hole.reverse();
  mk("path", { d: poly(outer) + " " + poly(hole), class: "sil" }, g);
  const [sr, si] = rings(XE - 7, -9, XE + 7, 9, 3, 1.2);
  put(solid(g), prism(P, front, sr, si, 0, BZ - 1));
  const bar = (y) => { const [r, i] = rings(RX + 1, y - 1.5, XE, y + 1.5, 1.5, 0.6); put(solid(g), prism(P, front, r, i, BZ - 1, BZ + 1)); };
  bar(-BY);
  const foot = solid(g), cord = mk("path", { class: "nf" }, g), stick = solid(g);
  bar(BY);
  const [cr, ci] = rings(XE - 2, -BY - 1.5, XE + 2, BY + 1.5, 1.5, 0.6);
  put(solid(g), prism(P, front, cr, ci, BZ - 1, BZ + 1));

  const s = spring(REST);
  let last = NaN, over = false;
  function strand(x0, x1, w0, w1, ph, sign) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, w = lerp(w0, w1, t), a = ph * (w0 > w1 ? t : 1 - t) + (sign > 0 ? 0 : Math.PI);
      pts.push(P(lerp(x0, x1, t), w * Math.cos(a), BZ + w * Math.sin(a) * 0.7));
    }
    return open(pts);
  }
  function draw() {
    const v = s.x;
    if (Math.abs(v - last) < 1e-4) return;
    last = v;
    const fx = F0 + v * pull * 1.8, th = v * Math.PI * 3, fr = fx + 3;
    const [fo, fi] = rings(fx - 3, -9, fx + 3, 9, 2.5, 1);
    put(foot, prism(P, front, fo, fi, BZ - 6, BZ + 5));
    cord.setAttribute("d", [strand(fr, WX, 5, 0, th, 1), strand(fr, WX, 5, 0, th, -1), strand(WX, XE - 2, 0, 4, th, 1), strand(WX, XE - 2, 0, 4, th, -1)].join(" "));
    const end = (k) => [WX, k * SL * Math.cos(th + 0.5), BZ + k * SL * Math.sin(th + 0.5)];
    const cap = ([x, y, z]) => Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return P(x + 1.6 * Math.cos(t), y + 1.6 * Math.sin(t), z); });
    stick.sil.setAttribute("d", poly(hull(cap(end(1)).concat(cap(end(-1))))));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);
  stick.sil.classList.add("hi");

  function show(target) {
    s.t = target;
    read.textContent = over ? Math.round(target * pull * 1.25) + " kg" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ);
      over = x > RX - 14 && x < XE + 14 && Math.abs(y) < 30;
      show(over ? clamp((x - RX) / (XE - RX), 0, 1) : REST);
    },
    leave: () => { over = false; show(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  show(REST);
  return { set: (v) => { pull = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "thomassplint",
  means: "A Thomas splint: along it the windlass twists the traction cord tighter and draws the foot piece toward the end bar.",
  rules: [1, 3, 5, 8],
  range: [4, 8, 12],
  tour: [[158, 155], [203, 178], [270, 212], null],
  mount,
});
