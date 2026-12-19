/**
 * Lens edger: the optician's bench machine, a rounded block with a lid hinged
 * along its back edge and a lens held on a chuck in the well beneath it. The
 * pointer near the machine lifts the lid on a spring and spins the chuck: the
 * index dot on the lens rim runs round with it. At rest the lid is ajar and
 * the index dot is bright. The slider is the reach.
 *
 * The pattern: a continuous answer to distance (terrain's falloff, clamped);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 40, D = 30, H = 30, LT = 3, LC = [0, 8], LR = 15, REST = 22, MAX = 100, FLIP = 55;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], [-W, -D - 12, H + 63], [W, -D - 12, H + 63], [W, D, H + 32]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-W, -D, W, D, 9, 2);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { d: poly(rrect(-W + 6, -D + 6, W - 6, D - 6, 7).map((q) => P(q.u, q.v, H))), class: "nf lo" }, g);
  const chuck = mk("g", {}, g);
  put(solid(chuck), prism(P, front, disc(LC[0], LC[1], 4, 20), null, H, H + 5));
  const lens = solid(chuck);
  put(lens, prism(P, front, disc(LC[0], LC[1], LR), disc(LC[0], LC[1], LR - 2), H + 5, H + 7));
  const dot = flatDot(chuck, C, 2.4, "dot");
  const lidG = mk("g", {}, g);
  const lid = mk("path", { class: "sil" }, lidG), lidTop = mk("path", { class: "nf lo" }, lidG);
  const foot = rrect(-W, -D, W, D, 9), inner = rrect(-W + 2.5, -D + 2.5, W - 2.5, D - 2.5, 6.5);
  const th = spring(REST), ph = spring(0.9);
  let lastT = NaN, lastP = NaN, openNow = 0, flipped = false;

  function lidAt(ring, deg, up) {
    const s = Math.sin(rad(deg)), c = Math.cos(rad(deg));
    return ring.map((q) => { const dy = q.v + D; return P(q.u, -D + dy * c - up * s, H + dy * s + up * c); });
  }
  function draw() {
    if (th.x !== lastT) {
      lastT = th.x;
      lid.setAttribute("d", poly(hull(lidAt(foot, th.x, 0).concat(lidAt(foot, th.x, LT)))));
      lidTop.setAttribute("d", poly(lidAt(inner, th.x, LT)));
      const f = th.x > FLIP;
      if (f !== flipped) { flipped = f; if (f) chuck.before(lidG); else lidG.before(chuck); }
    }
    if (ph.x !== lastP) {
      lastP = ph.x;
      place(dot, P(LC[0] + (LR - 3.5) * Math.cos(ph.x), LC[1] + (LR - 3.5) * Math.sin(ph.x), H + 7));
    }
  }
  chuck.after(lidG);
  const B = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(ph, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function answer(o) {
    openNow = o;
    th.t = REST + (MAX - REST) * o;
    ph.t = 0.9 + o * Math.PI * 3;
    const on = o > 0;
    lens.sil.classList.toggle("hi", on);
    dot.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(o * 1800)} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      answer(clamp(1 - (d - 30) / (80 * reach), 0, 1));
    },
    leave: () => answer(0),
  }));
  bag.add(() => svg.replaceChildren());
  answer(0);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "lensedger",
  means: "A lens edger on the bench: as the pointer nears, the lid lifts on its hinge and the lens chuck spins up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[177, 198], [250, 250], [140, 175], null],
  mount,
});
