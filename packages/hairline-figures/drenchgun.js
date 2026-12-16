/**
 * Drench gun: a dosing barrel with its nozzle forward, a pistol grip and a
 * trigger under it, and the plunger rod out the back with a round knob. The
 * pointer is the hand closing: the nearer it comes to the grip, the further
 * the trigger squeezes in and the plunger draws back, on one spring, drawing
 * up the dose. At rest the plunger is barely drawn, its knob bright. The
 * slider is the spring.
 *
 * The pattern: a continuous value (terrain's spring, on one squeeze); the hit
 * is on a fixed plane through the grip.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, poly, proj, rad, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const Z = 40, RX = -14, C0 = 0.12, GX = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[RX - 34, 0, Z + 9], [RX - 34, 0, Z - 9], [72, 0, Z], [-8, 0, Z - 42], [20, 0, Z - 34], [30, 6, Z + 9]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const disk = (x, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), Z + r * Math.sin(t)); });
  const cyl = (x0, r0, x1, r1) => poly(hull(disk(x0, r0).concat(disk(x1, r1))));
  const slab = (pts, w) => poly(hull(pts.flatMap(([x, z]) => [P(x, -w, z), P(x, w, z)])));

  // back to front: the knob, the rod, the end cap, the grip, the trigger, the barrel, the nozzle
  const knob = mk("path", { class: "sil hi" }, g), knobFace = mk("path", { class: "nf lo" }, g);
  const rod = mk("path", { class: "sil" }, g);
  mk("path", { class: "sil", d: cyl(-5, 9.6, 0, 9.6) }, g);
  const grip = fillet([[1, Z - 5], [17, Z - 5], [9, Z - 42], [-7, Z - 42]], [1, 1, 6, 6], 4);
  mk("path", { class: "sil", d: slab(grip, 5) }, g);
  mk("path", { class: "nf lo", d: poly(fillet([[3, Z - 12], [13, Z - 12], [7, Z - 38], [-3, Z - 38]], [1, 1, 4, 4], 4).map(([x, z]) => P(x, 5, z))) }, g);
  const trig = mk("path", { class: "sil" }, g);
  mk("path", { class: "sil", d: cyl(0, 8, 52, 8) }, g);
  const ticks = [];
  for (let x = 12; x <= 46; x += 6) ticks.push(seg(P(x, 0, Z + 8), P(x, 3.2, Z + 7.3)));
  mk("path", { class: "nf lo", d: ticks.join("") + poly(disk(52, 7)) }, g);
  const piston = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: cyl(52, 3.2, 72, 1.8) }, g);
  mk("path", { class: "nf lo", d: poly(disk(72, 1.1)) }, g);

  const c = spring(C0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  function draw() {
    if (c.x === last) return;
    last = c.x;
    const pull = lerp(2, 26, c.x), kx = RX - pull;
    knob.setAttribute("d", cyl(kx - 4, 7, kx, 7));
    knobFace.setAttribute("d", poly(disk(kx, 5.6)));
    rod.setAttribute("d", cyl(kx, 1.9, -5, 1.9));
    // the plunger's seal, seen through the clear barrel: a ring on the barrel's near half
    const px = 46 - pull * 1.3;
    piston.setAttribute("d", seg(P(px, 0, Z + 8), P(px, 5.7, Z + 5.7)) + seg(P(px, 5.7, Z + 5.7), P(px, 8, Z)) + seg(P(px, 8, Z), P(px, 5.7, Z - 5.7)));
    // the trigger: a bar hanging from its pivot, swung toward the grip as it squeezes
    const a = rad(lerp(20, -4, c.x)), s = Math.sin(a), k = Math.cos(a), ox = 22, oz = Z - 6;
    const bar = [[-2, 0], [2, 0], [2, 26], [-2, 26]].map(([u, v]) => [ox + u * k + v * s, oz - (v * k - u * s)]);
    trig.setAttribute("d", slab(fillet(bar, [1, 1, 2, 2], 4), 2));
    read.textContent = on ? Math.round(c.x * 30) + " ml" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(c, dt); draw(); return m; });
  bag.add(B.unregister);

  function squeeze(t) {
    on = t !== null;
    c.t = on ? t : C0;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z - 20), d = Math.hypot(x - GX, y);
      if (d > 100) return squeeze(null);
      squeeze(clamp(1 - (d - 8) / 64, 0, 1));
    },
    leave: () => squeeze(null),
  }));
  bag.add(() => svg.replaceChildren());
  squeeze(null);
  draw();
  return {
    set: (v) => { c.k = 100 * v; c.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "drenchgun",
  means: "A drench gun: the nearer the pointer comes to the grip, the further the trigger squeezes and the plunger draws back the dose.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 215], [192, 209], [110, 180], null],
  mount,
});
