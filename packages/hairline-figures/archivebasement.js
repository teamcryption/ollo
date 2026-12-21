/**
 * Archive basement: five rolling stacks on floor rails, packed with record
 * boxes, each with a three-armed hand wheel on its end panel, and a trolley
 * of boxes waiting. The pointer picks a stack by its end: the stacks beyond
 * it roll away, staggered from it, and an aisle opens along its shelves; the
 * wheels turn as the stacks roll. At rest one narrow aisle stands open,
 * beside the bright stack. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the stack
 * whose resting end is nearest the pointer's screen x.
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

const N = 5, TX = 21, Y0 = 8, Y1 = 74, ZB = 5, ZT = 70, SLOT = 22, A = 6, FAV = 1;
const REST = [0, 1, 25, 27, 34].map((d, k) => A + k * SLOT + d);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, fx } = kit(svg, 1.62, 164, 106, 0, false, 84);
  let stag = value;
  for (const y of [18, 62]) box(g, 2, y, 160, y + 3, 0, 1.6, 0.8, 0.5);
  const wheel = (x, y, r, t) => circ(r, 36).map((q) => P(x + q.u, y, 40 + q.v)).slice(t);

  const racks = REST.map((x, k) => {
    const h = mk("g", {}, g);
    for (const y of [17, 61]) box(h, 2, y, TX - 2, y + 5, 1.6, ZB, 1, 0.5);
    const body = box(h, 0, Y0, TX, Y1, ZB, ZT, 1.2, 1);
    // the open shelves on the long face, and the boxes on them
    for (let s = 0; s < 4; s++) {
      const z = ZB + 4 + s * 15.2;
      line(h, fx(TX, Y0 + 3, z, Y1 - 3, z + 13, 0.8), "");
      let y = Y0 + 4.5;
      for (let i = 0; i < 4; i++) {
        const w = 13.4, t = 10.6 - ((i * 5 + s * 3 + k) % 4) * 0.7;
        if ((i + s * 2 + k) % 7 !== 3) {
          line(h, fx(TX, y, z + 0.4, y + w, z + t, 0.7), "");
          line(h, seg(P(TX, y + 4.5, z + t * 0.55), P(TX, y + w - 4.5, z + t * 0.55)));
        }
        y += 14.6;
      }
    }
    // the end panel's card frame and its hand wheel
    line(h, poly(rrect(6, 56, TX - 6, 63, 0.8, 4).map((q) => P(q.u, Y1, q.v))));
    const cx = TX / 2, rim = line(h, poly(hull(wheel(cx, Y1 + 1.5, 8.2, 0).concat(wheel(cx, Y1 + 4, 8.2, 0)))), "sil");
    line(h, poly(wheel(cx, Y1 + 4, 6.4, 0)), "nf");
    const arms = line(h, "", "nf sil");
    line(h, poly(wheel(cx, Y1 + 4.4, 1.8, 0)), "");
    return { k, h, sil: body.sil, rim, arms, x: tween(x), last: NaN };
  });

  // a trolley with two lidded boxes
  for (const [x, y] of [[16, 84], [16, 98], [46, 98]]) cyl(g, x, y, 2, 0, 3.4, 0.6);
  box(g, 12, 81, 50, 101, 3.4, 6.4, 2);
  for (const x of [15, 32]) { box(g, x, 84, x + 14, 98, 6.4, 15, 0.8, 0.6); box(g, x - 0.7, 83.3, x + 14.7, 98.7, 15, 18.4, 1, 0.8); }

  const B = register(stage, (_dt, now) => {
    let m = false;
    const a = P(0, 0, 0);
    for (const r of racks) {
      const x = tval(r.x, now);
      if (!tdone(r.x, now)) m = true;
      if (x === r.last) continue;
      const b = P(r.last = x, 0, 0);
      r.h.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
      r.arms.setAttribute("d", [0, 1, 2].map((i) => { const t = x / 9 + r.k + i * Math.PI * 2 / 3; return seg(P(TX / 2, Y1 + 4, 40), P(TX / 2 + 6.4 * Math.cos(t), Y1 + 4, 40 - 6.4 * Math.sin(t))); }).join(""));
    }
    return m;
  });
  bag.add(B.unregister);

  const mids = REST.map((x) => P(x + TX / 2, Y1, 40));
  function hit([sx, sy]) {
    const a = P(A, Y1, ZT), b = P(160, Y0, ZT);
    if (sx < a[0] - 20 || sx > b[0] + 25 || sy < 20 || sy > 305) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), last = 160 - TX;
    for (const r of racks) {
      const x = a < 0 ? REST[r.k] : r.k <= a ? 4 + r.k * SLOT : last - (N - 1 - r.k) * SLOT;
      tset(r.x, x, now, a < 0 ? 0 : Math.abs(r.k - a) * stag);
      const on = r.k === (a < 0 ? FAV : a);
      for (const e of [r.sil, r.rim, r.arms]) e.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : Math.round((4 + a * SLOT + TX) * 3) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "archivebasement",
  means: "Rolling archive stacks on rails: the ones past the pointer's stack roll away, wheels turning, and an aisle opens along its boxes.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 70],
  tour: [[100, 139], [180, 179], [241, 209], null],
  mount,
});
