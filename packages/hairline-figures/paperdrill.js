/**
 * Paper drill: a bindery drill on its table, a round column at the back, a
 * head that slides down the column with a chuck and a hollow bit, a hand
 * lever on its side, and a stack of paper under the bit. The pointer is how
 * hard the hand pulls: the nearer it comes to the bit, the further the head
 * lowers and the bit sinks into the stack, on a spring. At rest the bit has
 * just bitten into the top sheets, bright. The slider is the spring.
 *
 * The pattern: one continuous value (terrain's spring, falloff with a floor);
 * the hit is on the table's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 6, ST = 32, BX = 6, BL = 24, HH = 13, MAXD = 22, REST = 5, RAD = 70;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-36, -28, 0], [32, 28, 0], [32, -28, 0], [-36, 28, 0], [-24, 0, 84], [-2, 34, ST + BL + HH + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the table, the column at its back, the stack of paper with a few sheet lines
  const [tr, ti] = rings(-36, -28, 32, 28, 6, 1.4);
  put(solid(g), prism(P, front, tr, ti, 0, TOP));
  put(solid(g), prism(P, front, disc(-24, 0, 4.5), disc(-24, 0, 3.6), TOP, 84));
  const [sr, si] = rings(BX - 14, -17, BX + 14, 17, 1.2, 0.8);
  const stack = solid(g);
  put(stack, prism(P, front, sr, si, TOP, ST));
  const near = run(sr, front);
  mk("path", { class: "nf lo", d: [12, 18, 24].map((z) => open(ringAt(P, near, z))).join("") }, stack.g);

  // the moving parts: bit, chuck, head, lever
  const bit = solid(g), chuck = solid(g), head = solid(g);
  const lever = mk("path", { class: "nf sil" }, g);
  bit.sil.classList.add("hi");
  const [hr, hi] = rings(-31, -9, 13, 9, 5, 1.2);
  const d = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const dep = Math.round(d.x * 100) / 100;
    if (dep === last) return;
    last = dep;
    const zb = ST - dep + BL;
    put(bit, prism(P, front, disc(BX, 0, 2.2, 20), disc(BX, 0, 1.4, 20), Math.max(ST, ST - dep), zb - 5));
    put(chuck, prism(P, front, disc(BX, 0, 4.6), disc(BX, 0, 3.8), zb - 6, zb));
    put(head, prism(P, front, hr, hi, zb, zb + HH));
    const pull = (dep - REST) / MAXD;
    lever.setAttribute("d", seg(P(-12, 9, zb + 7), P(-8 + 6 * pull, 32, zb + 18 - 10 * pull)));
  }

  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), r = Math.hypot(x - BX, y);
      if (r > RAD + 20) { d.t = REST; read.textContent = "rest"; }
      else {
        d.t = lerp(1.5, MAXD, clamp(1 - r / RAD, 0, 1) ** 0.8);
        read.textContent = Math.round(d.t * 2) + " mm";
      }
      B.wake();
    },
    leave: () => { d.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v) => { d.k = 100 * v; d.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "paperdrill",
  means: "A bindery paper drill: the nearer the pointer comes to the bit, the further the head lowers and the bit sinks into the paper.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[190, 249], [150, 236], [250, 236], null],
  mount,
});
