/**
 * Shark cage: a barred cage hung on a cable from a davit at a boat's stern,
 * over the sea. The pointer's height says how far to lower it: the cage pays
 * out on its cable toward the pointer, on a spring. At rest the cage hangs
 * half-way, the sheave at the boom's tip bright. The slider is the spring.
 *
 * The pattern: one continuous value (a spring), read from the pointer's
 * screen height against fixed bands, so the hit never moves with the cage.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BX = 22, CW = 14, CH = 26, TOP = 98, DMAX = 62, DMIN = 4, REST = 36;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-50, -46, -5], [50, 46, -5], [50, -46, -5], [-50, 46, -5], [-36, 0, TOP + 6], [BX + 4, 0, TOP + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-50, -46, 50, 46, 14, 2);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  mk("path", { class: "nf dash", d: poly(circ(CW + 9, 40).map((q) => P(BX + q.u, q.v, 0.2))) }, g);
  // the davit: a post on the deck edge and a boom out over the water
  const [pr, pi] = rings(-40, -4, -32, 4, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 0, TOP));
  const cage = solid(g), bars = mk("path", { class: "nf lo" }, g), cable = mk("path", { class: "nf" }, g);
  const [br, bi] = rings(-40, -3, BX + 4, 3, 2, 1);
  put(solid(g), prism(P, front, br, bi, TOP, TOP + 5));
  const sheave = flatDot(g, C, 3, "dot");
  place(sheave, P(BX, 0, TOP + 5.5));
  const [cr, ci] = rings(BX - CW, -CW, BX + CW, CW, 2.5, 1.4);
  const d = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const z = Math.round(d.x * 20) / 20;
    if (z === last) return;
    last = z;
    put(cage, prism(P, front, cr, ci, z, z + CH));
    let b = "";
    for (const o of [-7, 0, 7]) {
      b += seg(P(BX + CW, o, z + 1.5), P(BX + CW, o, z + CH - 1.5)) + seg(P(BX + o, CW, z + 1.5), P(BX + o, CW, z + CH - 1.5));
    }
    b += seg(P(BX + CW, -CW + 2, z + CH / 2), P(BX + CW, CW, z + CH / 2)) + seg(P(BX + CW, CW, z + CH / 2), P(BX - CW + 2, CW, z + CH / 2));
    bars.setAttribute("d", b);
    const top = P(BX, 0, z + CH + 8);
    let c = seg(P(BX, 0, TOP), top);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c += seg(top, P(BX + u * (CW - 2), v * (CW - 2), z + CH));
    cable.setAttribute("d", c);
  }

  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);
  const yHi = P(BX, 0, DMAX + CH / 2)[1], yLo = P(BX, 0, DMIN + CH / 2)[1], xMid = P(BX, 0, 0)[0];

  function set(target) {
    over = target != null;
    d.t = over ? target : REST;
    cage.sil.classList.toggle("hi", over);
    sheave.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? Math.round((DMAX - target) / 4) + 2 + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - xMid) > 90 || sy < yHi - 40 || sy > yLo + 50) return set(null);
      set(DMAX - (DMAX - DMIN) * clamp((sy - yHi) / (yLo - yHi), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { d.k = 100 * v; d.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sharkcage",
  means: "A shark cage on a davit over the sea: it pays out on its cable toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[227, 100], [227, 191], [227, 236], null],
  mount,
});
