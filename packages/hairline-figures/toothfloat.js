/**
 * Horse tooth float: a long rasp for a horse's molars, a turned grip with a
 * ferrule, a slim shaft and a flat head cut with file teeth. A dashed track on
 * the ground marks the length of its stroke. The pointer is where the hand
 * pushes: the float slides along its own axis on a spring until the head
 * stands over it, as far as the stroke allows. At rest it sits a little
 * forward, the head bright. The slider is the length of the stroke.
 *
 * The pattern: a continuous slide (one spring); the hit is on the shaft's own
 * plane, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, rrect, seg, unproj, clamp, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ad = (a, b) => a.map((x, i) => x + b[i]), sc = (a, s) => a.map((x) => x * s);
const ln = (a) => Math.hypot(...a), nz = (a) => sc(a, 1 / ln(a));
const cx3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dep = (p) => p[0] + p[1] + 0.8 * p[2];
function blk(P, o, U, V, W, r, b) {
  const lu = ln(U), lv = ln(V), u = nz(U), v = nz(V);
  const ring = (i) => rrect(i, i, lu - i, lv - i, Math.max(0.4, r - i)).map((q) => ad(ad(o, sc(u, q.u)), sc(v, q.v)));
  const A = ring(0), top = dep(W) > 0 ? W : [0, 0, 0];
  return { sil: poly(hull(A.concat(A.map((p) => ad(p, W))).map((p) => P(...p)))), crease: poly(ring(b).map((p) => P(...ad(p, top)))) };
}
function cyl(P, a, b, R, n = 24) {
  const d = ad(b, sc(a, -1)), w = nz(d), e1 = nz(cx3(w, Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), e2 = cx3(w, e1);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return ad(c, ad(sc(e1, r * Math.cos(t)), sc(e2, r * Math.sin(t)))); });
  const end = dep(d) > 0 ? b : a;
  return { sil: poly(hull(ring(a, R).concat(ring(b, R)).map((p) => P(...p)))), crease: poly(ring(end, R * 0.72).map((p) => P(...p))) };
}

const Z = 14, HX = 84, HL_ = 20, MAXS = 18, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-MAXS, -6, 0], [HX + HL_ + MAXS, 6, 0], [-MAXS, 0, Z + 4], [HX + HL_ + MAXS, 0, Z + 4], [HX + HL_ + MAXS, -6, 0], [-MAXS, 6, Z]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);

  const t0 = HX + HL_ / 2 - MAXS, t1 = HX + HL_ / 2 + MAXS;
  mk("path", { class: "nf dash", d: seg(P(t0, 0, 0), P(t1, 0, 0)) }, g);
  for (const x of [t0, t1]) place(flatDot(g, C, 1.4, "dot off"), P(x, 0, 0));
  const drop = mk("path", { class: "nf dash" }, g);
  const grip = solid(g), ferr = solid(g), shaft = solid(g), head = solid(g);
  const teeth = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const mid = HX + HL_ / 2 + s;
    drop.setAttribute("d", seg(P(mid, 0, Z - 1.2), P(mid, 0, 0)));
    put(grip, cyl(P, [s, 0, Z], [26 + s, 0, Z], 3.4));
    put(ferr, cyl(P, [26 + s, 0, Z], [30 + s, 0, Z], 2.3));
    put(shaft, cyl(P, [30 + s, 0, Z], [HX + 1 + s, 0, Z], 1.3));
    put(head, blk(P, [HX + s, -5.5, Z - 1.2], [HL_, 0, 0], [0, 11, 0], [0, 0, 2.4], 2.6, 0.8));
    const cuts = [];
    for (let i = 0; i < 7; i++) { const x = HX + 2.5 + i * 2.4 + s; cuts.push(seg(P(x, -4, Z + 1.2), P(x + 2.2, 4, Z + 1.2))); }
    teeth.setAttribute("d", cuts.join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], Z);
      over = Math.abs(y) < 40 && x > -40 && x < HX + HL_ + 50;
      if (over) sp.t = clamp(x - (HX + HL_ / 2), -MAXS * reach, MAXS * reach);
    }
    if (!over) sp.t = REST;
    head.sil.classList.add("hi");
    read.textContent = over ? (sp.t >= 0 ? "+" : "−") + Math.round(Math.abs(sp.t)) + " mm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "toothfloat",
  means: "A horse tooth float: the rasp slides along its axis on a stroke until its head stands under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[329, 215], [200, 160], [92, 96], null],
  mount,
});
