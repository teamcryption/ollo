/**
 * Supermarket aisle: a grocery cut open at two walls. Five glass-fronted
 * fridges stand along the back, a stocked gondola runs down the middle and
 * the till waits in front with its belt. The pointer walks along the
 * fridges: the door nearest it swings wide and the ones beside it less, so
 * the bottles and cartons inside come into view. At rest one door is open,
 * bright, and its neighbour is ajar. The read-out is how many doors are
 * open. The slider is how far the swing spreads.
 *
 * The pattern: a falloff along one row (a spring per door); the hit is on the
 * fridges' front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** Camera and builders: a box, marks on either face or on a top, and a car driving along +y. */
function kit(svg, S, pts) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { C, P, g, line, box, fy, fx, top };
}

const W = 124, D = 104, H = 58, T = 4, N = 5, X0 = 18, DW = 20.4, FD = 17, FH = 45, OPEN = 100, REST = [8, 46, 92, 18, 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { C, P, g, line, box, fy, fx, top } = kit(svg, 1.8, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]]);
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  // the two walls, one L in plan
  line(g, poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2), 3)), "sil");
  line(g, open(fillet([P(W - 1, -0.9, H), P(-0.9, -0.9, H), P(-0.9, D - 1, H)], [0, 2, 0], 3)));

  // the left wall: a stepped greengrocer's rack, its crates full of round fruit
  box(g, 0, 30, 7, 96, 0, 34, 1.2);
  for (const [x, z] of [[14, 22], [21, 11]]) box(g, 0, 30, x, 96, 0, z, 1.2);
  for (const [x, z] of [[3.5, 34], [10.5, 22], [17.5, 11]]) for (let y = 35; y < 94; y += 8) {
    line(g, poly(circ(3, 16).map((q) => { const p = P(x, y, z + 2.2); return [p[0] + q.u * 1.8, p[1] + q.v * 1.8]; })), Math.round(y / 8) % 3 ? "" : "lo");
  }
  line(g, fx(0, 36, 43, 90, 53, 1.4) + seg(P(0, 54, 43), P(0, 54, 53)) + seg(P(0, 72, 43), P(0, 72, 53)));

  // the fridge wall: carcass, the five mouths with their shelves, a fascia over them
  box(g, X0 - 2, 0, X0 + N * DW + 2, FD, 0, FH + 7, 1.4);
  line(g, seg(P(X0 - 1, FD, FH + 1), P(X0 + N * DW + 1, FD, FH + 1)));
  const bottle = (x, z) => [[-1.7, 0], [1.7, 0], [1.7, 5], [0.7, 6.6], [0.7, 8.8], [-0.7, 8.8], [-0.7, 6.6], [-1.7, 5]].map(([u, v]) => P(x + u, FD, z + v));
  for (let i = 0; i < N; i++) {
    const x = X0 + i * DW;
    line(g, fy(FD, x + 0.7, 4, x + DW - 0.7, FH), "");
    let d = "";
    for (const z of [17, 30]) d += seg(P(x + 1, FD, z), P(x + DW - 1, FD, z));
    for (let k = 0; k < 4; k++) {
      d += poly(bottle(x + 3.6 + k * 4.4, i % 2 ? 4.6 : 30.6));
      if (k < 3) d += fy(FD, x + 2.4 + k * 5.5, 17.6, x + 6.8 + k * 5.5, 25 - (k + i) % 2 * 2, 0.5) + fy(FD, x + 2.4 + k * 5.5, i % 2 ? 30.6 : 4.6, x + 6.8 + k * 5.5, i % 2 ? 39 : 12.5, 0.5);
    }
    line(g, d);
  }
  // the doors, each hinged at its left edge, painted left to right
  const doors = REST.map((a, i) => ({ x: X0 + i * DW + 0.7, sil: line(g, "", "sil"), cr: line(g, ""), a: spring(a), last: NaN }));
  function draw(m, a) {
    if (a === m.last) return;
    m.last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), w = DW - 1.4, at = (u, z) => P(m.x + u * c, FD + 0.4 + u * s, z);
    const pane = (u0, z0, u1, z1, r) => poly(rrect(u0, z0, u1, z1, r, 3).map((q) => at(q.u, q.v)));
    m.sil.setAttribute("d", pane(0, 4, w, FH, 1.2));
    m.cr.setAttribute("d", pane(2.2, 6.5, w - 2.2, FH - 2.5, 1) + seg(at(w - 1.1, 18), at(w - 1.1, 31)) + seg(at(5, 30), at(10, 38)) + seg(at(5, 24), at(13, 37)));
  }

  // the gondola: a spine between two stocked shelves, an end cap
  box(g, 44, 50, 112, 66, 0, 5, 1.4);
  box(g, 46, 56, 110, 60, 5, 27, 1);
  line(g, seg(P(47, 60, 16), P(109, 60, 16)));
  for (const [z, n, w, h] of [[5, 7, 7, 7.4], [16, 9, 5, 8]]) {
    if (z > 5) box(g, 45, 60, 111, 65, z - 1.2, z, 0.8, 0.5);
    for (let k = 0; k < n; k++) { const x = 47.5 + k * (62 / n); box(g, x, 60.6, x + w, 64, z, z + h - (k % 3) * 1.2, 0.8, 0.5); }
  }

  // the till: counter, belt, screen on its stalk, and the bagging shelf
  box(g, 52, 82, 98, 95, 0, 14, 1.8);
  line(g, top(14, 68, 84.4, 95.5, 92.6, 1.2) + seg(P(54, 95, 4), P(96, 95, 4)) + [72, 77, 82, 87, 92].map((x) => seg(P(x, 84.4, 14), P(x, 92.6, 14))).join(""));
  box(g, 74, 86.5, 79, 91, 14, 20, 0.8, 0.6);
  box(g, 84, 86, 91, 91, 14, 17.5, 0.8, 0.6);
  line(g, seg(P(60, 86, 14), P(60, 86, 22)), "nf sil");
  box(g, 59, 81.5, 61.4, 90.5, 20, 28, 0.8, 0.5);
  line(g, fx(61.4, 82.8, 21.4, 89.2, 26.8, 0.5));

  const B = register(stage, (dt) => {
    let m = false;
    for (const q of doors) { if (stepS(q.a, dt)) m = true; draw(q, q.a.x); }
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function aim(p) {
    at = p;
    // the world x under the pointer on the fridges' front plane, y = FD
    const u = p && clamp(((p[0] - C.ox) / C.S / Math.SQRT1_2 + FD - X0) / DW - 0.5, 0, N - 1);
    let n = 0;
    doors.forEach((m, i) => {
      m.a.t = p ? OPEN * Math.max(0.03, 1 - Math.max(0, Math.abs(i - u) - 0.5) / reach) : REST[i];
      if (m.a.t > 25) n++;
      m.sil.classList.toggle("hi", i === (p ? Math.round(u) : 2));
    });
    read.textContent = p ? n + (n === 1 ? " door" : " doors") : "rest";
    B.wake();
  }
  aim(null);
  doors.forEach((m) => draw(m, m.a.x));
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (at) aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "supermarket",
  means: "A supermarket cut open: the fridge door nearest the pointer swings wide, and the doors beside it open less.",
  rules: [1, 3, 5, 8],
  range: [0.8, 2.4, 4],
  tour: [[200, 120], [270, 150], [330, 180], null],
  mount,
});
