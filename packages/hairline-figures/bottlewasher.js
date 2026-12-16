/**
 * Bottle washer: a small housing with a vertical brush on a spindle, and a
 * bottle held upside down over it. The nearer the pointer comes to the
 * washer, the further the bottle drops over the brush, and the brush turns
 * with it. At rest the bottle hangs just over the brush's tip, bright. The
 * slider is how quickly the bottle and the brush follow.
 *
 * The pattern: a continuous reach (terrain's spring) read from the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HI = 74, LO = 38, BR = 5, REST = 0.1;
const disc = (r, n = 28) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [0, 0, HI + 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(-26, -26, 26, 26, 8, 2);
  put(solid(g), prism(P, front, hr, hi, 0, 22));
  put(solid(g), prism(P, front, disc(9, 32), disc(7.5, 32), 22, 25));
  mk("path", { d: poly(hull(ringAt(P, disc(3), 25).concat(ringAt(P, disc(3), 36)))), class: "sil" }, g);
  mk("path", { d: poly(hull(ringAt(P, disc(BR, 32), 34).concat(ringAt(P, disc(BR, 32), 70)))), class: "sil" }, g);
  const bristles = mk("path", { class: "nf lo" }, g);
  const bottle = mk("path", { class: "sil" }, g), base = mk("path", { class: "nf lo" }, g), shoulder = mk("path", { class: "nf lo" }, g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const dep = spring(REST, opts), spin = spring(REST * 6, opts);
  let lastD = NaN, lastS = NaN, over = null;

  function draw() {
    if (dep.x !== lastD) {
      lastD = dep.x;
      const Z = lerp(HI, LO, dep.x), pts = [];
      for (const [r, z] of [[6, 0], [6, 7], [9, 11], [12, 17], [12, 44]]) pts.push(...ringAt(P, disc(r, 32), Z + z));
      bottle.setAttribute("d", poly(hull(pts)));
      base.setAttribute("d", poly(ringAt(P, disc(10, 32), Z + 44)));
      shoulder.setAttribute("d", poly(ringAt(P, disc(6, 20), Z)));
    }
    if (spin.x !== lastS) {
      lastS = spin.x;
      const d = [];
      for (let k = 0; k < 10; k++) {
        const a = spin.x + (k * Math.PI) / 5;
        if (Math.cos(a - Math.PI / 4) < 0.2) continue;
        const x = BR * Math.cos(a), y = BR * Math.sin(a);
        d.push(seg(P(x, y, 37), P(x, y, 67)));
      }
      bristles.setAttribute("d", d.join(" "));
    }
  }

  const B = register(stage, (dt) => { const a = stepS(dep, dt), b = stepS(spin, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const t = over ?? REST;
    dep.t = t; spin.t = t * 6;
    bottle.classList.toggle("hi", true);
    read.textContent = over === null ? "rest" : `${Math.round(t * 48) * 10} rpm`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 110 ? null : clamp(1 - (r - 12) / 80, 0.05, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { dep.k = spin.k = 100 * v; dep.c = spin.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bottlewasher",
  means: "A bottle washer with a brush on a spindle: the nearer the pointer, the further the bottle drops over the brush as it spins.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 290], [200, 276], [130, 285], null],
  mount,
});
