/**
 * Fish market: a stall under a scalloped, striped awning, its counter a
 * sloping bed of ice with ten fish in two rows, and a dial scale at the end.
 * The pointer lifts the fish off the ice, the nearest highest, each leaving
 * its hollow behind, and the dial turns to its weight. At rest the fish lie
 * uneven with one bright. The slider is how high they come up.
 *
 * The pattern: a falloff over a field (terrain), one spring per fish; fish are
 * picked on the bed's own fixed slope.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's camera and its few builders: boxes, rounds, turned pots, masses, marks on a wall or a top. */
function kit(svg, S, W, D, H, walls, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, walls ? H : 0], [W, -T, walls ? H : 0]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const cone = (p, x, y, r0, z0, r1, z1, cls = "sil") => line(p, poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), cls);
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const barD = (pts, r) => poly(hull(pts.flatMap((a) => ball(a, r))));
  const bar = (p, pts, r, cls = "sil") => line(p, barD(pts, r), cls);
  // a convex mass between world points, its corners rounded on screen
  const massD = (pts, r = 2) => { const h = hull(pts.map((q) => P(...q))); return poly(fillet(h, h.map(() => r), 4)); };
  const mass = (p, pts, r) => line(p, massD(pts, r), "sil");
  // a turned pot from its profile of [radius, height], mouth open
  const potD = (x, y, z, prof) => {
    const e = (r, h, a) => { const c = P(x, y, z + h), k = r * S; return [c[0] + k * Math.cos(a), c[1] + k * 0.5 * Math.sin(a)]; };
    const n = prof.length - 1, arc = (i, a, b) => Array.from({ length: 13 }, (_, j) => e(...prof[i], a + (b - a) * j / 12));
    const up = prof.slice(1, n).map(([r, h]) => e(r, h, 0)), dn = prof.slice(1, n).reverse().map(([r, h]) => e(r, h, Math.PI));
    return [poly([...arc(0, Math.PI, 0), ...up, ...arc(n, 0, -Math.PI), ...dn]), open(arc(n, 0, Math.PI))];
  };
  const pot = (p, x, y, z, prof) => { const d = potD(x, y, z, prof); return [line(p, d[0], "sil"), line(p, d[1])]; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, cyl, cone, bar, barD, massD, mass, potD, pot, fy, fx };
}
const X0 = 5, X1 = 86, YB = 34, YF = 82, ZB = 44, ZF = 23, FAV = 7;
const KG = [2.4, 1.8, 3.1, 1.2, 2.7, 4.2, 2.1, 3.6, 1.5, 2.9], LIE = [0.6, 2.6, 0, 1.6, 0.4, 1.4, 0, 4.6, 1.8, 0.2];
// one fish, head to the front, in the bed's plane: across u, along v
const HALF = [[0, 10], [2.4, 8.4], [4.1, 5], [4.6, 1], [3.8, -3], [2, -6], [1.3, -7.4], [4.2, -11], [2, -10.6], [0, -9.6]];
const FISH = HALF.concat(HALF.slice(1, -1).reverse().map(([u, v]) => [-u, v]));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, cyl, cone, mass } = kit(svg, 1.8, 112, 100, 88, false);
  let reach = value;
  const bedZ = (y) => lerp(ZB, ZF, (y - YB) / (YF - YB));

  // the back board and the posts
  box(g, 2, 2, 110, 6, 0, 70, 1, 0.6);
  for (const x of [4, 108]) cyl(g, x, 28, 1.6, 0, 76, 0);
  // the awning: a striped slope and its scalloped valance
  const AB = 2, AF = 44, AZ = 88, AL = 67, N = 8, aw = (k) => -3 + k * 118 / N;
  mass(g, [[-3, AB, AZ], [115, AB, AZ], [115, AF, AL], [-3, AF, AL], [115, AF, AL - 3], [115, AB, AZ - 3]], 2.5);
  for (let k = 1; k < N; k++) path(g, [[aw(k), AB, AZ], [aw(k), AF, AL]], "nf");
  for (let k = 0; k < N; k++) {
    const arc = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * i / 10; return P((aw(k) + aw(k + 1)) / 2 + 7.2 * Math.cos(a), AF, AL - 5 - 4.5 * Math.sin(a)); });
    line(g, poly([P(aw(k) + 0.2, AF, AL), P(aw(k + 1) - 0.2, AF, AL), ...arc]), "sil");
  }

  // the counter and its sloping bed of ice
  mass(g, [X0, X1].flatMap((x) => [[x, 30, 0], [x, 30, ZB], [x, YB, ZB], [x, YF + 2, ZF - 1], [x, YF + 2, 0]]), 2.5);
  path(g, [[X0 + 1, YF + 2, ZF - 3], [X1 - 1, YF + 2, ZF - 3]]);
  for (let x = 18; x < X1 - 4; x += 13.6) path(g, [[x, YF + 2, 2], [x, YF + 2, ZF - 5]]);
  line(g, poly(rrect(X0 + 2, YB, X1 - 2, YF, 2, 5).map((q) => P(q.u, q.v, bedZ(q.v)))), "");
  for (let i = 0; i < 34; i++) {
    const x = X0 + 5 + (i * 29.7) % (X1 - X0 - 11), y = YB + 3 + (i * 17.3) % (YF - YB - 6), a = i * 2.1;
    path(g, [[x, y], [x + 1.8 * Math.cos(a), y + 1.8 * Math.sin(a)], [x + 1.8, y + 1.2]].map(([u, v]) => [u, v, bedZ(v)]));
  }
  const fish = KG.map((kg, k) => {
    const x = X0 + 10 + (k % 5) * 15.2, y = YB + 12 + (k / 5 | 0) * 23.5, m = 0.82 + 0.05 * kg, grp = mk("g", {}, g);
    const at = (u, v, z) => P(x + u * m, y + v * m, bedZ(y + v * m) + z);
    const shape = (z) => { const q = FISH.map(([u, v]) => at(u, v, z)); return poly(fillet(q, q.map(() => 5), 3)); };
    line(grp, shape(0), "nf dash");
    return {
      x, y, kg, at, shape, rest: LIE[k], h: spring(LIE[k]), last: NaN,
      low: line(grp, "", ""), sil: line(grp, "", "sil"), gill: line(grp, ""), eye: mk("circle", { r: 1.3, class: "dot m" }, grp),
    };
  });

  // the scale at the end of the counter: body, dial, pan
  box(g, 89, 34, 110, 84, 0, 24, 1.6);
  for (const z of [8, 16]) path(g, [[91, 84, z], [108, 84, z]]);
  box(g, 91, 38, 108, 53, 24, 42, 2);
  const on = (a, r) => [99.5 + r * Math.cos(a), 53, 33 + r * Math.sin(a)];
  line(g, poly(circ(7, 28).map((q) => P(99.5 + q.u, 53, 33 + q.v))), "");
  for (let i = 0; i < 8; i++) path(g, [on(i * Math.PI / 4, 5.2), on(i * Math.PI / 4, 6.2)]);
  const hand = line(g, "", "nf sil"), turn = spring(3.6);
  cyl(g, 99.5, 45.5, 2, 42, 44, 0);
  cone(g, 99.5, 45.5, 7, 44, 11, 48);
  line(g, poly(ringAt(P, disc(99.5, 45.5, 9.6), 48)));

  const B = register(stage, (dt) => {
    let m = stepS(turn, dt);
    hand.setAttribute("d", seg(P(...on(0, 0)), P(...on(Math.PI / 2 - turn.x * 1.3, 5))));
    for (const f of fish) {
      if (stepS(f.h, dt)) m = true;
      if (f.h.x === f.last) continue;
      const h = (f.last = f.h.x) + 2.2, q = (u, v) => f.at(u, v, h);
      f.low.setAttribute("d", f.shape(h - 2.2));
      f.sil.setAttribute("d", f.shape(h));
      f.gill.setAttribute("d", open([q(-3.2, 5), q(-1.2, 3.9), q(1.2, 3.9), q(3.2, 5)]) + seg(q(0, 2), q(0, -6)) + seg(q(-2.2, -9.4), q(0, -7.4)) + seg(q(2.2, -9.4), q(0, -7.4)));
      const e = q(1.5, 6.9);
      f.eye.setAttribute("cx", e[0]); f.eye.setAttribute("cy", e[1]);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV, o = null;
    if (p) {
      // the pointer on the bed's slope, found by closing in on its height
      let y = 58;
      for (let i = 0; i < 12; i++) { o = unproj(C, p[0], p[1], bedZ(clamp(y, YB, YF))); y = (y + o[1]) / 2; }
      const d = (f) => Math.hypot(f.x - o[0], (f.y - o[1]) * 0.7);
      fish.forEach((f, k) => { if (d(f) < d(fish[act])) act = k; });
    }
    fish.forEach((f, k) => {
      const d = Math.hypot(f.x - fish[act].x, f.y - fish[act].y);
      f.h.t = p ? 2 + 17 * reach * Math.max(0.12, 1 - d / 46) : f.rest;
      f.sil.classList.toggle("hi", k === act);
    });
    turn.t = fish[act].kg;
    read.textContent = p ? fish[act].kg.toFixed(1) + " kg" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "fishmarket",
  means: "A fish market stall: the fish rise off the sloping ice toward the pointer and the dial turns to the weight.",
  rules: [1, 3, 5, 6],
  range: [0.5, 0.9, 1.2],
  tour: [[120, 170], [180, 200], [220, 230], null],
  mount,
});
