/**
 * Recording studio: a two-wall control room. A glass window looks into the
 * booth, where a microphone stands; a pair of monitors flanks a wide sloped
 * mixing desk with nine faders, each with its level bar behind it. The faders
 * under the pointer slide up and their bars rise, less with distance; at rest
 * they hold an uneven mix, one bright. The slider is how far a push spreads.
 *
 * The pattern: terrain's falloff on one row; the hit is on one fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's few kinds of part, all through one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C), Q = (p) => P(p[0], p[1], p[2]);
  const path = (g, cls, d) => mk("path", { class: cls, d }, g);
  const soft = (pts, r) => { const h = pts.map(Q); return poly(fillet(h, h.map(() => r), 3)); };
  const box = (g, x0, y0, z0, x1, y1, z1, r = 1.2) => {
    const b = Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.25), [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1)); return s;
  };
  const drum = (g, x, y, z0, z1, r, n = 40) => {
    const at = (q) => circ(q, n).map((k) => ({ ...k, u: k.u + x, v: k.v + y })), s = solid(g);
    put(s, prism(P, front, at(r), at(r - Math.min(0.9, r * 0.3)), z0, z1)); return s;
  };
  const face = (g, pts, cls = "", r = 2) => path(g, cls, soft(pts, r));
  const onX = (g, y, x0, z0, x1, z1, cls, r) => face(g, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  const line = (g, cls, ...pts) => path(g, "nf " + cls, open(pts.map(Q)));
  const rodD = (a, b, r) => poly(hull([a, b].flatMap((p) => { const [x, y] = Q(p); return circ(r * S, 20).map((k) => [x + k.u, y + k.v]); })));
  const rod = (g, a, b, r, cls = "sil") => path(g, cls, rodD(a, b, r));
  const ringD = (c, u, v, r, n = 36) => poly(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, k = r * Math.cos(t), m = r * Math.sin(t);
    return P(c[0] + k * u[0] + m * v[0], c[1] + k * u[1] + m * v[1], c[2] + k * u[2] + m * v[2]);
  }));
  const ring = (g, c, u, v, r, cls = "") => path(g, cls, ringD(c, u, v, r));
  const room = (g, W, D, H) => {
    box(g, -4, -4, -5, W + 2, D + 2, 0, 2);
    box(g, -4, -4, 0, 0, D, H, 0.8); box(g, 0, -4, 0, W, 0, H, 0.8);
  };
  return { P, front, Q, path, soft, box, drum, face, onX, line, rod, rodD, ring, ringD, room };
}

const W = 112, D = 98, H = 54, N = 9, X0 = 13, X1 = 99, STEP = (X1 - X0 - 5) / N;
const REST = [0.3, 0.48, 0.36, 0.62, 0.8, 0.55, 0.28, 0.42, 0.2], FAV = 4;
const YB = 38, YF = 74, ZB = 27, ZF = 15;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 2.1, C = Cam(45, 0.5, S);
  fit(C, [[-4, -4, H], [W + 2, -4, 0], [-4, D + 2, 0], [W + 2, D + 2, -5]], 200, 164);
  const K = kit(C, S), { P } = K, g = mk("g", {}, svg);
  K.room(g, W, D, H);
  // left wall: a wooden diffuser, boards at uneven depths
  [2, 4.5, 3, 5.5, 2.5, 4].forEach((d, i) => K.box(g, 0, 16 + i * 12, 12, d, 26 + i * 12, 44, 0.8));
  // the booth's window, and the microphone behind the glass
  K.onX(g, 0, 24, 17, 90, 49, "sil", 4); K.onX(g, 0, 27, 20, 87, 46, "nf lo", 3);
  K.line(g, "lo", [66, 0, 20], [80, 0, 46]); K.line(g, "lo", [71, 0, 20], [85, 0, 46]);
  K.rod(g, [46, 0, 20], [46, 0, 34], 0.5, ""); K.rod(g, [46, 0, 35], [46, 0, 40], 2.6, "sil");
  // the monitors on their stands
  for (const x of [5, 93]) {
    K.box(g, x + 1, 12, 0, x + 13, 24, 2); K.drum(g, x + 7, 18, 2, 24, 1.6, 16);
    K.box(g, x, 10, 24, x + 14, 25, 50, 1.6);
    const u = [1, 0, 0], v = [0, 0, 1];
    K.ring(g, [x + 7, 25, 33], u, v, 5, "sil"); K.ring(g, [x + 7, 25, 33], u, v, 1.8); K.ring(g, [x + 7, 25, 44], u, v, 2.6);
  }
  // the level bars stand behind the desk, then the desk covers their feet
  const ch = REST.map((r, i) => ({ i, x: X0 + 2.5 + (i + 0.5) * STEP, sp: spring(r), drawn: NaN, bar: solid(g) }));
  for (const x of [X0 + 3, X1 - 11]) K.box(g, x, YB + 4, 0, x + 8, YF - 6, 12);
  const prof = (x) => [[x, YB, 9], [x, YB, ZB], [x, YF, ZF], [x, YF, 9]].map(K.Q);
  const h = hull(prof(X0).concat(prof(X1)));
  K.path(g, "sil", poly(fillet(h, h.map(() => 3), 3)));
  const top = (x, t, dz = 0) => [x, lerp(YB, YF, t), lerp(ZB, ZF, t) + dz];
  K.face(g, [top(X0 + 1.6, 0.05), top(X1 - 1.6, 0.05), top(X1 - 1.6, 0.95), top(X0 + 1.6, 0.95)], "nf lo", 3);
  for (const c of ch) { K.line(g, "", top(c.x, 0.16), top(c.x, 0.86)); c.cap = mk("path", { class: "sil" }, g); c.cr = mk("path", { class: "nf lo" }, g); }
  // the engineer's stool
  K.drum(g, 48, 90, 0, 2, 6); K.drum(g, 48, 90, 2, 11, 1.4, 16); K.drum(g, 48, 90, 11, 14.5, 8);

  function draw(c) {
    const v = c.sp.x;
    if (Math.abs(v - c.drawn) < 1e-3) return;
    c.drawn = v;
    const [o, n] = rings(c.x - 3.1, YB - 4, c.x + 3.1, YB - 1, 1, 0.6);
    put(c.bar, prism(P, K.front, o, n, 14, 28 + v * 32));
    const t = lerp(0.82, 0.2, v), w = 2.9, e = 0.075;
    const foot = [[-w, -e], [w, -e], [w, e], [-w, e]].map(([a, b]) => top(c.x + a, t + b));
    const lid = [[-w, -e], [w, -e], [w, e], [-w, e]].map(([a, b]) => top(c.x + a * 0.85, t + b * 0.8, 2.8));
    const q = hull(foot.concat(lid).map(K.Q));
    c.cap.setAttribute("d", poly(fillet(q, q.map(() => 1.6), 3)));
    c.cr.setAttribute("d", seg(K.Q(top(c.x - w * 0.7, t, 2.8)), K.Q(top(c.x + w * 0.7, t, 2.8))));
  }

  const B = register(stage, (dt) => { let m = false; for (const c of ch) { if (stepS(c.sp, dt)) m = true; draw(c); } return m; });
  bag.add(B.unregister);
  let over = null, wide = value;
  function retarget() {
    const a = over ? clamp((over[0] - X0 - 2.5) / STEP - 0.5, 0, N - 1) : FAV, near = Math.round(a);
    const peak = over ? lerp(1, 0.6, clamp((over[1] - YB) / (YF - YB), 0, 1)) : 0;
    for (const c of ch) {
      c.sp.t = over ? clamp(0.02 + peak * Math.exp(-(((c.i - a) / (1.9 * wide)) ** 2)), 0, 1) : REST[c.i];
      c.cap.classList.toggle("hi", c.i === near); c.bar.sil.classList.toggle("hi", c.i === near);
    }
    const db = Math.round(lerp(-40, 6, ch[near].sp.t));
    read.textContent = over ? (db > 0 ? "+" : "") + db + " dB" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 21); over = x < -30 || x > W + 30 || y < -60 || y > D + 20 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wide = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "musicstudio",
  means: "A recording studio's control room: faders on the desk slide up near the pointer and their level bars rise.",
  rules: [1, 3, 4, 5],
  range: [0.6, 1, 1.7],
  tour: [[150, 170], [228, 190], [300, 215], null],
  mount,
});
