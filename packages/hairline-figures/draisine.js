/**
 * Draisine: a track inspection car on a short run of rail, two rails on
 * sleepers and a small car riding them: a deck on four flanged wheels, a hood
 * at the front and a bench with a push bar. The pointer along the track is
 * where the car should go: it rolls there on a spring and stops at the rail
 * ends. At rest it waits left of centre with its hood bright. The slider is
 * how quickly it rolls.
 *
 * The pattern: a continuous position (terrain's spring, on one axis); the hit
 * is the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XL = 66, G = 8, REST = -22, LIM = 44, R = 4.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-XL, -14, 0], [XL, 14, 0], [-XL, 14, 0], [XL, -14, 0], [LIM, 0, 24], [-LIM, 0, 24]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };

  // the track: sleepers, then the far rail, then the near one
  for (let x = -XL + 4; x <= XL - 4; x += 9) put(solid(g), box(x - 2, -13, x + 2, 13, 1, 0.4, 0, 1.4));
  put(solid(g), box(-XL, -G - 1, XL, -G + 1, 0.9, 0.3, 1.4, 3));
  put(solid(g), box(-XL, G - 1, XL, G + 1, 0.9, 0.3, 1.4, 3));

  // the car: wheels, deck, hood, bench, push bar; redrawn where it stands
  const car = mk("g", {}, g);
  const wheels = [0, 1, 2, 3].map(() => mk("path", { class: "sil" }, car));
  const deck = solid(car), bar = solid(car), bench = solid(car), hood = solid(car);
  function wheel(el, cx, y) {
    const pts = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push([cx + R * Math.cos(a), y, 3 + R + R * Math.sin(a)]); }
    const near = pts.map((p) => P(p[0], p[1] + 0.8, p[2])), far = pts.map((p) => P(p[0], p[1] - 0.8, p[2]));
    el.setAttribute("d", HL.poly(HL.hull(near.concat(far))) + HL.poly(near.filter((_, i) => i % 5 === 0).length ? [P(cx, y + 0.8, 3 + R - 1), P(cx + 1, y + 0.8, 3 + R), P(cx, y + 0.8, 3 + R + 1), P(cx - 1, y + 0.8, 3 + R)] : []));
  }
  function draw(c) {
    wheel(wheels[0], c - 9, -G); wheel(wheels[1], c + 9, -G); wheel(wheels[2], c - 9, G); wheel(wheels[3], c + 9, G);
    put(deck, box(c - 15, -12, c + 15, 12, 2.5, 0.8, 7, 10));
    put(bench, box(c - 12, -9, c - 3, 9, 2, 0.7, 10, 15));
    put(bar, box(c - 14.5, -10, c - 12.5, 10, 0.9, 0.35, 10, 22));
    put(hood, box(c + 3, -9, c + 14, 9, 3.5, 1, 10, 18));
  }

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => { const mv = stepS(s, dt); if (s.x !== last) { last = s.x; draw(s.x); } return mv; });
  bag.add(B.unregister);

  function go(x) {
    const on = x !== null;
    s.t = on ? clamp(x, -LIM, LIM) : REST;
    hood.sil.classList.toggle("hi", !on);
    deck.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round((s.t + XL) / 4) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 0); go(Math.abs(y) > 46 || Math.abs(x) > XL + 10 ? null : x); },
    leave: () => go(null),
  }));
  go(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "draisine",
  means: "A track inspection car on a run of rail: it rolls along the track to where the pointer is and stops at the rail ends.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 135], [200, 170], [290, 225], null],
  mount,
});
