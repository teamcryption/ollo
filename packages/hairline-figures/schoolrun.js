/**
 * School run: railings on a low plinth, broken by a school gate between two
 * capped pillars under an arch, a paved path leading through it toward the
 * reader, and two satchels left by the right pillar. As the pointer nears the
 * gate it swings open toward the reader on a spring, bright while open. At
 * rest it stands ajar, bright. The slider is how far off it starts to open.
 *
 * The pattern: a continuous aim (one angle on a spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 150, G0 = 56, G1 = 94, GW = G1 - G0 - 1, PH = 50, FH = 36, AJAR = 22, MAX = 85;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, -4, 0], [L, -4, 0], [0, 4, FH + 3], [L, 4, FH + 3], [G0 - 6, -4, PH + 14], [G1 + 6, 4, PH + 14], [G0, GW + 2, 0], [G0 + 4, 66, 0], [G1 - 4, 66, 0], [G1 + 24, 26, 0]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const flat = (pts, cls) => mk("path", { d: poly(fillet(pts, pts.map(() => 0.6), 3)), class: cls || "" }, g);

  // the path: paving slabs from the gate toward the reader
  for (let y = 5; y < 64; y += 12) flat([P(G0 + 3, y, 0), P(G1 - 4, y, 0), P(G1 - 4, y + 10, 0), P(G0 + 3, y + 10, 0)]);

  // railings on a plinth, either side of the gate
  for (const [a, b] of [[0, G0 - 6], [G1 + 6, L]]) {
    block(a, -3, b, 3, 1.4, 0.7, 0, 6);
    for (const z of [11, FH - 5]) flat([P(a + 1, 0, z), P(b - 1, 0, z), P(b - 1, 0, z + 2.4), P(a + 1, 0, z + 2.4)]);
    for (let x = a + 3; x + 1.8 <= b - 2; x += 6) flat([P(x, 0, 6), P(x + 1.8, 0, 6), P(x + 1.8, 0, FH), P(x + 0.9, 0, FH + 3), P(x, 0, FH)]);
  }
  // pillars with caps, and the arch between them
  for (const x of [G0 - 6, G1]) {
    block(x, -3, x + 6, 3, 1, 0.6, 0, PH);
    block(x - 1, -4, x + 7, 4, 1.2, 0.7, PH, PH + 3);
  }
  const arc = (r, z0) => Array.from({ length: 13 }, (_, k) => { const t = Math.PI * k / 12; return P((G0 + G1) / 2 - Math.cos(t) * r, 0, z0 + Math.sin(t) * 10); });
  const outer = arc((G1 - G0) / 2 + 1, PH + 2), inner = arc((G1 - G0) / 2 + 1, PH - 2).reverse();
  mk("path", { d: poly(outer.concat(inner)) }, g);

  // two satchels by the right pillar
  const sat = (x0, y0, x1, y1, h) => {
    const s = block(x0, y0, x1, y1, 2, 0.8, 0, h);
    mk("path", { class: "nf lo", d: seg(P(x0 + 1, y1, h - 4), P(x1 - 1, y1, h - 4)) + seg(P((x0 + x1) / 2, y1, h - 4), P((x0 + x1) / 2, y1, h - 7)) }, s.g);
    mk("path", { class: "nf", d: seg(P(x0 + 3, (y0 + y1) / 2, h), P(x0 + 3, (y0 + y1) / 2, h + 3)) + seg(P(x0 + 3, (y0 + y1) / 2, h + 3), P(x1 - 3, (y0 + y1) / 2, h + 3)) + seg(P(x1 - 3, (y0 + y1) / 2, h + 3), P(x1 - 3, (y0 + y1) / 2, h)) }, s.g);
  };
  sat(G1 + 7, 6, G1 + 21, 13, 13);
  sat(G1 + 10, 16, G1 + 21, 22, 10);

  // the gate, hinged on the left pillar: pieces in its own (s along, z up) plane
  const pieces = [[[0, 4], [GW, 4], [GW, 7], [0, 7]], [[0, FH - 6], [GW, FH - 6], [GW, FH - 3], [0, FH - 3]], [[0, 4], [2.5, 4], [2.5, FH], [0, FH]], [[GW - 2.5, 4], [GW, 4], [GW, FH], [GW - 2.5, FH]]];
  for (let s = 6; s + 1.8 < GW - 3; s += 5) pieces.push([[s, 7], [s + 1.8, 7], [s + 1.8, FH + 1], [s + 0.9, FH + 4], [s, FH + 1]]);
  const gate = mk("g", {}, svg), els = pieces.map(() => mk("path", { class: "sil" }, gate));
  const sp = spring(AJAR);
  let last = NaN;
  function draw() {
    if (Math.abs(sp.x - last) < 1e-3) return;
    last = sp.x;
    const a = (sp.x * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    pieces.forEach((pc, k) => els[k].setAttribute("d", poly(fillet(pc.map(([u, z]) => P(G0 + 0.5 + u * c, 0.5 + u * s, z)), pc.map(() => 0.6), 3))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over) sp.t = MAX * clamp(1 - (Math.hypot(over[0] - (G0 + G1) / 2, over[1] - 8) - 14) / reach, 0, 1);
    else sp.t = AJAR;
    for (const el of els) el.classList.toggle("hi", sp.t >= 10);
    read.textContent = over ? Math.round(sp.t / 5) * 5 + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -10 || x > L + 10 || y < -40 || y > 75 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "schoolrun",
  means: "A school gate between railings, two satchels by the pillar: the gate swings open onto the path as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [30, 55, 90],
  tour: [[236, 246], [186, 211], [140, 178], null],
  mount,
});
