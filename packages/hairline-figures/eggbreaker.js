/**
 * Egg breaker: a machine on a base, a post and an arm holding an egg over a
 * separating cup. The pointer over the machine cracks the egg: its two
 * halves swing apart from the clamp and the yolk drops into the cup's
 * separator ring; leaving closes it again. The read-out counts the eggs. At
 * rest the whole egg hangs over the cup, bright. The slider is how far the
 * shells swing open.
 *
 * The pattern: one discrete change (a 700ms tween); the hit is on the
 * ground plane over the base, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const EZ0 = 46, EH = 26, ER = 9.5, HZ = EZ0 + EH, CZ = 22, YZ = 25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-34, -22, 0], [22, 22, 0], [22, -22, 0], [-34, 22, 0], [-28, 0, 86], [0, -20, 40], [0, 20, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-34, -22, 22, 22, 8, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const [qr, qi] = rings(-32, -4, -24, 4, 3, 1);
  put(solid(g), prism(P, front, qr, qi, 4, 86));
  const [ar, ai] = rings(-30, -3.5, 6, 3.5, 3, 0.9);
  put(solid(g), prism(P, front, ar, ai, 80, 85));
  put(solid(g), prism(P, front, circ(3, 20), circ(2, 20), HZ - 1, 80));
  // the separating cup: its opening and the separator ring inside
  put(solid(g), prism(P, front, circ(16, 40), circ(14.6, 40), 4, CZ));
  mk("path", { class: "nf", d: poly(ringAt(P, circ(15, 40), CZ)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(7, 28), CZ - 2)) }, g);
  const far = mk("path", { class: "sil" }, g), yolk = mk("path", { class: "sil" }, g), near = mk("path", { class: "sil" }, g);
  const t = tween(0);
  let last = NaN;

  // the egg as rings of points, narrower at the top
  const egg = [];
  for (let i = 0; i <= 10; i++) {
    const h = i / 10, r = ER * Math.sin(Math.PI * Math.pow(h, 0.85)) ** 0.8 + 0.01;
    for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI * 2; egg.push([r * Math.cos(a), r * Math.sin(a), EZ0 + h * EH]); }
  }
  function half(side, k) {
    const ang = side * k * ((swing * Math.PI) / 180), c = Math.cos(ang), s = Math.sin(ang);
    const pts = egg.filter((p) => p[1] * side >= -0.01).map(([x, y, z]) => {
      const dy = y + side * 0.6, dz = z - HZ;
      return P(x, side * k * 5 + dy * c - dz * s, HZ + dy * s + dz * c);
    });
    return poly(hull(pts));
  }

  function draw(k) {
    if (k === last) return;
    last = k;
    far.setAttribute("d", half(-1, k));
    near.setAttribute("d", half(1, k));
    if (k < 0.2) { yolk.setAttribute("d", ""); return; }
    const z = EZ0 + 8 + (YZ - EZ0 - 8) * k, c = P(0, 0, z), R = 4.6 * 2.25;
    yolk.setAttribute("d", poly(Array.from({ length: 24 }, (_, i) => [c[0] + R * Math.cos((i / 24) * Math.PI * 2), c[1] + R * Math.sin((i / 24) * Math.PI * 2)])));
  }

  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);

  let open = null, count = 0;
  function setOpen(o) {
    if (o === open) return;
    open = o;
    if (o) count++;
    tset(t, o ? 1 : 0, performance.now(), 0);
    far.classList.toggle("hi", !o); near.classList.toggle("hi", !o); yolk.classList.toggle("hi", o);
    read.textContent = o ? "egg " + count : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); setOpen(x > -40 && x < 30 && y > -30 && y < 30); },
    leave: () => setOpen(false),
  }));
  bag.add(() => svg.replaceChildren());
  setOpen(false);
  draw(0);
  return { set: (v) => { swing = v; last = NaN; draw(tval(t, performance.now())); }, destroy: bag.dispose };
}

hairline({
  name: "eggbreaker",
  means: "An egg breaking machine: over it, the egg's shells swing apart and the yolk drops into the separating cup.",
  rules: [1, 3, 5, 8],
  range: [20, 30, 42],
  tour: [[200, 200], [160, 230], [230, 220], null],
  mount,
});
