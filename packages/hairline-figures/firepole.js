/**
 * Fire pole: a station floor with a square hatch and the brass pole rising
 * through it, the two hatch doors hinged on opposite edges. The pointer's
 * height up the pole swings both doors open over it on a spring; the read-out
 * gives their angle. At rest the doors stand ajar, bright. The slider is how
 * far they may swing.
 *
 * The pattern: one part turned about its hinge (lever), mirrored.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid, rad,
} = HL;

const H = 24, POLE = 112, REST = 36, V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A rounded plate: corner o, in-plane edges a and b, thickness edge c. */
function slab(P, o, a, b, c, r = 2, ins = 1.2) {
  const la = Math.hypot(...a), lb = Math.hypot(...b), ua = a.map((x) => x / la), ub = b.map((x) => x / lb);
  const at = (ring, off) => ring.map((q) => P(...[0, 1, 2].map((j) => o[j] + ua[j] * q.u + ub[j] * q.v + off[j])));
  const rr = Math.min(r, la / 2, lb / 2), ring = rrect(0, 0, la, lb, rr, 4);
  const inner = rrect(ins, ins, la - ins, lb - ins, Math.max(0.3, rr - ins), 4);
  return { sil: poly(hull(at(ring, [0, 0, 0]).concat(at(ring, c)))), crease: poly(at(inner, dot3(c, V) > 0 ? c : [0, 0, 0])) };
}

function mount({ stage, svg, read }, value) {
  let max = value, p = -1;
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-50, -50, -6], [50, 50, -6], [50, -50, -6], [-50, 50, -6], [0, 0, POLE]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-50, -50, 50, 50, 8, 2);
  put(solid(g), prism(P, front, fr, fi, -6, 0));
  mk("path", { d: poly(ringAt(P, rrect(-H, -H, H, H, 3, 4), 0)), class: "nf lo" }, g);
  const far = solid(g);
  const disc = (r) => circ(r, 24);
  put(solid(g), prism(P, front, disc(2.6), disc(1.8), 0, POLE));
  put(solid(g), prism(P, front, disc(4.5), disc(3.4), POLE - 4, POLE));
  const near = solid(g);
  far.sil.classList.add("hi"); near.sil.classList.add("hi");

  const th = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const c = Math.cos(rad(t)), s = Math.sin(rad(t)), L = H - 1;
    put(far, slab(P, [-H, -H, 0], [c * L, 0, s * L], [0, 2 * H, 0], [-s * 2.5, 0, c * 2.5]));
    put(near, slab(P, [H, -H, 0], [-c * L, 0, s * L], [0, 2 * H, 0], [s * 2.5, 0, c * 2.5]));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, 0)[1] + 50, y1 = P(0, 0, POLE)[1], cx = P(0, 0, 0)[0];
  function open(t) {
    p = t;
    th.t = t < 0 ? REST : REST + (max - REST) * t;
    read.textContent = t < 0 ? "rest" : Math.round(th.t) + "°";
    B.wake();
  }
  open(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { if (Math.abs(sx - cx) > 95 || sy > y0 + 20) open(-1); else open(clamp((y0 - sy) / (y0 - y1), 0, 1)); },
    leave: () => open(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (p >= 0) open(p); }, destroy: bag.dispose };
}

hairline({
  name: "firepole",
  means: "A fire pole through a floor hatch: the pointer's height up the pole swings both hatch doors open over it.",
  rules: [1, 3, 5, 8],
  range: [70, 95, 120],
  tour: [[200, 200], [200, 124], [200, 60], null],
  mount,
});
