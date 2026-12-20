/**
 * Film set: a half-built set wall, one side papered with a window, the other
 * still bare studs, so the props holding it up from behind show through. An
 * armchair and a lamp stand before it, a spotlight and a folding chair at the
 * side, and a camera on its dolly waits at the far end of the track. The
 * pointer is how far the dolly tracks in. At rest it stands well back, the
 * camera bright. The slider is how close it may come.
 *
 * The pattern: one continuous value, a spring drawn by the pointer; the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, rrect, seg, spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's slab, its two back walls when H is given, and the few builders. X(x), Y(y), Z(z) are the flat planes. */
function kit(svg, S, W, D, H, top = H, T = 4) {
  const C = Cam(45, 0.5, S), t = H ? T : 0;
  fit(C, [[-t, D, -4], [W, -t, -4], [W, D, -4], [-t, -t, top], [-t, D, H], [W, -t, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, pts, r = 2) => poly(fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 5));
  const path = (M, ...pts) => open(pts.map((q) => M(q[0], q[1])));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round bar between two world points
  const rod = (p, a, b, r = 0.8, cls = "sil") => line(p, poly(hull([a, b].flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((k) => [c[0] + k.u, c[1] + k.v]); }))), cls);
  box(g, -t, -t, W, D, -4, 0, 3, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  // the pointer on an upright plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  // slides a group by a world offset
  const move = (el, x, y, z) => { const q = P(x, y, z); el.setAttribute("transform", `translate(${r2(q[0] - o[0])} ${r2(q[1] - o[1])})`); };
  return { C, P, g, X, Y, line, rect, oval, path, box, cyl, shape, rod, move };
}

const BACK = 99, WY = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, X, Y, line, rect, oval, path, box, cyl, shape, rod, move } = kit(svg, 1.74, 118, 120, 0, 66);
  let reach = value, over = null;

  // the props behind the open studs, weighted at the foot
  for (const x of [72, 98]) { rod(g, [x, 3, 1], [x, WY - 2, 48]); rod(g, [x, 3, 1], [x, WY - 2, 1.4]); box(g, x - 5, 1, x + 5, 7, 1.6, 6, 1.6); }
  // the bare studs, then the finished flat
  box(g, 58, WY - 3, 106, WY, 0, 3, 0.8, 0.5);
  for (const x of [70, 86, 103]) box(g, x, WY - 3, x + 3, WY, 3, 61, 0.8, 0);
  rod(g, [73, WY - 1, 5], [86, WY - 1, 30], 0.9); box(g, 58, WY - 3, 106, WY, 30, 33, 0.8, 0.5);
  box(g, 58, WY - 3, 106, WY, 61, 64, 0.8, 0.5);
  box(g, 4, WY - 4, 62, WY, 0, 66, 1.2, 0.9);
  const F = Y(WY);
  line(g, path(F, [5, 18], [61, 18]) + path(F, [5, 20.5], [61, 20.5]));
  for (const x of [9, 15, 49, 55]) line(g, path(F, [x, 22], [x, 64]));
  line(g, rect(F, 20, 27, 44, 58, 1), "sil");
  line(g, rect(F, 22, 29, 42, 56, 0.6) + path(F, [32, 29], [32, 56]) + path(F, [22, 43], [42, 43]));
  line(g, poly([[17, 61], [17, 24], [24, 26], [26, 42], [31, 61]].map((q) => F(...q))), "");
  line(g, poly([[47, 61], [47, 24], [40, 26], [38, 42], [33, 61]].map((q) => F(...q))), "");
  rod(g, [14, WY + 1.5, 61], [50, WY + 1.5, 61], 0.8);

  // the set dressing: a standard lamp and an armchair that looks at the camera
  cyl(g, 10, 34, 5, 0, 1.6); cyl(g, 10, 34, 0.8, 1.6, 34, 0);
  const a = (r, z) => disc(10, 34, r).map((q) => P(q.u, q.v, z));
  line(g, poly(hull([...a(7.5, 33), ...a(4.4, 45)])), "sil"); line(g, poly(a(4.4, 45)));
  box(g, 26, 28, 52, 34, 0, 27, 3.4, 1.4); box(g, 31, 34, 47, 46, 3, 12, 2.4, 1.2);
  box(g, 25, 31, 31, 47, 0, 17, 2.8, 1.2); box(g, 47, 31, 53, 47, 0, 17, 2.8, 1.2);

  // the track: sleepers, then two rails
  for (let y = 58; y <= 112; y += 9.6) box(g, 29, y - 1.4, 59, y + 1.4, 0, 1, 0.8, 0);
  box(g, 33, 54, 35, 117, 1, 2.6, 0.8, 0); box(g, 53, 54, 55, 117, 1, 2.6, 0.8, 0);

  // the spotlight on its stand, tipped at the chair
  for (const q of [[92, 34], [110, 40], [98, 52]]) rod(g, [100, 42, 14], [...q, 0.6], 0.7);
  rod(g, [100, 42, 8], [100, 42, 50], 0.9);
  // its head: a can with ribs, barn doors round the far end
  const N = [-0.8, -0.4, -0.45], U = [0.447, -0.894, 0], V = [-0.402, -0.201, 0.893];
  const at = (d, a, b) => P(...[100, 42, 55].map((c, i) => c + N[i] * d + U[i] * a + V[i] * b));
  const ring = (d, r) => circ(r, 28).map((q) => at(d, q.u, q.v));
  for (const k of [1, -1]) line(g, shape((u, v) => [u, v], [at(8, -6, k * 7), at(8, 6, k * 7), at(15, 9, k * 13), at(15, -9, k * 13)], 1), "sil");
  rod(g, [93, 45, 52], [107, 39, 52], 1);
  line(g, poly(hull([...ring(-9, 5.4), ...ring(-4, 7.4), ...ring(8, 8.2)])), "sil");
  line(g, poly(ring(-9, 5.4))); line(g, poly(ring(-9, 1.6)));
  // the folding chair, its back to us
  rod(g, [92, 84, 0.8], [108, 84, 17], 0.8); rod(g, [108, 84, 0.8], [92, 84, 17], 0.8);
  box(g, 91, 84, 109, 98, 17, 19, 1.4, 0.8);
  rod(g, [92, 98, 0.8], [108, 98, 17], 0.8); rod(g, [108, 98, 0.8], [92, 98, 17], 0.8);
  for (const x of [91, 109]) rod(g, [x, 98, 17], [x, 98, 41], 0.8);
  box(g, 90, 97, 110, 99, 30, 40, 0.8, 0.6);

  // the dolly, drawn round y = 0 and slid along the rails
  const d = mk("g", {}, g);
  for (const [x, y] of [[34, -8], [54, -8], [34, 8], [54, 8]]) { rod(d, [x - 1, y, 5], [x + 1, y, 5], 2.6); }
  box(d, 31, -13, 57, 13, 5.4, 8.4, 2.2, 1);
  for (const x of [54, 34]) { line(d, oval(X(x + 1.2), 8, 5, 2.8), "sil"); }
  for (const q of [[36, -8], [52, -8], [44, 9]]) rod(d, [44, 0, 26], [...q, 8.8], 0.9);
  cyl(d, 44, 0, 3.4, 25, 29);
  const cam = box(d, 39, -9, 49, 9, 29, 41, 1.6, 0.9);
  box(d, 40.6, -15, 47.4, -9, 31.5, 38.5, 1.2, 0);
  cam.g.before(d.lastChild);
  line(d, rect(X(49), -6, 31.5, 3, 38, 0.8) + oval(X(49), 6, 35, 1.4));
  // the film magazine: two round drums on top
  const drum = (y) => { line(d, poly(hull([...circ(6.4, 28).flatMap((q) => [P(41.5, y + q.u, 47 + q.v), P(46.5, y + q.u, 47 + q.v)])])), "sil"); line(d, oval(X(46.5), y, 47, 5.2) + oval(X(46.5), y, 47, 1.4)); };
  drum(-6); drum(6.2);
  box(d, 42, 9, 46, 13, 35, 39, 1, 0.6);

  const y = spring(BACK);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(y, dt);
    if (y.x !== last) { last = y.x; move(d, 0, last, 0); }
    return m;
  });
  bag.add(B.unregister);
  cam.sil.classList.add("hi");
  function aim(p) {
    over = p;
    y.t = p ? clamp(unproj(C, p[0], p[1], 0)[1], BACK - reach, BACK + 2) : BACK;
    read.textContent = p ? ((y.t - 40) / 12).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "filmset",
  means: "A half-built film set: the camera rolls along its dolly track toward the armchair as the pointer moves in.",
  rules: [1, 3, 5, 8],
  range: [16, 34, 37],
  tour: [[150, 218], [174, 205], [182, 201], null],
  mount,
});
