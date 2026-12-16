/**
 * Down marker: the sideline pole with a weighted foot and, on top, the square
 * number box, each face counting a down in dots, one to four. The pointer is
 * the chain crew's hand: the box turns round on its pole as the pointer moves
 * across, bringing the next down round, and lights. At rest the box sits a
 * little turned with first down toward the viewer, its dots bright. The
 * slider is how quickly the box follows (the spring).
 *
 * The pattern: a continuous turn on one angle, read from the pointer's screen
 * x against the pole, which never moves; clamped to a quarter short of a lap.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 30, HB = 18, HW = 10, REST = 16;
const disc = (r) => circ(r, 24);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  const ext = [[-17, -17, 0], [17, 17, 0], [17, -17, 0], [-17, 17, 0]];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ext.push([14.2 * Math.cos(a), 14.2 * Math.sin(a), ZB], [14.2 * Math.cos(a), 14.2 * Math.sin(a), ZB + HB + 2]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-17, -17, 17, 17, 7, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  put(solid(g), prism(P, front, disc(4), disc(3), 3, 5));
  put(solid(g), prism(P, front, disc(1.8), null, 5, ZB - 2));
  put(solid(g), prism(P, front, disc(3.2), disc(2.4), ZB - 2, ZB));
  const box = solid(g), lid = solid(g);
  const dim = mk("path", { class: "dot off" }, g), lit = mk("path", { class: "dot" }, g);
  const [br, bi] = rings(-HW, -HW, HW, HW, 2.2, 1);
  const [lr, li] = rings(-HW + 2.5, -HW + 2.5, HW - 2.5, HW - 2.5, 1.5, 0.8);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const faceOf = (a) => (((Math.round(a / 90)) % 4) + 4) % 4;
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const t = rad(sp.x + 45);
    put(box, prism(P, front, turn(br, t), turn(bi, t), ZB, ZB + HB));
    put(lid, prism(P, front, turn(lr, t), turn(li, t), ZB + HB, ZB + HB + 1.6));
    const on = faceOf(sp.x);
    let dl = "", dd = "";
    for (let k = 0; k < 4; k++) {
      const na = rad(45 + sp.x - 90 * k), n = [Math.cos(na), Math.sin(na)], tg = [-n[1], n[0]];
      if (!front({ nu: n[0], nv: n[1] })) continue;
      let d = "";
      for (let j = 0; j <= k; j++) {
        const o = (j - k / 2) * 4.2, cx = n[0] * (HW + 0.2) + tg[0] * o, cy = n[1] * (HW + 0.2) + tg[1] * o;
        d += poly(Array.from({ length: 12 }, (_, i) => {
          const w = i * Math.PI / 6;
          return P(cx + tg[0] * 1.4 * Math.cos(w), cy + tg[1] * 1.4 * Math.cos(w), ZB + HB / 2 + 1.4 * Math.sin(w));
        }));
      }
      if (k === on) dl += d; else dd += d;
    }
    lit.setAttribute("d", dl);
    dim.setAttribute("d", dd);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const px = P(0, 0, ZB)[0];
  function retarget() {
    sp.t = over ?? REST;
    box.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : "down " + (faceOf(over) + 1);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      if (Math.hypot(p[0] - 200, p[1] - 166) > 150) { over = null; retarget(); return; }
      const s = clamp((p[0] - px) / 100, -1, 1);
      over = ((s + 1) / 2) * 270;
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
  name: "downbox",
  means: "A down marker on its pole: the dotted number box turns round as the pointer moves across, bringing the next down to face it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[95, 160], [200, 131], [305, 160], null],
  mount,
});
