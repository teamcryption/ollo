/**
 * Voice assistant home: a cloth-wrapped smart speaker in the middle of a
 * room, a floor lamp in the corner, a window with its blind and a kettle on
 * the counter. The pointer is how far the voice carries: sound rings spread
 * from the speaker to it, and each device the sound reaches wakes; the kettle
 * steams, the lamp throws its light, the blind goes up. At rest the rings are
 * close in and the blind hangs half down. The slider is how far sound carries.
 *
 * The pattern: one continuous reach on springs (terrain), and a short row of
 * things it wakes; the hit is the distance from the speaker on the floor.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring,
  stepS, disposer, mk, pointer, put, register, solid,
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

const W = 104, H = 70, SX = 60, SY = 60, R = 15, SH = 34, N = 5, REST = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, over = -1;
  const { C, P, g, line, box, cyl, sh, pill, fy, fx } = kit(svg, 1.86,
    [[-4, W, -4], [W, -4, -4], [W, W, -4], [-4, -4, H]], 167);
  box(g, -4, -4, W, W, -4, 0, 3, 1);
  box(g, -4, -4, W, 0, 0, H, 1.2, 0.8);
  box(g, -4, 0, 0, W, 0, H, 1.2, 0.8);
  line(g, open([P(W - 1, 0, 3), P(0, 0, 3), P(0, W - 1, 3)]));

  // the window in the right wall: a frame, the sky's crossbar, a sill
  const X0 = 42, X1 = 88, Z0 = 22, Z1 = 60;
  line(g, fy(0, X0, Z0, X1, Z1, 1.5), "");
  line(g, fy(0, X0 + 2.5, Z0 + 2.5, X1 - 2.5, Z1 - 2.5, 1) + seg(P((X0 + X1) / 2, 0, Z0 + 2.5), P((X0 + X1) / 2, 0, Z1 - 2.5)));
  box(g, X0 - 3, 0, X1 + 3, 4, Z0 - 3, Z0, 1, 0.6);
  const blind = mk("g", {}, g), sheet = line(blind, "", "sil"), slats = line(blind, "");
  box(g, X0 - 2, 0, X1 + 2, 5, Z1 - 1, Z1 + 4, 1.2, 0.7);

  // the sound rings lie on the floor, under everything that stands on it
  const waves = Array.from({ length: N }, () => line(g, "", "nf sil"));

  // the counter along the left wall, two cupboard doors, the kettle on it
  box(g, 0, 46, 19, 98, 0, 26, 1.2, 0.8);
  box(g, 0, 44, 22, 100, 26, 29, 1.2, 0.8);
  line(g, fx(19, 49, 3, 70, 23, 1) + fx(19, 74, 3, 95, 23, 1) + seg(P(19, 67, 12), P(19, 67, 16)) + seg(P(19, 77, 12), P(19, 77, 16)));
  const K = [11, 74], steam = [0, 1, 2].map(() => line(g, "", "nf"));
  const ring = (x, y, r, z) => circ(r, 28).map((q) => P(x + q.u, y + q.v, z));
  line(g, open(fillet([[-6, 46], [-13, 45], [-13, 33], [-6, 33]], [0, 4, 4, 0], 5).map(([b, z]) => P(K[0], K[1] - b, z))), "nf sil");
  line(g, sh([[K[0], K[1] - 5, 36], [K[0], K[1] - 5, 42], [K[0], K[1] - 12, 45], [K[0], K[1] - 12, 43.5]], 1), "sil");
  line(g, poly(hull(ring(...K, 8, 29).concat(ring(...K, 5.6, 47)))), "sil");
  line(g, poly(ring(...K, 5, 47)));
  const lid = mk("g", {}, g);
  cyl(lid, ...K, 4.4, 47, 48.6, 0.6);
  line(lid, pill([...K, 50], [...K, 50.4], 1.2), "sil");

  // the lamp in the far corner: a foot, a pole, a shade, and the light it throws
  const LP = [20, 18], beam = line(g, "", "nf");
  cyl(g, ...LP, 7, 0, 1.6, 0.8);
  cyl(g, ...LP, 1, 1.6, 46, 0.3);
  const shade = mk("g", {}, g);
  line(shade, poly(hull(ring(...LP, 10.5, 42).concat(ring(...LP, 6.5, 57)))), "sil");
  line(shade, poly(ring(...LP, 5.6, 57)));

  // the speaker, standing in its rings
  line(g, poly(hull([[R - 2, 0], [R, 3], [R, SH - 4], [R - 2.4, SH]].flatMap(([r, z]) => circ(r, 56).map((q) => P(SX + q.u, SY + q.v, z))))), "sil");
  const near = (r, z) => open(circ(r, 72).map((q, i) => { const a = -Math.PI / 4 + (i / 71) * Math.PI; return P(SX + r * Math.cos(a), SY + r * Math.sin(a), z); }));
  line(g, near(R, 6) + near(R, SH - 7));
  const mesh = mk("g", {}, g);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 4 + ((i + (j % 2 ? 1 : 0.5)) / 9.5) * Math.PI, p = P(SX + R * Math.cos(a), SY + R * Math.sin(a), 10 + j * 4.6);
    mk("circle", { class: "dot m", cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 0.9 }, mesh);
  }
  const halo = line(g, poly(ring(SX, SY, R - 5, SH + 0.1)), "nf sil");

  const reach = spring(REST), wake = [spring(0), spring(0), spring(0)];
  let last = "";
  function draw() {
    const key = [reach, ...wake].map((s) => s.x.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const [k, l, b] = wake.map((s) => clamp(s.x, 0, 1.1));
    waves.forEach((w, i) => { const r = R + 1 + ((reach.x - R - 1) * (i + 1)) / N; w.setAttribute("d", poly(circ(r, 60).map((q) => P(SX + q.u, SY + q.v, 0.2)))); });
    // the kettle's lid lifts on its steam
    lid.setAttribute("transform", `translate(0 ${(-5 * k).toFixed(2)})`);
    steam.forEach((s, i) => {
      const y = K[1] - 6 + i * 6, pts = [];
      for (let j = 0; j <= 14; j++) { const t = (j / 14) * k; pts.push(P(K[0], y + 1.8 * Math.sin(t * 7 + i), 56 + t * (i === 1 ? 20 : 15))); }
      s.setAttribute("d", k < 0.05 ? "" : open(pts));
    });
    // the shade rises a little, the beam opens to a pool on the floor
    shade.setAttribute("transform", `translate(0 ${(-6 * l).toFixed(2)})`);
    const z = 46 - 44 * l, r = 10.5 + 8 * l, a = 0.7071;
    beam.setAttribute("d", l < 0.05 ? "" : seg(P(LP[0] + 10.5 * a, LP[1] - 10.5 * a, 46), P(LP[0] + r * a, LP[1] - r * a, z)) + seg(P(LP[0] - 10.5 * a, LP[1] + 10.5 * a, 46), P(LP[0] - r * a, LP[1] + r * a, z)) + (l > 0.6 ? poly(ring(...LP, 17 * l, 0.2)) : ""));
    // the blind gathers up under its box
    const zb = Z0 + 3 + 12 * (1 - b) * 0.4 + (Z1 - Z0 - 10) * b, d = [];
    sheet.setAttribute("d", poly(hull([[X0, 1, Z1], [X1, 1, Z1], [X0, 3, zb], [X1, 3, zb], [X1, 1, zb], [X0, 1, zb]].map((q) => P(...q)))));
    for (let i = 1; i < 8; i++) { const q = zb + ((Z1 - zb) * i) / 8; d.push(seg(P(X0, 3, q), P(X1, 3, q))); }
    slats.setAttribute("d", d.join(""));
  }
  const B = register(stage, (dt) => { let m = stepS(reach, dt); for (const s of wake) m = stepS(s, dt) || m; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const on = over >= 0, r = on ? clamp(over, R + 6, max) : REST;
    reach.t = r;
    // nearest first: the kettle, the lamp, the blind
    const n = !on ? 0 : r >= 40 ? 3 : r >= 34 ? 2 : r >= 27 ? 1 : 0;
    wake.forEach((s, i) => { s.t = i < n ? 1 : 0; });
    waves.forEach((w, i) => w.classList.toggle("hi", on && i === N - 1));
    halo.classList.toggle("hi", !on);
    read.textContent = on ? n + (n === 1 ? " device" : " devices") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x > W + 12 || y > W + 12 ? -1 : Math.hypot(x - SX, y - SY); retarget(); },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "voiceassistant",
  means: "A smart speaker in a room: its sound rings spread to the pointer and wake the kettle, the lamp and the blind.",
  rules: [1, 3, 5, 8],
  range: [36, 42, 43],
  tour: [[253, 260], [165, 240], [147, 260], null],
  mount,
});
