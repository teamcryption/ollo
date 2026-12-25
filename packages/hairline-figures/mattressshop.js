/**
 * Bed showroom: three beds side by side, each on a frame of its own height
 * with its own headboard, beside a wall of cubbies stuffed with pillows. A
 * mattress is three layers: a foam base, a row of springs, a quilted top with
 * its pillow. The pointer picks a bed: its layers rise apart, and the beds
 * beside it open a little, staggered from it. At rest the middle bed stands
 * slightly open, its top bright. The slider is how far the layers rise.
 *
 * The pattern: one of many in a single row (riffle); the hit is the bed whose
 * resting foot is nearest the pointer's screen x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's slab, camera and few builders: boxes, rounds, tubes, marks on a face; walls on request. */
function kit(svg, S, W, D, H, walls, top = H) {
  const T = 4, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, top], ...(walls ? [[-T, D, H], [W, -T, H]] : [])], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (p, ...a) => boxIn(solid(p), ...a);
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cylIn = (s, x, y, r, z0, z1, b = 0.8) => { put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const cyl = (p, ...a) => cylIn(solid(p), ...a);
  const ring = (x, y, r, z) => poly(disc(x, y, r).map((q) => P(q.u, q.v, z)));
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tubeD = (pts, r) => poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r))));
  const tube = (p, pts, r, cls = "sil") => line(p, tubeD(pts, r), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, boxIn, cyl, cylIn, disc, ring, tube, tubeD, fy, fx, loop };
}

const BEDS = [{ x: 24, z: 20 }, { x: 64, z: 12 }, { x: 104, z: 5 }], BW = 32, Y0 = 7, Y1 = 74, FAV = 1, RG = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, tube, fx, fy } = kit(svg, 1.62, 142, 104, 92, true);
  let rise = value;

  // the pillow wall: a cubby frame, a plump pillow or two in each cell
  line(g, fx(0.5, 20, 26, 98, 84, 1.6), "sil");
  const plump = (y, z, w, h) => poly(fillet([[-1, -1], [0, -0.82], [1, -1], [0.86, 0], [1, 1], [0, 0.82], [-1, 1], [-0.86, 0]].map(([u, v]) => P(0.7, y + u * w, z + v * h)), [4, 12, 4, 12, 4, 12, 4, 12], 4));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const y = 22 + i * 25.4, z = 28 + j * 18.6;
    line(g, fx(0.6, y, z, y + 23.2, z + 16.6, 0.8), "");
    if ((i + j * 2) % 4 === 1) { line(g, plump(y + 11.6, z + 4.2, 9.4, 3.6), ""); line(g, plump(y + 11.6, z + 11, 9, 3.4), ""); }
    else line(g, plump(y + 11.6, z + 7.4, 9.6, 6.4), "");
  }
  // globe lamps over the beds
  for (const b of BEDS) {
    const x = b.x + BW / 2, c = P(x, 5, 80);
    box(g, x - 3, 0, x + 3, 5, 78, 82, 1, 0.6);
    line(g, poly(circ(8, 36).map((q) => [c[0] + q.u, c[1] + 5 + q.v])), "sil");
  }

  const beds = BEDS.map((b, k) => {
    const h = mk("g", {}, g), x0 = b.x, x1 = b.x + BW, z = b.z, top = z + 34;
    // the headboard, a shape for each
    const hb = k === 0 ? [[x0 - 1, 1], [x1 + 1, 1], [x1 + 1, top + 4], [x0 - 1, top + 4]]
      : k === 1 ? [[x0 - 1, 1], [x1 + 1, 1], [x1 + 1, top - 4], ...[...Array(11)].map((_, i) => { const a = (i + 1) / 12 * Math.PI; return [x0 + BW / 2 + 17 * Math.cos(a), top - 4 + 12 * Math.sin(a)]; }), [x0 - 1, top - 4]]
      : [[x0 - 1, 1], [x1 + 1, 1], [x1 + 1, top - 2], [x1 - 8, top + 6], [x0 + 8, top + 6], [x0 - 1, top - 2]];
    const at = (y) => fillet(hb.map(([x, v]) => P(x, y, v)), hb.map(() => 3), 3);
    line(h, poly(at(1).concat([])), "sil");
    line(h, poly(hull(at(1).concat(at(Y0 - 1)))), "sil");
    line(h, open(at(Y0 - 1)), "nf lo");
    if (k === 0) for (const x of [x0 + 10, x0 + 21]) line(h, seg(P(x, Y0 - 1, z + 14), P(x, Y0 - 1, top + 2)));
    for (const [x, y] of [[x0 + 1, Y1 - 5], [x1 - 5, Y0 + 2], [x1 - 5, Y1 - 5]]) box(h, x, y, x + 4, y + 4, 0, Math.max(z - 4, 1.5), 0.8, 0.5);
    box(h, x0, Y0, x1, Y1, Math.max(z - 5, 1), z, 2);
    const layers = [0, 1, 2].map((i) => {
      const l = mk("g", {}, h);
      const z0 = z + [0, 5, 12][i], z1 = z + [5, 12, 18][i], ix = i === 1 ? 1.4 : 0.6;
      const s = box(l, x0 + ix, Y0 + ix, x1 - ix, Y1 - ix, z0, z1, i === 2 ? 5 : 3, i === 2 ? 1.6 : 1);
      if (i === 1) {
        // springs along both faces
        const zz = (n, f) => open([...Array(n * 2 + 1)].map((_, q) => f(q / (n * 2), q % 2 ? z1 - 1.4 : z0 + 1.2)));
        line(l, zz(10, (t, v) => P(x1 - ix, lerp(Y0 + 5, Y1 - 5, t), v)), "nf");
        line(l, zz(5, (t, v) => P(lerp(x0 + 5, x1 - 5, t), Y1 - ix, v)), "nf");
      }
      if (i === 2) {
        for (const y of [38, 50, 62]) line(l, seg(P(x0 + 3, y, z1), P(x1 - 3, y, z1)));
        for (const x of [x0 + 11, x0 + 21]) line(l, seg(P(x, 30, z1), P(x, Y1 - 4, z1)));
        const pil = (q, v) => rrect(x0 + 4 + q, 11 + q, x1 - 4 - q, 26 - q, 5, 6).map((e) => P(e.u, e.v, v));
        line(l, poly(hull(pil(1.4, z1 + 0.3).concat(pil(0, z1 + 3), pil(3, z1 + 6)))), "sil");
        line(l, poly(pil(3.4, z1 + 5.4)));
      }
      return { l, sil: s.sil };
    });
    return { k, layers, t: tween(0), last: NaN };
  });

  const up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of beds) {
      const v = tval(b.t, now);
      if (!tdone(b.t, now)) m = true;
      if (v === b.last) continue;
      b.last = v;
      b.layers.forEach((l, i) => l.l.setAttribute("transform", `translate(0 ${(-up * v * (i + 0.2)).toFixed(2)})`));
    }
    return m;
  });
  bag.add(B.unregister);

  const mids = BEDS.map((b) => P(b.x + BW / 2, (Y0 + Y1) / 2, b.z + 18));
  function hit([sx, sy]) {
    let a = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[a][0] - sx)) a = k; });
    return Math.abs(mids[a][0] - sx) < 60 && Math.abs(mids[a][1] - sy) < 75 ? a : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    beds.forEach((b, k) => {
      const d = Math.abs(k - a), v = a < 0 ? [0, RG, 0][k] : d === 0 ? rise : d === 1 ? 1.5 : 0;
      tset(b.t, v, now, a < 0 ? 0 : d * 45);
      b.layers[2].sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round((BEDS[a].z + 18) * 2) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rise = v; }, destroy: bag.dispose };
}

hairline({
  name: "mattressshop",
  means: "A bed showroom: the mattress under the pointer rises apart into foam, springs and top, and the beds beside it open a little.",
  rules: [1, 2, 3, 5],
  range: [6, 12, 15],
  tour: [[178, 149], [224, 182], [270, 215], null],
  mount,
});
