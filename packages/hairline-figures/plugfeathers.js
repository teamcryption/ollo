/**
 * Plug and feathers: a block of stone with a drilled hole on top, two
 * feathers (thin shims) standing in it and a plug wedged between them. The
 * pointer's height over the block is how far the plug is driven: it sinks
 * between the feathers, they splay apart, and a crack runs from the hole
 * across the top and down the front face. At rest the plug is half driven,
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring; the hit is a fixed band of
 * screen height taken from the rest pose.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, proj, rad, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
/** A rounded solid: a ring in the U-V plane at o, extruded ±h along W; the crease is on the face toward the viewer. */
function shape(P, o, U, V, W, [outer, inner], h) {
  const at = (ring, w) => ring.map((q) => P(...add(add(add(o, U, q.u), V, q.v), W, w)));
  const s = (W[0] + W[1]) * 0.61 + W[2] * 0.5 >= 0 ? 1 : -1;
  return { sil: poly(hull(at(outer, -h).concat(at(outer, h)))), crease: poly(at(inner, s * h)) };
}
const box = (a, b, r, i = 1.4) => [rrect(-a, -b, a, b, r), rrect(-a + i, -b + i, a - i, b - i, Math.max(0.3, r - i))];

const H = 30, BX = 40, BY = 24, PL = 64, FL = 24, D0 = 4, D1 = 48, REST = 16;
const CRACK = [[0, 6, H], [1.5, 13, H], [-1, 20, H], [0.6, BY, H], [2.4, BY, H - 9], [-0.8, BY, H - 18], [1.6, BY, H - 27]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-BX, -BY, H], [0, 0, H + PL - D0]], 200, 168);
  const P = proj(C), g = mk("g", {}, svg);
  put(solid(g), shape(P, [0, 0, H / 2], X, Y, Z, box(BX, BY, 5, 2), H / 2));
  mk("path", { class: "nf lo", d: poly(circ(6.5, 28).map((q) => P(q.u, q.v, H))) }, g);
  const crack = mk("path", { class: "nf lo" }, g);
  const fa = solid(g), plug = solid(g), fb = solid(g);
  plug.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function feather(el, s, d) {
    const a = rad(1.5 + d * 0.25), W = [s * Math.sin(a), 0, Math.cos(a)], U = [Math.cos(a), 0, -s * Math.sin(a)];
    put(el, shape(P, add([s * 4.6, 0, H], W, FL / 2), U, Y, W, box(1.5, 4.6, 1, 0.6), FL / 2));
  }
  function draw(d) {
    d = Math.round(d * 100) / 100;
    if (d === last) return;
    last = d;
    feather(fa, -1, d); feather(fb, 1, d);
    const vis = PL - d;
    put(plug, shape(P, [0, 0, H + vis / 2], X, Y, Z, box(3, 3.6, 1.2, 0.8), vis / 2));
    const n = clamp((d - 9) / (D1 - 9), 0, 1) * (CRACK.length - 1), k = Math.floor(n), f = n - k, pts = CRACK.slice(0, k + 1);
    if (k < CRACK.length - 1) pts.push(CRACK[k].map((v, j) => v + (CRACK[k + 1][j] - v) * f));
    crack.setAttribute("d", pts.length > 1 ? open(pts.map((p) => P(...p))) : "");
  }
  draw(sp.x);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const top = P(0, 0, H + PL)[1], mid = P(0, 0, H)[1], foot = P(0, 0, 0)[1], cx = P(0, 0, H)[0];
  function go(t) {
    sp.t = t === null ? REST : D0 + (D1 - D0) * t;
    read.textContent = t === null ? "rest" : Math.round(sp.t * 3) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => go(Math.abs(sx - cx) > 110 || sy < top - 30 || sy > foot + 40 ? null : clamp((sy - top) / (mid - top), 0, 1)),
    leave: () => go(null),
  }));
  bag.add(() => svg.replaceChildren());
  go(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "plugfeathers",
  means: "A plug between two feathers in a drilled stone: the pointer's height drives the plug down, the feathers splay and a crack runs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 52], [200, 110], [200, 164], null],
  mount,
});
