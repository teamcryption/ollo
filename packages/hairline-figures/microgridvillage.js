/**
 * Microgrid: a village on one base that makes and shares its own power. A
 * wind turbine, two houses and a field of solar panels stand on four plots
 * round a battery cabinet, and an overhead wire runs from the battery's mast
 * to each. The pointer picks a plot: it rises, its wire lights outward from
 * the battery, and the others follow by distance. At rest the plots stand at
 * uneven heights and one house's wire is lit. The slider is how far they rise.
 *
 * The pattern: one of four, on a discrete clock; plots are picked by their
 * resting tops, which never move.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, tdone, tset,
  tval, tween, disposer, mk, pointer, put, register, solid,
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
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  return { C, P, g, line, disc, boxD, box, cyl, sh, ball, pill, fy, fx };
}

const Q = 33, HW = 21, MAST = 45, TX = -Q + 11, TY = -Q - 11;
// far to near: turbine, house, house, panels. a is where the wire lands, z above the plot
const SITES = [
  { x: -Q, y: -Q, kw: 18, rest: 3, a: [TX + 2, TY + 2, 36] },
  { x: Q, y: -Q, kw: 5, rest: 8, a: [Q, -Q + 15, 31.5] },
  { x: -Q, y: Q, kw: 4, rest: 4, a: [-Q + 14, Q, 31.5] },
  { x: Q, y: Q, kw: 12, rest: 2, a: [Q + 14, Q - 17, 22] },
];
const FAV = 1, E = Q + HW + 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rise = value, act = -2;
  const { C, P, g, line, boxD, box, cyl, sh, fy, fx, pill } = kit(svg, 1.74,
    [[-E, E, -5], [E, -E, -5], [E, E, -5], [-Q, -Q, 98]], 167);
  const UP = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  box(g, -E, -E, E, E, -5, 0, 8, 1.6);

  /** A gabled house: u runs across the ridge, v along it; flip puts the gable on the other side. */
  function house(p, cx, cy, hu, hv, h, rh, flip) {
    const w = (u, v, z) => (flip ? [cx + v, cy + u, z] : [cx + u, cy + v, z]), o = 2.6, t = 2.2, drop = (o * rh) / hu;
    line(p, sh([w(-hu, hv, 0), w(hu, hv, 0), w(hu, -hv, 0), w(hu, -hv, h), w(hu, hv, h), w(-hu, hv, h), w(0, hv, h + rh)], 1), "sil");
    const quad = (u, v, z, a, b) => line(p, poly([[-a, 0], [a, 0], [a, b], [-a, b]].map(([s, q]) => P(...(u === null ? w(s + v, hv, z + q) : w(u, s + v, z + q))))), "nf lo");
    quad(null, hu * 0.42, 0, 2.8, 10);
    quad(null, -hu * 0.42, 6, 2.8, 5);
    quad(hu, -hv * 0.45, 5, 3, 6); quad(hu, hv * 0.45, 5, 3, 6);
    for (const s of [-1, 1]) {
      const e = (v, d) => w(s * (hu + o), v, h - drop + d), r = (v, d) => w(0, v, h + rh + d), a = hv + o;
      line(p, sh([e(-a, 0), e(a, 0), r(-a, 0), r(a, 0), e(-a, t), e(a, t), r(-a, t), r(a, t)], 1), "sil");
      if (s > 0) line(p, open([r(a, 0.2), e(a - 0.4, t), e(-a + 1, t)].map((q) => P(...q))));
    }
  }

  const sites = SITES.map((s, k) => {
    const grp = mk("g", {}, g), plot = solid(grp), up = mk("g", {}, grp);
    return { ...s, k, plot, up, z: tween(s.rest), lit: tween(k === FAV ? 1 : 0), last: NaN };
  });
  // the turbine: a tapering tower, a nacelle, three blades in the plane that faces us
  const T = sites[0].up, HUB = 68;
  line(T, poly(hull(ring(TX, TY, 3.4, 0).concat(ring(TX, TY, 1.5, HUB)))), "sil");
  function ring(x, y, r, z) { return circ(r, 20).map((q) => P(x + q.u, y + q.v, z)); }
  const blades = line(T, "", "sil");
  line(T, pill([TX + 2, TY + 2, HUB], [TX + 4, TY + 4, HUB], 2.4), "sil");
  const spin = tween(14);
  function drawBlades(deg) {
    let d = "";
    for (let i = 0; i < 3; i++) {
      const a = ((deg + i * 120) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const at = (l, w) => { const h = (l * s + w * c) * 0.7071; return P(TX + 3 + h, TY + 3 - h, HUB + l * c - w * s); };
      d += poly(fillet([at(1, -1), at(7, -2.6), at(27, -0.5), at(27, 0.7), at(1, 1.2)], [0.5, 3, 0.8, 0.8, 0.5], 3));
    }
    blades.setAttribute("d", d);
  }
  house(sites[1].up, Q, -Q, 12, 14, 16, 13, false);
  box(sites[2].up, -Q - 9, Q - 8, -Q - 4, Q - 3, 18, 38, 0.8, 0.6);
  house(sites[2].up, -Q, Q, 13, 13, 18, 11, true);
  cyl(sites[3].up, Q + 14, Q - 17, 1.3, 0, 23, 0.4);
  // the panels: three tilted tables facing the light, each ruled into cells
  for (let i = 0; i < 3; i++) {
    const x0 = Q - 16 + i * 12.5, x1 = x0 + 8, y0 = Q - 12, y1 = Q + 18, p = sites[3].up;
    line(p, seg(P(x0 + 1, y1 - 2, 9), P(x0 + 1, y1 - 2, 0)) + seg(P(x1 - 1, y1 - 2, 3), P(x1 - 1, y1 - 2, 0)), "nf");
    line(p, sh([[x0, y0, 10], [x0, y1, 10], [x1, y0, 2.5], [x1, y1, 2.5], [x0, y1, 8.8], [x1, y1, 1.3], [x1, y0, 1.3]], 0.8), "sil");
    let d = seg(P((x0 + x1) / 2, y0, 6.25), P((x0 + x1) / 2, y1, 6.25));
    for (let j = 1; j < 5; j++) { const y = y0 + j * 6; d += seg(P(x0, y, 10), P(x1, y, 2.5)); }
    line(p, d);
  }
  // the battery in the middle: a cabinet with four cells on its doors, and the mast
  const hub = mk("g", {});
  sites[3].plot.g.parentNode.before(hub);
  box(hub, -9, -9, 9, 9, 0, 25, 2, 1);
  line(hub, [5, 10, 15].map((z) => fy(9, -5.5, z, 5.5, z + 3) + fx(9, -5.5, z, 5.5, z + 3)).join(""));
  cyl(hub, 0, 0, 2, 25, MAST, 0.6);
  // the wires, overhead, and over each the part that is lit
  const wires = sites.map(() => line(g, "", "nf")), glow = sites.map(() => line(g, "", "nf hi"));

  function draw(now) {
    let moved = false;
    drawBlades(tval(spin, now));
    for (const s of sites) {
      const z = tval(s.z, now), lit = tval(s.lit, now), key = z + "," + lit;
      if (key === s.last) continue;
      s.last = key; moved = true;
      put(s.plot, boxD(s.x - HW, s.y - HW, s.x + HW, s.y + HW, 0, z, 4, 1.2));
      s.up.setAttribute("transform", `translate(0 ${(-z * UP).toFixed(2)})`);
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, sag = 7 * 4 * t * (1 - t);
        pts.push(P(s.a[0] * t, s.a[1] * t, MAST + (s.a[2] + z - MAST) * t - sag));
      }
      wires[s.k].setAttribute("d", open(pts));
      glow[s.k].setAttribute("d", lit < 0.04 ? "" : open(pts.slice(0, 1 + Math.round(lit * 24))));
    }
    return moved;
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(spin, now) || sites.some((s) => !tdone(s.z, now) || !tdone(s.lit, now)); });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 40;
    for (const s of sites) {
      const [x, y] = unproj(C, sx, sy, s.rest + 8), d = Math.hypot(x - s.x, y - s.y);
      if (d < bd) { bd = d; best = s.k; }
    }
    return best;
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), c = a < 0 ? FAV : a;
    act = a;
    for (const s of sites) {
      const far = (Math.abs(s.x - sites[c].x) + Math.abs(s.y - sites[c].y)) / (2 * Q);
      tset(s.z, a < 0 ? s.rest : [1, 0.42, 0.12][far] * rise, now, far * 60);
      tset(s.lit, s.k === c ? 1 : 0, now, 0);
      s.plot.sil.classList.toggle("hi", s.k === a);
    }
    tset(spin, a < 0 ? 14 : 74 + a * 25, now, 0);
    read.textContent = a < 0 ? "rest" : sites[a].kw + " kW";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rise = v; const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "microgridvillage",
  means: "A village microgrid: the plot under the pointer rises and its wire lights outward from the battery.",
  rules: [1, 2, 4, 5],
  range: [12, 20, 26],
  tour: [[119, 204], [281, 204], [200, 252], null],
  mount,
});
