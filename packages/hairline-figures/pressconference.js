/**
 * Press conference: a backdrop on a stage, a podium with a cluster of
 * microphones, and two rows of cameras on tripods. Every camera turns its lens
 * to the pointer; at rest they all watch the podium, a little unevenly. The
 * slider is how quickly they follow.
 *
 * The pattern: a continuous aim, one spring per camera; the hit is on the
 * plane of the lenses, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's camera and its few builders: boxes, marks on a face, round things. */
function kit(svg, S, W, D, H, walls = true, pts = []) {
  const T = walls ? 4 : 0, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(walls ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : [[0, 0, 0]]), ...pts], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (q, r) => fillet(q, q.map(() => r), 3), W3 = (q) => q.map((p) => P(...p));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (q, r = 1.4) => poly(soft(W3(q), r));
  const rod = (p, q, cls = "nf") => line(p, open(W3(q)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const ox = (x, y, z, r) => circ(r, 40).map((q) => P(x, y + q.u, z + q.v));
  const oy = (y, x, z, r) => circ(r, 40).map((q) => P(x + q.u, y, z + q.v));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: pane([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 2.4),
      crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
    });
  }
  return { C, P, front, g, line, pane, rod, box, fy, fx, ox, oy, cyl, ball };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const CAMS = [[64, 15], [100, 30], [66, 97], [98, 62], [98, 100]], FAV = 3;
const SKEW = [8, -6, 5, -4, 7], AX = 36, POD = [22, 54];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 110, D = 116;
  const { C, P, front, g, line, pane, rod, box, fx, ox, cyl, ball } = kit(svg, 1.86, W, D, 0, false, [[0, 8, 74], [0, 108, 74]]);

  // the stage, and the backdrop with its printed pattern of rounds and bars
  box(g, 0, 4, 42, 112, 0, 5, 3, 1.2);
  box(g, 2, 8, 6, 108, 5, 74, 1.2, 0.8);
  line(g, fx(6, 11, 9, 105, 70, 1.5));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const y = 20 + c * 15.2, z = 17 + r * 15;
    line(g, (r + c) % 2 ? poly(ox(6, y, z, 3)) : fx(6, y - 4, z - 1.3, y + 4, z + 1.3, 1.2));
  }
  // the podium: a foot, a tapering column, a sloping desk and its microphones
  const [px, py] = POD;
  box(g, px - 8, py - 13, px + 8, py + 13, 5, 7.5, 2, 0.9);
  const foot = rrect(px - 5, py - 9, px + 5, py + 9, 1.6, 5), head = rrect(px - 7, py - 13, px + 7, py + 13, 1.6, 5);
  line(g, poly(hull([...foot.map((q) => P(q.u, q.v, 7.5)), ...head.map((q) => P(q.u, q.v, 33))])), "sil");
  line(g, pane([[px + 5.4, py - 7, 12], [px + 5.4, py + 7, 12], [px + 6.8, py + 10, 29], [px + 6.8, py - 10, 29]], 2));
  box(g, px - 9, py - 15, px + 9, py + 15, 33, 36, 2, 1.1);
  [[-9, 49], [-4.5, 53], [0, 50], [4.5, 54], [9, 48]].forEach(([dy, z], i) => {
    rod(g, [[px + 5, py + dy * 0.5, 36], [px + 4, py + dy * 0.8, 42], [px + (i % 2), py + dy, z]], "nf sil");
    ball(g, px + (i % 2), py + dy, z, 2.5, "sil");
  });

  // the cameras: a tripod that stands still, and a head that turns on it
  const cams = CAMS.map(([x, y], k) => {
    const el = mk("g", {}, g), rest = Math.atan2(POD[1] - y, POD[0] - x) + (SKEW[k] * Math.PI) / 180;
    for (const b of [3.6, 5.8, 0.9]) rod(el, [[x, y, 29], [x + 10 * Math.cos(b), y + 10 * Math.sin(b), 0]], "nf sil");
    cyl(el, x, y, 3, 26, 29.5, 0.7);
    const lens = mk("g", {}, el), body = solid(el), mark = line(el, ""), lamp = solid(el);
    return { x, y, k, rest, sp: spring(rest, opt(value)), last: NaN, lens, body, mark, lamp, away: null,
      barrel: line(lens, "", "sil"), glass: line(lens, "") };
  });
  function draw(c) {
    const a = c.sp.x, co = Math.cos(a), si = Math.sin(a);
    if (a === c.last) return;
    c.last = a;
    const at = (u, v) => [c.x + u * co - v * si, c.y + u * si + v * co];
    const T = (r) => r.map((q) => { const [u, v] = at(q.u, q.v); return { u, v, nu: q.nu * co - q.nv * si, nv: q.nu * si + q.nv * co }; });
    const R = (u, r, n = 32) => circ(r, n).map((q) => P(...at(u, q.u), AX + q.v));
    const [b0, b1] = rings(-9, -6.5, 6, 6.5, 2, 1), [l0] = rings(-5, -3, 3, 3, 1.4, 0.7), away = co + si < 0;
    put(c.body, prism(P, front, T(b0), T(b1), 29.5, 43));
    put(c.lamp, prism(P, front, T(l0), null, 43, 47.5));
    c.barrel.setAttribute("d", poly(hull([...R(5, 4.2), ...R(12, 4.2), ...R(12.5, 5.4), ...R(16, 5.4)])));
    c.glass.setAttribute("d", away ? "" : poly(R(16, 3.8)));
    // from behind, the camera shows its little screen
    c.mark.setAttribute("d", away ? poly(fillet([[-4.4, 32], [4.4, 32], [4.4, 40], [-4.4, 40]].map(([v, z]) => P(...at(-9, v), z)), [2, 2, 2, 2], 3)) : "");
    if (away !== c.away) { c.away = away; if (away) c.body.g.before(c.lens); else c.lamp.g.after(c.lens); }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const c of cams) { if (stepS(c.sp, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], AX);
    let near = cams[FAV], bd = Infinity;
    for (const c of cams) {
      const d = q ? Math.hypot(q[0] - c.x, q[1] - c.y) : Infinity;
      if (d < bd) { bd = d; near = c; }
      const to = !q ? c.rest : d < 5 ? c.sp.t : Math.atan2(q[1] - c.y, q[0] - c.x);
      c.sp.t += wrap(to - c.sp.t);
    }
    for (const c of cams) for (const el of [c.body.sil, c.barrel]) el.classList.toggle("hi", c === near);
    read.textContent = q ? Math.round(cams.reduce((n, c) => n + Math.abs(wrap(c.sp.t - c.rest)), 0) / cams.length * 57.3) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => cams.forEach((c) => Object.assign(c.sp, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "pressconference",
  means: "A press conference: every camera on its tripod turns from the podium's microphones to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 285], [315, 225], [90, 190], null],
  mount,
});
