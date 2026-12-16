/**
 * Roberval scale: the shop counter balance, a long rounded body hiding its
 * parallel beams, two shallow pans on columns at either end and a needle on
 * a small fan between them. The pointer is the heavier side: the pan on that
 * side sinks, the other rises, and the needle leans after it, further the
 * further out the pointer. At rest the left pan sits a little low, bright.
 * The slider is how quickly the pans settle (a stiffer or softer spring).
 *
 * The pattern: one continuous balance (terrain's spring) read from the
 * pointer's x on the counter's plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 34, ZP = 32, DZ = 9, PR = 20, REST = -0.3;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-58, -20, 0], [58, 20, 0], [58, -20, 0], [-58, 20, 0], [-PX - PR, 0, ZP + DZ + 5], [PX + PR, 0, ZP + DZ + 5], [-PX, -PR, ZP + DZ + 5], [PX, PR, ZP - DZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-58, -18, 58, 18, 10, 1.8), 0, 16));
  mk("path", { class: "nf lo", d: seg(P(-40, 18, 8), P(40, 18, 8)) }, g);
  const pan = (x) => ({ x, col: solid(g), rim: mk("path", { class: "sil" }, g), dish: mk("path", { class: "nf lo" }, g) });
  const left = pan(-PX);
  // the needle on its fan, between the pans
  const FR = 19, fan = [];
  for (let i = 0; i <= 12; i++) { const a = -0.6 + (1.2 * i) / 12; fan.push(P(FR * Math.sin(a), -1, 18 + FR * Math.cos(a))); }
  mk("path", { class: "nf lo", d: poly([P(0, -1, 18)].concat(fan)) }, g);
  let ticks = "";
  for (let i = 0; i <= 4; i++) { const a = -0.5 + (1.0 * i) / 4; ticks += seg(P((FR - 3) * Math.sin(a), -1, 18 + (FR - 3) * Math.cos(a)), P(FR * Math.sin(a), -1, 18 + FR * Math.cos(a))); }
  mk("path", { class: "nf lo", d: ticks }, g);
  put(solid(g), prism(P, front, circ(3.2, 20), null, 16, 19));
  const needle = mk("path", { class: "nf sil" }, g);
  mk("circle", { class: "dot m", r: 1.6, cx: P(0, 0, 19)[0], cy: P(0, 0, 19)[1] }, g);
  const right = pan(PX);
  const bal = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function drawPan(p, dz) {
    const z = ZP + dz, foot = disc(p.x, 0, 12), top = disc(p.x, 0, PR), inner = disc(p.x, 0, PR - 1.6);
    put(p.col, prism(P, front, disc(p.x, 0, 2.4, 16), null, 16, z));
    p.rim.setAttribute("d", poly(hull(ringAt(P, foot, z).concat(ringAt(P, top, z + 5)))));
    p.dish.setAttribute("d", poly(ringAt(P, inner, z + 5)) + open(ringAt(P, run(disc(p.x, 0, 12), front), z + 0.6)));
  }
  function draw() {
    const b = bal.x;
    if (Math.abs(b - drawn) < 1e-4) return;
    drawn = b;
    drawPan(left, b * DZ);
    drawPan(right, -b * DZ);
    const a = b * 0.5;
    needle.setAttribute("d", seg(P(0, 0, 19), P(17 * Math.sin(a), 0, 19 + 17 * Math.cos(a))));
  }
  const B = register(stage, (dt) => { const m = stepS(bal, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) < 95 && Math.abs(y) < 70) { over = true; t = clamp(x / 48, -1, 1); }
    }
    bal.t = t;
    const lowL = t < 0;
    left.rim.classList.toggle("hi", lowL);
    right.rim.classList.toggle("hi", !lowL);
    read.textContent = over ? Math.round(Math.abs(t) * 250) + " g" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { bal.k = 100 * v; bal.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "robervalscale",
  means: "A Roberval counter scale: the pan on the pointer's side sinks, the other rises, and the needle leans after it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[268, 238], [132, 170], [180, 230], null],
  mount,
});
