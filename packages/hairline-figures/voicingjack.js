/**
 * Voicing machine: one flue pipe stands on a small wind chest, a conical foot
 * under a tall body with a tuning sleeve near the top, the empty holes of the
 * other pipes on the chest board. The pipe sounds as the pointer rises over
 * it: its mouth opens upward, the upper lip lifting toward the pointer. At
 * rest the mouth is half cut, bright. The slider is the widest cut-up.
 *
 * The pattern: a continuous reach (a spring on one number); the hit is the
 * pipe's rest column on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 9, ZF = 26, ZB = 42, ZM = 47, ZT = 112, REST = 6, HALF = 0.62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxCut = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-34, -24, 0], [34, 24, 0], [34, -24, 0], [-34, 24, 0], [0, 0, ZT]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, ri, ii, z0, z1)); };

  box(-30, -20, 30, 20, 3, 1.2, 0, ZF - 4);          // the chest
  box(-34, -24, 34, 24, 3, 1.2, ZF - 4, ZF);         // its board
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  for (const [x, y, r] of [[-20, -12, 3.2], [-20, 8, 2.6], [8, -15, 2.4], [-6, -16, 2], [20, 12, 2.2]]) {
    mk("path", { class: "nf lo", d: poly(ringAt(P, at(circ(r, 20), x, y), ZF)) }, g);
  }
  // the foot: a cone from the toe hole to the body
  put(solid(g), { sil: poly(hull(ringAt(P, circ(2, 24), ZF).concat(ringAt(P, circ(R, 40), ZB)))), crease: "" });
  put(solid(g), prism(P, front, circ(R, 48), circ(R - 1, 48), ZB, ZT));
  put(solid(g), prism(P, front, circ(R + 0.8, 48), circ(R - 0.2, 48), ZT - 16, ZT - 8));

  const mouth = mk("path", { class: "hi" }, g), lips = mk("path", { class: "nf lo" }, g);
  const S = (th, z, r = R) => P(r * Math.cos(th), r * Math.sin(th), z);
  const sp = spring(REST);
  let last = "";
  function draw() {
    const cut = sp.x, key = cut.toFixed(3);
    if (key === last) return;
    last = key;
    const N = 10, lo = [], hiA = [], up = [], dn = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, th = Math.PI / 4 + (u * 2 - 1) * HALF, bow = 1 - (u * 2 - 1) ** 2;
      lo.push(S(th, ZM, R + 0.05)); hiA.unshift(S(th, ZM + cut, R + 0.05));
      up.push(S(th, ZM + cut + 8 * bow, R + 0.05)); dn.push(S(th, ZM - 4 * bow, R + 0.05));
    }
    mouth.setAttribute("d", poly(lo.concat(hiA)));
    const o = (pts) => "M" + pts.map((p) => p[0].toFixed(2) + " " + p[1].toFixed(2)).join("L");
    lips.setAttribute("d", o(up) + o(dn));
  }

  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(); return mv; });
  bag.add(B.unregister);

  const yM = P(0, 0, ZM)[1], zs = P(0, 0, 0)[1] - P(0, 0, 1)[1], xM = P(0, 0, ZM)[0];
  const yTop = P(0, 0, ZT)[1] - 24, yBot = P(0, 0, 0)[1] + 40;
  function aim(p) {
    const on = p !== null;
    sp.t = on ? clamp(((yM - p[1]) / zs) * 0.3 + 1.5, 1.5, maxCut) : REST;
    read.textContent = on ? (sp.t * 0.5).toFixed(1) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => aim(Math.abs(p[0] - xM) < 80 && p[1] > yTop && p[1] < yBot ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { maxCut = v; }, destroy: bag.dispose };
}

hairline({
  name: "voicingjack",
  means: "A flue pipe on a voicing chest: as the pointer rises over it the pipe sounds and its mouth opens upward.",
  rules: [1, 3, 5, 8],
  range: [10, 14, 18],
  tour: [[200, 170], [200, 120], [200, 60], null],
  mount,
});
