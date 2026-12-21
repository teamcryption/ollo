/**
 * Atrium office: an office building cut open at its corner, three floors of
 * desks wrapped in an L round a tall atrium, a zigzag stair climbing through
 * it past a tree, solar panels on the roof. The pointer picks a floor and the
 * storeys above it lift away, so the floor stands open, its edge bright; the
 * stair stretches to keep reaching. At rest the building is shut and the
 * middle floor is bright. The slider is how far the floors part.
 *
 * The pattern: one of a stack (riffle), picked on each floor's resting plane.
 */
const {
  Cam, circ, facing, fillet, fit, hull, mk, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const W = 112, A = 44, H = 25, FAV = 1, TH = 3;
const XA = 104, XB = 60, Y0 = 46, Y1 = 60;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let part = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-5, -5, 0], [W + 5, W + 5, -4], [W + 5, -5, 0], [-5, W + 5, 0], [0, 0, 3 * H + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const ell = (p, z0, z1) => {
    const s = solid(p), q = [[0, W, z1], [0, 0, z1], [W, 0, z1], [W, 0, z0], [W, A, z0], [A, A, z0], [A, W, z0], [0, W, z0]];
    put(s, {
      sil: poly(fillet(q.map((c) => P(...c)), [1, 3, 1, 1, 3, 2, 3, 1])),
      crease: open([[W - 1, 1, z1], [W - 1, A - 1, z1], [A - 1, A - 1, z1], [A - 1, W - 1, z1], [1, W - 1, z1]].map((c) => P(...c))),
    });
    return s;
  };

  box(g, -5, -5, W + 5, W + 5, -4, 0, 5, 1.4);
  const floors = [0, 1, 2, 3].map((k) => {
    const grp = mk("g", {}, g), z = k * H, f = { k, grp, up: tween(0), last: "" };
    f.edge = ell(grp, k ? z - TH : 0, k ? z : 1.5);
    if (k === 3) {
      // the roof: solar panels down one arm, a planted bed down the other
      for (const x of [52, 72, 92]) { line(grp, poly(fillet([[x, 8, z + 8], [x + 15, 8, z + 8], [x + 15, 32, z + 1], [x, 32, z + 1]].map((c) => P(...c)), [1, 1, 1, 1])), "sil"); line(grp, seg(P(x + 7.5, 8, z + 8), P(x + 7.5, 32, z + 1)) + seg(P(x, 20, z + 4.5), P(x + 15, 20, z + 4.5))); }
      box(grp, 8, 50, 34, 104, z, z + 4, 3, 1.2);
      for (const y of [60, 77, 94]) { const c = P(21, y, z + 11); line(grp, poly(circ(15, 40).map((q) => [c[0] + q.u, c[1] + q.v])), "sil"); }
      return f;
    }
    const z0 = k ? z : 1.5, zt = (k + 1) * H - TH;
    box(grp, 0, 0, 2, W, z0, zt, 0.6, 0.4);
    box(grp, 2, 0, W, 2, z0, zt, 0.6, 0.4);
    let d = "";
    for (let i = 0; i < 5; i++) { const t = 9 + i * 20.5; d += poly([[t, z0 + 6], [t + 15, z0 + 6], [t + 15, zt - 2], [t, zt - 2]].map(([a, h]) => P(a, 2, h))) + poly([[t, z0 + 6], [t + 15, z0 + 6], [t + 15, zt - 2], [t, zt - 2]].map(([a, h]) => P(2, a, h))); }
    line(grp, d);
    // desks with a screen each, along both arms
    for (const t of [[54, 84], [30, 70], [54, 84]][k]) {
      box(grp, t, 16, t + 20, 28, z0 + 7, z0 + 9); box(grp, t + 4, 19, t + 16, 20.6, z0 + 10, z0 + 18, 0.6, 0.4);
    }
    for (const t of [[58, 86], [56, 84], [58, 86]][k]) {
      box(grp, 16, t, 28, t + 20, z0 + 7, z0 + 9); box(grp, 19, t + 4, 20.6, t + 16, z0 + 10, z0 + 18, 0.6, 0.4);
    }
    for (const [x, y] of [[W - 4, A - 4], [A - 4, A - 4], [A - 4, W - 4]]) box(grp, x - 1.4, y - 1.4, x + 1.4, y + 1.4, z0, zt, 1.2, 0.5);
    return f;
  });

  // the stair: two flights and their landings, redrawn as the floors move
  const st = mk("g", {}, g), parts = [0, 1].map(() => ({ run: line(st, "", "sil"), steps: line(st, ""), land: solid(st), rail: line(st, "", "nf sil") }));
  function stair(z1, z2) {
    [[XA, 1.5, XB, z1], [XB, z1, XA, z2]].forEach(([xa, za, xb, zb], i) => {
      const s = parts[i], at = (t, y, h) => P(xa + (xb - xa) * t, y, za + (zb - za) * t + h);
      s.run.setAttribute("d", poly(hull([0, 1].flatMap((t) => [Y0, Y1].flatMap((y) => [at(t, y, 0), at(t, y, -2.4)])))));
      let d = "";
      for (let n = 1; n < 10; n++) d += seg(at(n / 10, Y0, 0), at(n / 10, Y1, 0));
      s.steps.setAttribute("d", d);
      let r = seg(at(0, Y1, 8), at(1, Y1, 8));
      for (const t of [0, 0.5, 1]) r += seg(at(t, Y1, 0), at(t, Y1, 8));
      s.rail.setAttribute("d", r);
      const [a, b] = i ? rings(XA, A, W, Y1, 1, 0.7) : rings(A + 4, A, XB, Y1, 1, 0.7);
      put(s.land, prism(P, front, a, b, zb - TH, zb));
    });
  }
  // a tree in the atrium
  const ring = (x, y, r, z) => ringAt(P, circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
  const body = (x, y, prof) => line(g, poly(hull(prof.flatMap(([r, z]) => ring(x, y, r, z)))), "sil");
  body(86, 88, [[11, 0], [11, 5]]); line(g, poly(ring(86, 88, 9.4, 5)));
  body(86, 88, [[1.2, 5], [1.2, 18]]);
  { const c = P(86, 88, 27), ball = (dx, dy, r) => circ(r, 44).map((q) => [c[0] + dx + q.u, c[1] + dy + q.v]); line(g, poly(hull(ball(0, 4, 16).concat(ball(0, -6, 14)))), "sil"); }

  let drawn = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    const u = floors.map((f) => { if (!tdone(f.up, now)) moving = true; return tval(f.up, now); });
    const key = u.map((v) => v.toFixed(2)).join();
    if (key !== drawn) {
      drawn = key;
      floors.forEach((f, k) => f.grp.setAttribute("transform", `translate(0 ${(P(0, 0, 0)[1] * -1 + P(0, 0, u[k])[1]).toFixed(2)})`));
      stair(H + u[1], 2 * H + u[2]);
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The topmost storey whose resting floor, or the room over it, is under the pointer. */
  function hit(p) {
    for (let k = 2; k >= 0; k--) for (const h of [2, 12]) {
      const [x, y] = unproj(C, p[0], p[1], k * H + h);
      if (x > -2 && y > -2 && x < W + 3 && y < W + 3 && (k === 0 || x < A || y < A)) return k;
    }
    return unproj(C, p[0], p[1], 3 * H).every((v) => v > -4 && v < W) ? 2 : -1;
  }
  let act = -2;
  function choose(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), on = a < 0 ? FAV : a;
    floors.forEach((f, k) => {
      tset(f.up, a >= 0 && k > a ? part : 0, now, Math.max(0, k - on - 1) * 60);
      f.edge.sil.classList.toggle("hi", k === on);
    });
    read.textContent = a < 0 ? "rest" : "floor " + a;
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { part = v; const a = act; act = -2; choose(a); }, destroy: bag.dispose };
}

hairline({
  name: "atriumoffice",
  means: "An office cut open round its atrium: the floor under the pointer opens as the storeys above lift, and the stair stretches.",
  rules: [1, 2, 4, 5],
  range: [10, 20, 26],
  tour: [[143, 178], [270, 160], [200, 270], null],
  mount,
});
