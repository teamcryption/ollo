/**
 * Robot waiter: a serving robot between two laid cafe tables, a screen face
 * with two eyes on its mast and three trays stacked down its front, each with
 * something on it. The pointer picks a tray by its height and a table by its
 * side: that tray slides out over the table, the others follow a little. At
 * rest the trays are pulled in unevenly, the middle one bright. The slider is
 * how far a tray slides.
 *
 * The pattern: one of many in a stack, on a discrete clock; the hit uses the
 * trays' resting heights on screen and the side of the mast.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, rounds, hulls, marks on a face or a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, a, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  // the rounded hull of any world points, and a ball or a bar with round ends
  const sh = (w, r = 1.6) => { const h = hull(w.map((q) => P(...q))); return poly(fillet(h, h.map(() => r), 3)); };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  return { P, g, line, disc, boxD, box, cyl, sh, ball, pill };
}

const TZ = [17, 33, 49], TR = 13, REST = [5, -8, 3], FAV = 1, AT = 42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value, act = null;
  const { P, g, line, disc, box, cyl, sh, pill } = kit(svg, 2.0,
    [[-20, 62, -5], [62, -20, -5], [62, 62, -5], [-12, -12, 92]], 167);
  // the floor: one rounded L, its inner corner cut back towards us
  const F = [[-20, -20], [64, -20], [64, 26], [26, 64], [-20, 64]], floor = (z, d) => fillet(F.map(([x, y]) => [x + (x > 0 ? -d : d), y + (y > 0 ? -d : d)]), [8, 8, 10, 10, 8], 8).map(([x, y]) => P(x, y, z));
  line(g, poly(hull(floor(-5, 0).concat(floor(0, 0)))), "sil");
  const rim = floor(0, 1.4), n = rim.length;
  line(g, open(rim.slice(Math.round(n * 0.3), Math.round(n * 0.95))));

  // the robot: a round base on wheels, a mast behind the trays, a screen for a face
  cyl(g, 0, 0, 15, 2, 11, 1.4);
  line(g, open(circ(15, 60).slice(0, 30).map((q) => [q.u * 0.7071 - q.v * 0.7071, q.u * 0.7071 + q.v * 0.7071]).filter(([x, y]) => x + y > 3).map(([x, y]) => P(x, y, 5))));
  box(g, -14, -14, -6, -6, 9, 74, 3, 1);
  const head = mk("g", {});
  const tilt = (y, z) => { const a = 0.7071; return P(-5 + y * a, -5 - y * a, z); };
  const face = (w, h, r, d) => fillet([[-w, 70], [w, 70], [w, 70 + h], [-w, 70 + h]], [r, r, r, r], 6).map(([y, z]) => { const p = tilt(y, z); const q = P(-d, -d, 0), o = P(0, 0, 0); return [p[0] + q[0] - o[0], p[1] + q[1] - o[1]]; });
  line(head, poly(hull(face(14, 21, 7, 0).concat(face(14, 21, 7, 8)))), "sil");
  const scr = fillet([[-11, 73], [11, 73], [11, 88], [-11, 88]], [5, 5, 5, 5], 6).map(([y, z]) => tilt(y, z));
  line(head, poly(scr), "nf");
  for (const y of [-4.6, 4.6]) line(head, poly(circ(1.9, 16).map((q) => tilt(y + q.u, 81.5 + q.v * 1.35))), "nf sil");
  line(head, open([-3, -1.5, 0, 1.5, 3].map((y) => tilt(y, 76.6 + y * y * 0.12))), "nf");

  // the two tables: a round top on a post, a cup on its saucer, and a stool
  for (const [x, y] of [[AT + 3, 0], [0, AT + 3]]) {
    const ax = x ? 1 : 0, p = mk("g", {}, g);
    cyl(p, x, y, 8, 0, 1.6, 0.8);
    cyl(p, x, y, 1.8, 1.6, 12, 0.5);
    cyl(p, x, y, 16, 12, 14.4, 1.2);
    line(p, poly(disc(x + (ax ? 5 : -8), y + (ax ? -8 : 5), 4).map((q) => P(q.u, q.v, 14.6))));
    cyl(p, x + (ax ? 5 : -8), y + (ax ? -8 : 5), 2.2, 14.6, 18, 0.5);
    
  }

  for (const [r, z0, z1] of [[5, 0, 1.2], [1.4, 1.2, 10], [7.5, 10, 13]]) cyl(g, 34, 34, r, z0, z1, r * 0.14);

  // the trays, low to high, each a group that slides along the floor's axes
  const trays = TZ.map((z, k) => {
    const rail = line(g, "", "sil"), grp = mk("g", {}, g);
    const plate = cyl(grp, 0, 0, TR, z, z + 2.4, 1.2), t = z + 2.4;
    if (k === 0) { // a layer cake with a slice's cut
      cyl(grp, 0, 0, 7.5, t, t + 6, 0.9);
      line(grp, seg(P(0, 0, t + 6), P(7.5, 0, t + 6)) + seg(P(0, 0, t + 6), P(0, 7.5, t + 6)));
    } else if (k === 1) { // two glasses
      for (const [a, b] of [[4, -5], [-5, 4], [4, 4]]) { cyl(grp, a, b, 2.8, t, t + 8, 0.6); }
    } else { // a covered plate
      const dome = circ(8.5, 40).map((q) => P(q.u, q.v, t)), up = [];
      for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI, c = P(0, 0, t + 1); up.push([c[0] - 8.5 * 2 * Math.cos(a), c[1] - 7.4 * 2 * Math.sin(a)]); }
      line(grp, poly(hull(dome.concat(up))), "sil");
      line(grp, pill([0, 0, t + 10], [0, 0, t + 11], 1.3), "sil");
    }
    return { k, z, rail, grp, sil: plate.sil, s: tween(REST[k]), last: NaN };
  });
  g.append(head);

  const O = P(0, 0, 0);
  function draw(t, s) {
    if (s === t.last) return;
    t.last = s;
    // s > 0 slides along x to the right-hand table, s < 0 along y to the left-hand one
    const q = s > 0 ? P(s, 0, 0) : P(0, -s, 0), w = 3, e = Math.abs(s);
    t.grp.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
    const at = (a, b, z) => (s > 0 ? [a, b, z] : [b, a, z]);
    t.rail.setAttribute("d", sh([at(-4, -w, t.z - 2), at(-4, w, t.z - 2), at(e, -w, t.z - 2), at(e, w, t.z - 2), at(-4, -w, t.z), at(-4, w, t.z), at(e, w, t.z), at(e, -w, t.z)], 1));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of trays) { draw(t, tval(t.s, now)); if (!tdone(t.s, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the tray whose resting height is nearest the pointer, and the side it is on
  const cy = TZ.map((z) => P(0, 0, z + 3)[1]), cx = O[0];
  function setActive(key) {
    if (key === act) return;
    act = key;
    const now = performance.now(), a = key ? Math.abs(key) - 1 : -1, dir = Math.sign(key || 1);
    for (const t of trays) {
      const d = Math.abs(t.k - a);
      tset(t.s, a < 0 ? REST[t.k] : dir * far * [1, 0.45, 0.16][d], now, a < 0 ? 0 : d * 60);
      t.sil.classList.toggle("hi", t.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(far * 2) + " cm";
    B.wake();
  }
  setActive(0);
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      const slope = Math.abs(x - cx) * 0.5, v = cy.map((c) => Math.abs(y - slope - c)), k = v.indexOf(Math.min(...v));
      setActive(Math.abs(x - cx) > 165 || y < 12 || y > 312 ? 0 : (x < cx ? -1 : 1) * (k + 1));
    },
    leave: () => setActive(0),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; const a = act; act = null; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "robotwaiter",
  means: "A serving robot between two cafe tables: the tray under the pointer slides out over the table on that side.",
  rules: [1, 2, 3, 5],
  range: [26, 38, 42],
  tour: [[217, 153], [122, 222], [235, 120], null],
  mount,
});
