/**
 * Rail tongs: a pair of hooked legs hinged under a T handle, standing over a
 * length of rail laid on two sleepers. The pointer is the hand: the nearer it
 * comes to the tongs, the more the jaws close on the rail head, and once they
 * bite the rail lifts off its sleepers. At rest the jaws hang half open over
 * the head, the near leg bright. The slider is how quickly they follow.
 *
 * The pattern: one continuous value on a spring, split into two phases (close,
 * then lift); the hit is on a fixed plane through the figure.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 34, ZP = 40, LIFT = 16, REST = 0.25, HEAD = 12;

function cap(P, a, b, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
    for (const q of [a, b]) pts.push(P(q[0] + c, q[1] + s, q[2]), P(q[0] + c, q[1], q[2] + s), P(q[0], q[1] + c, q[2] + s));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-RX - 4, -22, -5], [RX + 4, 22, -5], [RX + 4, -22, -5], [-RX - 4, 22, -5], [-10, 0, ZP + LIFT + 14], [10, 0, ZP + LIFT + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-RX - 4, -22, RX + 4, 22, 5, 2);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  for (const x of [-26, 18]) {
    const [a, i] = rings(x, -16, x + 8, 16, 2, 1);
    put(solid(g), prism(P, front, a, i, 0, 4));
  }
  const legF = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const rail = [solid(g), solid(g), solid(g)];
  const legN = [mk("path", { class: "sil hi" }, g), mk("path", { class: "sil hi" }, g), mk("path", { class: "sil hi" }, g)];
  const stem = mk("path", { class: "sil" }, g), bar = mk("path", { class: "sil" }, g), hinge = mk("path", { class: "sil" }, g);

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  const phase = (v) => ({ open: 1 - clamp(v * 2, 0, 1), lift: clamp(v * 2 - 1, 0, 1) * LIFT });
  function leg(paths, sg, open, lift) {
    const knee = [0, sg * (12 + open * 5), ZP - 14 + lift], tip = [0, sg * (5.3 + open * 7), 9 + lift], jaw = [0, sg * (2.9 + open * 7), 7.2 + lift];
    paths[0].setAttribute("d", cap(P, [0, 0, ZP + lift], knee, 2));
    paths[1].setAttribute("d", cap(P, knee, tip, 2));
    paths[2].setAttribute("d", cap(P, tip, jaw, 1.5));
  }
  function draw() {
    const v = Math.round(s.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const { open, lift } = phase(v);
    leg(legF, -1, open, lift);
    [[7, 4, 6, 1.5, 0.6], [1.6, 6, 8, 0.8, 0.4], [3.5, 8, HEAD, 1.4, 0.8]].forEach(([w, z0, z1, r, b], k) => {
      const [a, i] = rings(-RX, -w, RX, w, r, b);
      put(rail[k], prism(P, front, a, i, z0 + lift, z1 + lift));
    });
    leg(legN, 1, open, lift);
    stem.setAttribute("d", cap(P, [0, 0, ZP + lift], [0, 0, ZP + 12 + lift], 1.3));
    bar.setAttribute("d", cap(P, [-10, 0, ZP + 12 + lift], [10, 0, ZP + 12 + lift], 1.8));
    hinge.setAttribute("d", cap(P, [-2.5, 0, ZP + lift], [2.5, 0, ZP + lift], 2.6));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    s.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${Math.round(phase(over).lift * 1.5)} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 20), r = Math.hypot(x, y);
      over = r < 80 ? clamp(1.15 - r / 50, 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "railtongs",
  means: "Hooked tongs over a rail: as the pointer nears, the jaws close on the rail head and lift the rail off its sleepers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[228, 196], [200, 171], [172, 161], null],
  mount,
});
