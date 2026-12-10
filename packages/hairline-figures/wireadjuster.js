/**
 * Wire adjuster: a base plate with an anchor post at one end and a capstan
 * wheel at the other, a wire hanging slack between them. The pointer along
 * the plate is how far the wheel winds: nearer the wheel, the crank turns,
 * coils gather on the drum and the wire's sag pulls out. At rest the wire
 * hangs in a soft curve, bright. The slider is how quickly the wheel follows.
 *
 * The pattern: a continuous value on a spring; the hit is on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -62, X1 = 62, PX = -50, CX = 40, CR = 11, TOP = 30, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[X0, -16, 0], [X1, 16, 0], [X1, -16, 0], [X0, 16, 0], [PX, 0, 36], [CX, 0, TOP + 8]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(X0, -16, X1, 16, 7, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [pr, pi] = rings(PX - 4, -4, PX + 4, 4, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 4, 36));
  const wire = mk("path", { class: "nf hi" }, g);
  const sh = (ring, dx, dy) => ring.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy }));
  put(solid(g), prism(P, front, sh(circ(CR, 48), CX, 0), sh(circ(CR - 1.6, 48), CX, 0), 4, TOP));
  const coils = mk("path", { class: "nf lo" }, g);
  const arm = mk("path", { class: "nf sil" }, g), knob = solid(g);
  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw(v) {
    if (v === last) return;
    last = v;
    const slack = lerp(24, 2, v), sag = slack * 0.8, a = [PX + 4, 0, 31], b = [CX - CR, 0, 12 + 12 * (1 - v)];
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push(P(lerp(a[0], b[0], u), 0, lerp(a[2], b[2], u) - sag * 4 * u * (1 - u)));
    }
    wire.setAttribute("d", open(pts));
    const n = 1 + Math.round(v * 6), half = run(circ(CR + 0.4, 32), front);
    let d = "";
    for (let k = 0; k < n; k++) d += open(ringAt(P, sh(half, CX, 0), 8 + k * 2.6));
    coils.setAttribute("d", d);
    const th = v * Math.PI * 5 + 0.6, kx = CX + 7 * Math.cos(th), ky = 7 * Math.sin(th);
    arm.setAttribute("d", seg(P(CX, 0, TOP + 0.5), P(kx, ky, TOP + 0.5)));
    put(knob, prism(P, front, sh(circ(2.2, 16), kx, ky), sh(circ(1.4, 16), kx, ky), TOP, TOP + 8));
    read.textContent = over ? Math.round(slack) + " cm" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 0);
    over = x > X0 - 8 && x < X1 + 8 && Math.abs(y) < 30;
    t.t = over ? clamp((x - X0) / (CX - X0), 0, 1) : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => { over = false; t.t = REST; last = NaN; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "wireadjuster",
  means: "A wire adjuster: nearer the capstan, the wheel winds in the slack and the hanging wire pulls straight.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 165], [229, 197], [287, 226], null],
  mount,
});
