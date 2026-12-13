/**
 * Quarry channeler: a track-cutting machine on a pair of rails, a boxy
 * carriage with a boiler on its back and a gang of three chisels hung in a
 * bracket on its near side. The pointer's place along the rails is where the
 * carriage rolls, on a spring, and the chisels rise and fall by turns as it
 * goes, a cam per chisel. At rest it stands a third of the way along, the
 * middle chisel bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous slide (terrain's spring on one value); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 124, G = 20, H = 20, REST = 40, MID = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, -4, 0], [L, -4, 0], [0, 30, 0], [L, 30, 0], [14, 6, H + 14], [L - 14, 26, H + 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sleepers = [];
  for (let x = 4; x < L; x += 12) sleepers.push(seg(P(x, -4, 0), P(x, G + 4, 0)));
  mk("path", { class: "nf lo", d: sleepers.join("") }, g);
  for (const y of [0, G]) { const [r, i] = rings(0, y - 1.2, L, y + 1.2, 1, 0.4); put(solid(g), prism(P, front, r, i, 0, 2.2)); }
  const body = solid(g), boiler = solid(g), chisels = [0, 1, 2].map(() => solid(g)), bracket = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const lift = (x, k) => 2 + 7 * (0.5 + 0.5 * Math.sin(x * 0.22 + k * 2.1));

  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [br, bi] = rings(x - 15, -4, x + 15, G + 3, 3, 1.2);
    put(body, prism(P, front, br, bi, 2.2, H));
    put(boiler, prism(P, front, disc(x + 5, 5, 6), disc(x + 5, 5, 5), H, H + 13));
    chisels.forEach((c, k) => {
      const cx = x - 8 + k * 8, z = lift(x, k), [r, i] = rings(cx - 1.3, G + 4.5, cx + 1.3, G + 7.1, 0.8, 0.4);
      put(c, prism(P, front, r, i, z, z + H + 10));
    });
    const [kr, ki] = rings(x - 13, G + 3, x + 13, G + 9, 1.6, 0.6);
    put(bracket, prism(P, front, kr, ki, H - 3, H));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function roll(x) {
    const on = x !== null;
    sp.t = on ? x : REST;
    body.sil.classList.toggle("hi", on);
    chisels.forEach((c, k) => c.sil.classList.toggle("hi", !on && k === MID));
    read.textContent = on ? Math.round(x) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (pt) => { const [x, y] = unproj(C, pt[0], pt[1], 0); roll(x < -16 || x > L + 16 || y < -40 || y > G + 40 ? null : clamp(x, 16, L - 16)); },
    leave: () => roll(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  roll(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "channeler",
  means: "A quarry channeler: the carriage rolls along its rails to the pointer, its three chisels rising and falling by turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[202, 189], [140, 150], [270, 230], null],
  mount,
});
