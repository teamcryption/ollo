/**
 * Kymograph: a recording drum on a spindle over a round-cornered base, a
 * trace wound round its paper and a seam where the paper overlaps, and a post
 * beside it whose arm rests a stylus on the drum. The pointer's place across
 * the figure is the drum speed: the drum turns on a spring under the stylus,
 * carrying the trace with it. At rest the stylus arm is bright.
 * The slider is how quickly the drum follows (a stiffer or softer spring).
 *
 * The pattern: a continuous turn (spring on an angle); the hit is the
 * pointer's screen x across the base's rest box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, prism, proj, rings, seg, lerp,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const R = 24, Z0 = 6, ZB = 12, ZT = 62, ZS = 37, PX = 44, PY = -14, REST = 0.7;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const trace = (p) => ZS + 7 * Math.sin(4 * p) * (0.65 + 0.35 * Math.sin(p)) + 3 * Math.sin(9 * p);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let f = null;
  const C = Cam(45, 0.5, 2.15);
  const box = [[-32, -32, 0], [54, 30, 0], [54, -32, 0], [-32, 30, 0], [0, 0, ZT + 7], [PX, PY, ZS + 4]];
  fit(C, box, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-32, -32, 54, 30, 10, 2);
  put(solid(g), prism(P, front, br, bi, 0, Z0));
  put(solid(g), prism(P, front, disc(0, 0, 9, 24), disc(0, 0, 7.5, 24), Z0, ZB));
  put(solid(g), prism(P, front, disc(0, 0, R), disc(0, 0, R - 1.6), ZB, ZT));
  const tr = mk("path", { class: "nf" }, g), seam = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 3.2, 20), disc(0, 0, 2, 20), ZT, ZT + 7));
  // the post and its arm, resting the stylus on the drum
  put(solid(g), prism(P, front, disc(PX, PY, 3.4, 20), disc(PX, PY, 2.2, 20), Z0, ZS + 4));
  const psi = Math.atan2(PY, PX), tip = [R * Math.cos(psi), R * Math.sin(psi)];
  const arm = mk("path", { class: "nf hi", d: seg(P(PX, PY, ZS + 2), P(tip[0], tip[1], ZS)) }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const a = sp.x, runs = [];
    let cur = [];
    for (let i = 0; i <= 120; i++) {
      const p = (i / 120) * Math.PI * 2, w = p + a, c = Math.cos(w), s = Math.sin(w);
      if (front({ u: c, v: s, nu: c, nv: s })) cur.push(P(R * c, R * s, trace(p)));
      else if (cur.length) { runs.push(cur); cur = []; }
    }
    if (cur.length) runs.push(cur);
    tr.setAttribute("d", runs.filter((r) => r.length > 1).map(open).join(" "));
    const c = Math.cos(a), s = Math.sin(a);
    seam.setAttribute("d", front({ u: c, v: s, nu: c, nv: s }) ? seg(P(R * c, R * s, ZB + 2), P(R * c, R * s, ZT - 2)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])), x1 = Math.max(...sc.map((q) => q[0]));
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  function retarget() {
    sp.t = f === null ? REST : REST + f * 4.2;
    arm.classList.toggle("hi", true);
    read.textContent = f === null ? "rest" : `${Math.round(lerp(6, 60, f))} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 - 20 || sx > x1 + 20 || sy < y0 || sy > y1 ? null : clamp((sx - x0) / (x1 - x0), 0, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "kymograph",
  means: "A kymograph: the recording drum turns under the stylus, carrying its trace round, faster the farther right the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[197, 110], [130, 190], [290, 200], null],
  mount,
});
