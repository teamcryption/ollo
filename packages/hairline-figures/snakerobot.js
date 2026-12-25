/**
 * Snake robot: a length of pipe cut open along its side, resting on two
 * saddles, and a four-segment crawler robot on tracks inside it, its lamp on
 * the head throwing a spot on the pipe floor ahead. The pointer is where the
 * inspection should go: the crawler drives along the pipe to it, on a spring.
 * At rest it waits mid-pipe, its lamp bright. The slider is how quickly it
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim along one axis; the hit is on the pipe
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -70, X1 = 70, R = 22, RI = 19.5, ZC = R + 4, ZF = ZC - RI, A0 = 90, A1 = 300;
const SEGN = 4, PITCH = 14, HMIN = X0 + 52, HMAX = X1 - 10, REST = 14;
const arc = (x, r, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((a0 + (a1 - a0) * i / n) * Math.PI) / 180;
  return [x, r * Math.cos(a), ZC + r * Math.sin(a)];
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, -R, ZC + R], [X1, R, 0], [X0, R, 0], [X1, -R, ZC + R], [X0, -R, 0], [X1, R, ZC]], 200, 166);
  const P = proj(C), front = facing(C);
  const pp = (pts) => pts.map((p) => P(...p));
  const g = mk("g", {}, svg);
  // two saddles under the pipe
  for (const sx of [-42, 42]) { const [o, i] = rings(sx - 6, -15, sx + 6, 15, 2.5, 0.8); put(solid(g), prism(P, front, o, i, 0, 7)); }
  // the pipe, cut open on the near side: its hull, the inner bore at the far end, the near end face, the cut edges
  const outer0 = arc(X0, R, A0, A1), outer1 = arc(X1, R, A0, A1);
  mk("path", { class: "sil", d: poly(hull(pp(outer0.concat(outer1)))) }, g);
  const inner0 = arc(X0, RI, A0, A1), inner1 = arc(X1, RI, A0, A1);
  const edge = (a, r) => { const q = arc(0, r, a, a, 1)[0]; return seg(P(X0, q[1], q[2]), P(X1, q[1], q[2])); };
  mk("path", {
    class: "nf lo",
    d: open(pp(inner0)) + edge(A0, RI) + edge(A1, RI) + edge(A1, R)
      + open(pp(arc(-28, R, 90, 156)))
      + open(pp(arc(28, R, 90, 156))),
  }, g);
  mk("path", { class: "nf", d: poly(pp(inner1.slice().reverse().concat(outer1))) }, g);

  // the crawler: segments far to near, each a far track, a body and a near track
  const segs = [];
  for (let i = SEGN - 1; i >= 0; i--) segs.push({ i, t0: solid(g), b: solid(g), t1: solid(g) });
  const links = mk("path", { class: "nf lo" }, g);
  const lamp = mk("path", { class: "nf hi" }, g), spot = mk("path", { class: "nf dash" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(hx) {
    if (hx === last) return;
    last = hx;
    let L = "";
    for (const s of segs) {
      const x = hx - s.i * PITCH, w = s.i === 0 ? 7 : 5.5;
      let [o, n] = rings(x - 6.5, -8, x + 6.5, -5.5, 1.2, 0.5); put(s.t0, prism(P, front, o, n, ZF + 1.3, ZF + 5));
      [o, n] = rings(x - 6, -5.5, x + w, 5.5, 3, 1); put(s.b, prism(P, front, o, n, ZF + 2.5, ZF + (s.i === 0 ? 12 : 10)));
      [o, n] = rings(x - 6.5, 5.5, x + 6.5, 8, 1.2, 0.5); put(s.t1, prism(P, front, o, n, ZF + 1.3, ZF + 5));
      if (s.i > 0) L += seg(P(x + 5.5, 0, ZF + 6), P(x + PITCH - 6, 0, ZF + 6));
    }
    links.setAttribute("d", L);
    const lx = hx + 7.1;
    lamp.setAttribute("d", poly(Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return P(lx, 3.2 * Math.cos(a), ZF + 7.5 + 3.2 * Math.sin(a)); })));
    spot.setAttribute("d", poly(circ(5, 24).map((q) => P(clamp(hx + 20, X0, X1 - 4) + q.u * 0.8, q.v, ZF + 0.6))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(x) {
    sp.t = x == null ? REST : clamp(x, HMIN, HMAX);
    read.textContent = x == null ? "rest" : ((sp.t - X0) / 4).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZF); aim(Math.abs(y) < R + 12 && x > X0 - 10 && x < X1 + 10 ? x : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "snakerobot",
  means: "A pipe cut open with a crawler robot inside: it drives along the pipe to where the pointer is, its lamp lighting the floor ahead.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 180], [264, 229], [300, 250], null],
  mount,
});
