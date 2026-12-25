/**
 * Bridal shop: a two-wall salon with a ball gown on a round podium in front of
 * an arched triple mirror, and two slimmer gowns on turntables of their own.
 * The podium turns as the pointer crosses the salon, veil, train and bow
 * with it; the side gowns follow less. At rest the veil trails to the right, the
 * ball gown bright. The slider is how far a full crossing turns them.
 *
 * The pattern: a continuous turn from the pointer's x on screen, one spring
 * per gown; nothing that moves is hit-tested.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const path = (M, pts) => open(pts.map((q) => M(q[0], q[1])));
  const ring = (x, y, r, z) => circ(r, 40).map((q) => P(x + q.u, y + q.v, z));
  // a solid of revolution, convex: the hull of its rings [r, z]
  const turn = (x, y, prof) => poly(hull(prof.flatMap(([r, z]) => ring(x, y, r, z))));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p), at = (q) => circ(q, 56).map((e) => ({ ...e, u: e.u + x, v: e.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, path, ring, turn, box, cyl };
}

/** One spring per part; aimAt(p, reach) gives the chosen part and every target, from resting places only. */
function field({ stage, svg, read, value, parts, fav, unit, aimAt }) {
  const bag = disposer();
  let reach = value, last = null;
  for (const q of parts) q.s = spring(q.rest);
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      if (stepS(q.s, dt)) m = true;
      if (q.s.x !== q.was) q.draw((q.was = q.s.x));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const w = p && aimAt(p, reach), act = w ? w.act : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? w.to[i] : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? (Math.round(parts[act].s.t) % 360) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

/** A gown on its form, drawn at any turn. prof is the skirt, waist to hem: [r, z, how deep the folds are]. */
function gown({ P, g, line, turn }, [x, y], z0, prof, folds, train, bow, veiled) {
  const e = mk("g", {}, g), tail = line(e, "", ""), tailFold = line(e, ""), skirt = line(e, "", "sil"), pleats = line(e, "");
  const zw = z0 + prof[0][1], back = line(e, ""), w = prof[0][0];
  line(e, turn(x, y, [[1.7, zw + 12], [1.7, zw + 18], [1, zw + 19]]), "");
  const bust = line(e, turn(x, y, [[w, zw - 0.5], [w + 1.8, zw + 8], [w + 1, zw + 11], [2.4, zw + 14]]), "sil");
  const trim = line(e, ""), veil = line(e, "", ""), veilFold = line(e, ""), at = (r, t, z) => P(x + r * Math.cos(t), y + r * Math.sin(t), z);
  const view = (t) => Math.cos(t - Math.PI / 4);
  return { hi: [skirt, bust, veil], draw(deg) {
    const a = deg * Math.PI / 180, b = a + Math.PI, L = [], R = [];
    let hem = [];
    for (const [r, z, f] of prof) {
      const c = Array.from({ length: 108 }, (_, i) => { const t = (i / 108) * 2 * Math.PI; return at(r * (1 + f * Math.cos(folds * (t - a))), t, z0 + z); });
      let l = 0, q = 0;
      c.forEach((p, i) => { if (p[0] < c[l][0]) l = i; if (p[0] > c[q][0]) q = i; });
      L.push(c[l]); R.push(c[q]);
      hem = [];
      for (let i = l; i !== q; i = (i + 107) % 108) hem.push(c[i]);
    }
    skirt.setAttribute("d", poly([...L, ...hem.slice(1), ...R.reverse()]));
    let d = "";
    for (let j = 0; j < folds; j++) {
      const t = a + ((j + 0.5) / folds) * 2 * Math.PI;
      if (view(t) > 0.1) d += open(prof.slice(j % 2 ? 1 : 2).map(([r, z, f]) => at(r * (1 - f), t, z0 + z)));
    }
    pleats.setAttribute("d", d);
    // the train: a fan of cloth on the podium, behind her
    const R0 = prof[prof.length - 1][0] * 0.8, fan = Array.from({ length: 25 }, (_, i) => (i / 12 - 1));
    tail.setAttribute("d", poly([at(R0, b + 0.9, z0), ...fan.map((u) => at(train * (1 - 0.16 * u * u) + 0.8 * Math.cos(u * 15), b - u * 0.62, z0)), at(R0, b - 0.9, z0)]));
    tailFold.setAttribute("d", [-0.36, 0, 0.36].map((u) => seg(at(R0, b + u, z0), at(train - 2.4, b + u, z0))).join(""));
    // in front a neckline, behind a laced back and a bow
    const tan = (u, z, r = w + 1.4) => P(x + r * Math.cos(b) - u * Math.sin(b), y + r * Math.sin(b) + u * Math.cos(b), z);
    let s = "";
    if (view(a) > 0.1) s += open([at(w + 1.2, a - 0.9, zw + 10.4), at(w + 1.8, a - 0.4, zw + 10.8), at(w + 1.8, a, zw + 6.5), at(w + 1.8, a + 0.4, zw + 10.8), at(w + 1.2, a + 0.9, zw + 10.4)]);
    if (view(b) > 0) for (const z of [4, 6.5, 9]) s += seg(tan(-1.4, zw + z), tan(1.4, zw + z));
    trim.setAttribute("d", s);
    back.setAttribute("class", "lo");
    const loop = (k) => poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * 2 * Math.PI; return tan(k * bow * (1 + Math.cos(t)), zw - 0.5 + bow * 0.62 * Math.sin(t) * (1.3 + Math.cos(t)) / 1.6); }));
    back.setAttribute("d", loop(1) + loop(-1) + open([tan(0, zw - 1), tan(bow * 0.7, zw - bow * 2.6, w + 4)]) + open([tan(0, zw - 1), tan(-bow * 0.7, zw - bow * 2.6, w + 4)]));
    if (view(b) > 0) bust.after(back); else tailFold.after(back);
    if (!veiled) return;
    // the veil falls from her crown to the podium: before her or behind her, as she turns
    const floor = Array.from({ length: 13 }, (_, i) => at(veiled, b + (i / 6 - 1) * 0.5, z0 + 0.4));
    const cloth = hull([...floor, at(2, b + 1.4, zw + 19), at(2, b - 1.4, zw + 19), at(9, b + 0.9, zw + 4), at(9, b - 0.9, zw + 4)]);
    veil.setAttribute("d", poly(fillet(cloth, cloth.map(() => 1.2), 3)));
    veilFold.setAttribute("d", view(b) > -0.2 ? [-0.28, 0, 0.28].map((u) => open([at(2, b + u * 3, zw + 14), at(9.4, b + u * 1.6, zw + 2), at(veiled - 1, b + u, z0 + 1)])).join("") : "");
    if (view(b) > 0) trim.after(veil, veilFold); else tailFold.after(veil, veilFold);
  } };
}

function mount({ stage, svg, read }, value) {
  const K = kit(svg, 1.86, 106, 98, 80), { P, g, line, path, cyl, Y, X, rect, box, oval } = K;
  // a shelf of veil boxes on one wall, a window on the other
  line(g, rect(X(0), 62, 26, 92, 70, 2), "");
  line(g, rect(X(0), 64.5, 28.5, 89.5, 67.5, 1) + path(X(0), [[77, 29], [77, 67]]) + path(X(0), [[65, 48], [89, 48]]));
  box(g, 72, 0, 102, 10, 50, 52.4, 0.8);
  cyl(g, 80, 5, 4.6, 52.4, 59); cyl(g, 93, 5, 4.6, 52.4, 57);
  // the triple mirror: an arched middle and two wings, each on its own foot
  const arch = (ax, ay, bx, by, h) => {
    const n = Math.hypot(bx - ax, by - ay), M = (o) => (u, v) => P(ax + ((bx - ax) * u) / n + o, ay + ((by - ay) * u) / n + o, v);
    const out = (i) => [[i, i + 2], ...Array.from({ length: 17 }, (_, k) => { const t = Math.PI * (1 - k / 16); return [n / 2 + (n / 2 - i) * Math.cos(t), h - n / 2 + (n / 2 - i) * Math.sin(t)]; }), [n - i, i + 2]];
    const at = (m, i) => out(i).map((q) => m(...q));
    line(g, poly(hull(at(M(0), 0).concat(at(M(-1.6), 0)))), "sil");
    line(g, poly(at(M(0), 2.2)));
    line(g, path(M(0), [[n * 0.2, h * 0.55], [n * 0.5, h * 0.8]]) + path(M(0), [[n * 0.32, h * 0.54], [n * 0.5, h * 0.69]]));
  };
  arch(16, 46, 46, 16, 78);
  arch(8, 76, 15, 47, 66);
  arch(47, 15, 76, 8, 66);
  // the podium's two steps and its gown, with the side gowns before and after
  cyl(g, 93, 27, 12, 0, 4);
  const slim = [[4.4, 33, 0], [6.6, 27, 0.01], [7, 20, 0.04], [7.2, 10, 0.06], [9, 3, 0.1], [10.4, 0, 0.12]];
  const a = gown(K, [93, 27], 4, slim, 7, 12, 2.4);
  cyl(g, 60, 58, 38, 0, 4, 1.2); cyl(g, 60, 58, 33.4, 4, 8, 1.2);
  const main = gown(K, [60, 58], 8, [[5, 39, 0], [9, 35, 0.02], [14.4, 27, 0.04], [19, 17, 0.06], [22, 7.6, 0.07], [23.6, 0, 0.08]], 11, 32.4, 5, 31.6);
  cyl(g, 22, 86, 11, 0, 4);
  const c = gown(K, [21, 86], 4, [[4.4, 33, 0], [6, 28, 0.02], [7.6, 19, 0.05], [9, 9, 0.08], [10, 0, 0.1]], 8, 10.6, 2.4);
  const parts = [a, main, c];
  a.rest = 60; main.rest = 100; c.rest = 20;
  const aimAt = (p, reach) => {
    const u = clamp((p[0] - 60) / 280, 0, 1) * 360 * reach;
    return { act: 1, to: [60 + u * 0.7, 70 + u, 20 + u * 0.7] };
  };
  return field({ stage, svg, read, value, parts, fav: 1, unit: "°", aimAt });
}

hairline({
  name: "bridalshop",
  means: "A bridal salon cut open: the podium turns with the pointer and shows the gown's veil, train and bow from every side.",
  rules: [1, 5, 6, 8],
  range: [0.5, 1, 1.5],
  tour: [[130, 190], [200, 170], [290, 180], null],
  mount,
});
