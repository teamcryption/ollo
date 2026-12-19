/**
 * Micromanipulator: three stacked slide stages on a base plate, each with its
 * drive knob, a column carrying an angled pipette holder, and the glass
 * needle in its tip. The nearer the pointer comes to the needle's tip, the
 * further the needle advances along its own axis, on a spring. At rest the
 * needle sits back in the holder and the top knob is bright. The slider is
 * the reach.
 *
 * The pattern: a continuous answer on a spring; the hit is the screen distance
 * to the needle's resting tip, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const O = [4, 0, 50], DIR = [0.84, 0.29, -0.46], HL_LEN = 34, NL = 22, REST = 3, MAXA = 18;
const cyl = (cx, cy, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
const along = (s) => O.map((o, j) => o + DIR[j] * s);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 110 * value;
  const C = Cam(45, 0.5, 3.0);
  const P = proj(fit(C, [[-24, -20, 0], [24, 20, 0], [24, -20, 0], [-24, 20, 0], [-10, 0, 66], along(HL_LEN + NL + MAXA)], 200, 166) || C);
  const front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, z0, z1) => { const [a, b] = rings(x0, y0, x1, y1, r, 1.2); const s = solid(g); put(s, prism(P, front, a, b, z0, z1)); return s; };

  /** A round bar from a to b, radius ra at a and rb at b, as screen points of its two end rings. */
  function bar(a, b, ra, rb) {
    const d = b.map((x, j) => x - a[j]), n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = [e[1], -e[0], 0];
    const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
    const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const ring = (c, r) => Array.from({ length: 20 }, (_, i) => {
      const t = (i / 20) * Math.PI * 2;
      return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    return [ring(a, ra), ring(b, Math.max(rb, 0.01))];
  }
  function knob(a, b, r) {
    const [ra, rb] = bar(a, b, r, r), s = solid(g);
    s.sil.setAttribute("d", poly(hull(ra.concat(rb))));
    s.cr.setAttribute("class", "nf lo");
    s.cr.setAttribute("d", poly(rb));
    return s;
  }

  box(-24, -20, 24, 20, 6, 0, 5);
  box(-18, -12, 18, 12, 4, 5, 14);
  knob([0, 12, 9.5], [0, 19, 9.5], 3.2);
  box(-14, -14, 14, 14, 4, 14, 23);
  knob([14, 0, 18.5], [21, 0, 18.5], 3.2);
  box(-12, -8, 4, 8, 4, 23, 58);
  const top = solid(g);
  put(top, prism(P, front, cyl(-4, 0, 4, 24), cyl(-4, 0, 2.8, 24), 58, 64));
  // the holder, then the needle in it
  const holder = solid(g);
  const [h0, h1] = bar(along(-2), along(HL_LEN), 3.4, 3.4);
  holder.sil.setAttribute("d", poly(hull(h0.concat(h1))));
  holder.cr.setAttribute("class", "nf lo");
  holder.cr.setAttribute("d", poly(h1));
  const needle = mk("path", { class: "sil" }, g);

  const A = spring(REST);
  let last = NaN;
  function draw() {
    const a = Math.round(A.x * 10) / 10;
    if (a === last) return;
    last = a;
    const s0 = HL_LEN - 6 + a, [n0, n1] = bar(along(s0), along(s0 + NL + 6), 1.7, 0.05);
    needle.setAttribute("d", poly(hull(n0.concat(n1))));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(A, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = -1;
    if (p) {
      const c = P(...along(HL_LEN + NL + REST)), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < reach) t = clamp(1 - d / reach, 0, 1);
    }
    A.t = t < 0 ? REST : REST + (MAXA - REST) * Math.min(1, t * 1.3);
    needle.classList.toggle("hi", t >= 0);
    top.sil.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : Math.round(Math.min(1, t * 1.3) * 450) + " µm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = 110 * v; }, destroy: bag.dispose };
}

hairline({
  name: "micromanipulator",
  means: "A micromanipulator on stacked stages: its glass needle advances along its axis as the pointer nears the tip.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.4],
  tour: [[280, 258], [250, 225], [293, 283], null],
  mount,
});
