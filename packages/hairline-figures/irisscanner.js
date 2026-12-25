/**
 * Retina scanner: a scanner hood on a post over a floor slab, its eyepiece a
 * short round barrel with a lens and a ring of index marks, and a gate arm on
 * its own post across the lane in front. The pointer is the visitor stepping
 * up: the nearer it comes to the eyepiece, the further the ring turns and the
 * higher the arm lifts. At rest the arm sits closed with a slight lift and
 * the lens is bright. The slider is how far the arm may open.
 *
 * The pattern: a continuous value with a clamped reach (terrain's spring);
 * the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const EYE = [4, -10, 49], HX = 32, HY = -34, HZ = 24, LEN = 50, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-44, -44, -4], [44, 50, -4], [44, -44, -4], [-44, 50, -4], [-22, -22, 60], [HX, HY + 8, HZ + LEN]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-44, -44, 44, 50, 9, 1.8);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  mk("path", { class: "dash nf", d: poly([P(10, -44, 0), P(40, -44, 0), P(40, 50, 0), P(10, 50, 0)].map((p) => p)) }, g);
  // the stand: foot, post, hood
  put(solid(g), prism(P, front, circ(10, 32).map((q) => ({ ...q, u: q.u - 10, v: q.v - 10 })), circ(8.8, 32).map((q) => ({ ...q, u: q.u - 10, v: q.v - 10 })), 0, 2));
  put(solid(g), prism(P, front, circ(3, 16).map((q) => ({ ...q, u: q.u - 10, v: q.v - 10 })), null, 2, 40));
  const [hr, hi] = rings(-22, -22, 4, 2, 4, 1.4);
  put(solid(g), prism(P, front, hr, hi, 40, 58));
  // the eyepiece barrel on the hood's front face, along +x
  const ring = (x, r, n = 28) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(x, EYE[1] + r * Math.cos(t), EYE[2] + r * Math.sin(t));
  });
  mk("path", { class: "sil", d: poly(hull(ring(EYE[0], 8).concat(ring(EYE[0] + 4, 8)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(EYE[0] + 4, 6.6)) }, g);
  const lens = mk("path", { class: "nf sil", d: poly(ring(EYE[0] + 4.2, 3.6, 20)) }, g);
  const marks = [0, 1, 2, 3].map((i) => mk("circle", { class: i ? "dot off" : "dot m", r: 0.9 }, g));
  // the gate: post and arm, nearer than the stand
  const [pr, pi] = rings(HX - 4, HY - 6, HX + 4, HY + 2, 2, 0.9);
  put(solid(g), prism(P, front, pr, pi, 0, HZ + 4));
  const arm = mk("path", { class: "sil" }, g), armLine = mk("path", { class: "nf lo" }, g);
  place(flatDot(g, C, 1.2, "dot off"), P(HX, HY + LEN - 2, 0));
  const sp = spring(REST, { k: 100, c: 18 });
  let drawn = NaN, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-3) return;
    drawn = a;
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const pt = (dx, l, h) => P(HX + dx, HY + l * c - h * s, HZ + l * s + h * c);
    const pts = [];
    for (const dx of [-1.6, 1.6]) for (const l of [-3, LEN]) for (const h of [-1.6, 1.6]) pts.push(pt(dx, l, h));
    arm.setAttribute("d", poly(hull(pts)));
    armLine.setAttribute("d", "M" + pt(1.6, 2, 1.6).join(",") + "L" + pt(1.6, LEN - 3, 1.6).join(","));
    const th = r * 3;
    marks.forEach((m, i) => {
      const t = th + (i * Math.PI) / 2;
      place(m, P(EYE[0] + 4, EYE[1] + 6.6 * Math.cos(t), EYE[2] + 6.6 * Math.sin(t)));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(d) {
    over = d != null;
    sp.t = over ? REST + (78 * value - REST) * clamp(1 - d / 80, 0.1, 1) : REST;
    arm.classList.toggle("hi", over);
    lens.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -50 || y < -50 || x > 50 || y > 56) return retarget(null);
      retarget(Math.hypot(x - EYE[0] - 10, y - EYE[1]));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "irisscanner",
  means: "A retina scanner hood on a post with a gate arm: stepping the pointer up to the eyepiece turns its ring and lifts the arm.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.15],
  tour: [[250, 207], [200, 250], [150, 200], null],
  mount,
});
