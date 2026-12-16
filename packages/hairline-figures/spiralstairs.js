/**
 * Spiral staircase: wedge treads winding up a central pole on a round base,
 * each with a baluster at its outer end and one handrail joining them. The
 * pointer picks a step by its height: that tread turns to stand under the
 * pointer and the others fan round from it, opened widest beside it. At rest
 * the stair winds a little under a full turn, one tread bright. The slider is
 * how wide the fan opens.
 *
 * The pattern: a spring angle per tread; the hit is read from the pole, which
 * never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 13, RISE = 10, R = 48, HUB = 4, HALF = 13, TH = 2.6, RAIL = 22, BASE = 4, PITCH = 25, PHASE = -32, FAV = 5;
const zOf = (j) => BASE + (j + 1) * RISE;
const restAt = (j) => PHASE + j * PITCH;

/** A wedge tread's outline with its normals, pointing along angle a (degrees), inset by b. */
function wedge(a, b) {
  const s0 = rad(a - HALF), s1 = rad(a + HALF), out = [], ro = R - b, e = (b / R) * 1.5;
  const at = (r, t, n) => out.push({ u: r * Math.cos(t), v: r * Math.sin(t), nu: Math.cos(n), nv: Math.sin(n) });
  at(HUB, s0, s0 - Math.PI / 2); at(ro - 2, s0 + e, s0 - Math.PI / 2);
  for (let i = 0; i <= 6; i++) { const t = s0 + 0.03 + e + ((s1 - s0 - 0.06 - 2 * e) * i) / 6; at(ro, t, t); }
  at(ro - 2, s1 - e, s1 + Math.PI / 2); at(HUB, s1, s1 + Math.PI / 2);
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fan = value;
  const C = Cam(45, 0.5, 1.64);
  fit(C, [[38, 38, 0], [38, -38, 0], [-38, 38, 0], [-34, -34, zOf(N - 1) + RAIL]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R + 5, 72), circ(R + 3, 72), 0, BASE));
  const farRail = mk("path", { class: "nf" }, g);
  const pole = (z0, z1) => {
    const a = ringAt(P, circ(HUB, 24), z0), b = ringAt(P, circ(HUB, 24), z1), w = HUB * C.S, m = P(0, 0, z0), n = P(0, 0, z1);
    mk("path", { d: poly(hull(a.concat(b))), class: "fo" }, g);
    mk("path", { d: seg([m[0] - w, m[1]], [n[0] - w, n[1]]) + seg([m[0] + w, m[1]], [n[0] + w, n[1]]), class: "nf sil" }, g);
  };
  // bottom to top: seen from above, a higher tread only ever covers a lower one
  const treads = [];
  for (let j = 0; j < N; j++) {
    pole(j ? zOf(j - 1) : BASE, zOf(j));
    treads.push({ j, el: solid(g), a: spring(restAt(j)) });
  }
  pole(zOf(N - 1), zOf(N - 1) + RAIL);
  mk("path", { d: poly(ringAt(P, circ(HUB, 24), zOf(N - 1) + RAIL)), class: "sil" }, g);
  const nearRail = mk("path", { class: "nf sil" }, g);

  let first = true;
  function draw() {
    let far = "", near = "";
    const post = treads.map((t) => {
      const a = rad(t.a.x), u = (R - 3) * Math.cos(a), v = (R - 3) * Math.sin(a), z = zOf(t.j);
      return { lo: P(u, v, z), hi: P(u, v, z + RAIL), d: u + v };
    });
    treads.forEach((t, j) => {
      const z = zOf(j), w = wedge(t.a.x, 0);
      put(t.el, { sil: poly(hull(ringAt(P, w, z).concat(ringAt(P, w, z - TH)))), crease: open(ringAt(P, run(wedge(t.a.x, 1), front), z)) });
      const q = post[j], n = post[j + 1];
      if (q.d > 0) near += seg(q.lo, q.hi); else far += seg(q.lo, q.hi);
      if (!n) return;
      // the rail between two posts bends with the turn
      const a0 = t.a.x, a1 = treads[j + 1].a.x, pts = [];
      for (let i = 0; i <= 5; i++) { const a = rad(a0 + ((a1 - a0) * i) / 5); pts.push(P((R - 3) * Math.cos(a), (R - 3) * Math.sin(a), z + RAIL + (RISE * i) / 5)); }
      if (q.d + n.d > 0) near += open(pts); else far += open(pts);
    });
    farRail.setAttribute("d", far); nearRail.setAttribute("d", near);
  }

  const L = register(stage, (dt) => {
    let m = first;
    for (const t of treads) if (stepS(t.a, dt)) m = true;
    if (m || first) draw();
    const go = m && !first; first = false;
    return go;
  });
  bag.add(L.unregister);

  const axis = P(0, 0, 0), up = axis[1] - P(0, 0, 1)[1];
  let act = -1;
  function aim(p) {
    act = -1;
    if (p) {
      const q = (p[0] - axis[0]) / (R * 0.8 * C.S), z = (axis[1] - p[1]) / up;
      if (Math.abs(q) < 1.5 && z > -24 && z < zOf(N - 1) + RAIL) {
        const t = Math.acos(clamp(q, -1, 1)), drop = (R * 0.8 * 0.5 * C.S * Math.sin(t)) / up;
        act = clamp(Math.round((z + drop - BASE) / RISE - 1), 0, N - 1);
        // the tread's own rest turn, brought round the short way
        let turn = (t * 180) / Math.PI - 45;
        while (turn - restAt(act) > 180) turn -= 360;
        while (turn - restAt(act) < -180) turn += 360;
        treads.forEach((tr) => { const m = tr.j - act, d = Math.abs(m); tr.a.t = turn + Math.sign(m) * (21 * d + fan * (1 - Math.exp(-d / 2))); });
      }
    }
    if (act < 0) treads.forEach((t) => { t.a.t = restAt(t.j); });
    treads.forEach((t) => t.el.sil.classList.toggle("hi", t.j === (act < 0 ? FAV : act)));
    read.textContent = act < 0 ? "rest" : `step ${act + 1}`;
    L.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw(); aim(null);
  return { set: (v) => { fan = v; }, destroy: bag.dispose };
}

hairline({
  name: "spiralstairs",
  means: "A spiral staircase round a pole: the step at the pointer's height turns to stand under it, and the other treads fan round from it.",
  rules: [1, 3, 5, 6],
  range: [0, 22, 40],
  tour: [[150, 190], [255, 130], [215, 235], null],
  mount,
});
