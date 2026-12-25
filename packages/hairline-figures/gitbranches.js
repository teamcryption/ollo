/**
 * Git branches: a raised main line crossing a slab, and three branches that
 * leave it, run their own lane behind it and merge back, with a commit bead at every
 * step. The pointer picks a branch: it rises off the slab as a bridge on its
 * posts, and its own bead runs along it, from fork to merge, to where the
 * pointer is. At rest the long far branch stands highest, bright, its bead half
 * way. The slider is how high a branch rises.
 *
 * The pattern: one of many for which, a spring for where; the hit is on the
 * slab, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 142, Y1 = 80, MID = 64, HW = 3.2, TH = 3, N = 44;
const BR = [
  { x0: 14, x1: 100, lane: 12, beads: [0.3, 0.72], rest: 17, run: 0.52 },
  { x0: 32, x1: 70, lane: 40, beads: [0.68], rest: 3, run: 0.36 },
  { x0: 100, x1: 132, lane: 36, beads: [0.68], rest: 8, run: 0.36 },
];
const FAV = 0, DOTS = [14, 32, 51, 70, 85, 100, 132];
const ease = (t) => { const s = clamp(t, 0, 1); return s * s * (3 - 2 * s); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let up = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 0, -6], [X1, Y1, -6], [X1, 0, -6], [0, Y1, -6], [40, 12, 40]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [so, si] = rings(0, 0, X1, Y1, 9, 1.6);
  put(solid(g), prism(P, front, so, si, -6, 0));

  /** A low ribbon along points [x, y, z]: its underside, the faces between, then its top. */
  function ribbon(el, pts) {
    const L = [], R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * HW, ny = ((b[0] - a[0]) / l) * HW;
      L.push([p[0] + nx, p[1] + ny, p[2]]); R.push([p[0] - nx, p[1] - ny, p[2]]);
    });
    const loop = L.concat(R.reverse()), n = loop.length, T = loop.map((p) => P(p[0], p[1], p[2] + TH)), U = loop.map((p) => P(...p));
    el.under.setAttribute("d", poly(U));
    el.side.setAttribute("d", T.map((t, i) => poly(hull([t, T[(i + 1) % n], U[i], U[(i + 1) % n]]))).join(""));
    el.sil.setAttribute("d", poly(T));
  }
  const track = (p) => ({ side: mk("path", { class: "fo" }, p), under: mk("path", { class: "nf sil" }, p), sil: mk("path", { class: "sil" }, p) });
  const ball = (p, r) => ({ r, c: mk("ellipse", { class: "sil", rx: r * 1.86, ry: r * 1.86 }, p), a: mk("path", { class: "nf lo" }, p) });
  function put3(b, x, y, z) {
    const [cx, cy] = P(x, y, z + TH + b.r * 0.8), q = b.r * 1.86 * 0.62, arc = [];
    b.c.setAttribute("cx", cx); b.c.setAttribute("cy", cy);
    for (let i = 0; i <= 8; i++) { const t = Math.PI * (1.05 + i * 0.075); arc.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]); }
    b.a.setAttribute("d", arc.slice(1).map((p, i) => seg(arc[i], p)).join(""));
  }

  const branches = BR.map((b, k) => ({ ...b, k, h: tween(b.rest), s: spring(b.run), last: "" }));
  const where = (b, t, h) => { const w = ease(Math.min(t, 1 - t) / 0.3); return [b.x0 + (b.x1 - b.x0) * t, MID + (b.lane - MID) * w, h * w]; };
  function build(b) {
    const q = mk("g", {}, g);
    b.posts = mk("path", { class: "" }, q);
    b.tr = track(q);
    b.balls = b.beads.map((t) => ({ t, b: ball(q, 3.5) }));
    b.runner = ball(q, 5.2);
  }
  branches.forEach(build);
  const [mo, mi] = rings(5, MID - HW, X1 - 4, MID + HW, 2.4, 0.9);
  put(solid(g), prism(P, front, mo, mi, 0, TH));
  for (const x of DOTS) put3(ball(g, 3.9), x, MID, 0);

  function draw(b, h) {
    const key = h.toFixed(2) + "," + b.s.x.toFixed(3);
    if (key === b.last) return;
    b.last = key;
    ribbon(b.tr, Array.from({ length: N + 1 }, (_, i) => where(b, i / N, h)));
    b.posts.setAttribute("d", [0.3, 0.7].map((t) => {
      const [x, y, z] = where(b, t, h), c = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]];
      return poly(hull(c.flatMap(([u, v]) => [P(x + u, y + v, 0), P(x + u, y + v, z)])));
    }).join(""));
    for (const q of b.balls) put3(q.b, ...where(b, q.t, h));
    put3(b.runner, ...where(b, clamp(b.s.x, 0, 1), h));
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const b of branches) { if (stepS(b.s, dt)) m = true; draw(b, tval(b.h, now)); if (!tdone(b.h, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  /** The branch whose lane on the slab passes nearest the pointer. */
  const near = (b, p) => Math.min(...Array.from({ length: 21 }, (_, i) => { const q = where(b, i / 20, 0); return Math.hypot(q[0] - p[0], q[1] - p[1]); }));
  const nearest = (p) => branches.reduce((a, b) => (near(b, p) < near(branches[a], p) ? b.k : a), 0);
  let at = null;
  function retarget() {
    const now = performance.now(), act = at ? nearest(at) : -1;
    for (const b of branches) {
      const on = b.k === (act < 0 ? FAV : act);
      tset(b.h, act < 0 ? b.rest : b.k === act ? up : 1, now, act < 0 || b.k === act ? 0 : 50);
      b.s.t = act < 0 ? b.run : b.k === act ? clamp((at[0] - b.x0) / (b.x1 - b.x0), 0.1, 0.9) : b.run;
      for (const e of [b.tr.sil, b.tr.under, b.runner.c]) e.classList.toggle("hi", on);
    }
    read.textContent = act < 0 ? "rest" : BR[act].beads.length + 1 + " commits";
    B.wake();
  }
  retarget();
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0); at = q[0] > -4 && q[0] < X1 + 4 && q[1] > -6 && q[1] < Y1 + 4 ? q : null; retarget(); },
    leave: () => { at = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { up = v; if (at) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "gitbranches",
  means: "Branches leaving a main line and merging back: the one under the pointer rises, and a commit bead runs along it.",
  rules: [1, 3, 5, 8],
  range: [18, 34, 42],
  tour: [[216, 147], [174, 163], [264, 203], null],
  mount,
});
