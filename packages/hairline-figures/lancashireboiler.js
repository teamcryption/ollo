/**
 * Lancashire boiler: a long riveted shell lying on its brick setting, two
 * flue mouths in its front end plate, a safety valve and a pressure gauge on
 * top. As the pointer nears, the gauge's needle rises round its dial. At rest
 * the needle sits low and the dial's rim is bright. The slider is the full
 * scale the needle can reach.
 *
 * The pattern: a continuous nearness (spring); the hit is the distance to the
 * shell's rest centre on screen, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, rad,
  disposer, flatDot, mk, place, pointer, put, register, solid, spring, stepS,
} = HL;

const L = 130, CY = 20, R = 20, CZ = 30, GX = L - 22, GZ = CZ + R + 12, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-4, -4, 0], [L + 4, 44, 0], [L + 4, -4, 0], [-4, 44, 0], [0, CY, CZ + R], [GX, CY, GZ + 8], [L, CY + R, CZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-4, -4, L + 4, 44, 4, 2);
  put(solid(g), prism(P, front, sr, si, 0, CZ - 6));
  const ring = (x, r, n = 48, t0 = 0, t1 = 360) => Array.from({ length: n + 1 }, (_, i) => {
    const t = rad(t0 + ((t1 - t0) * i) / n);
    return P(x, CY + r * Math.cos(t), CZ + r * Math.sin(t));
  });
  mk("path", { d: poly(hull(ring(0, R).concat(ring(L, R)))), class: "sil" }, g);
  mk("path", { d: poly(ring(L, R)), class: "nf" }, g);
  for (const dy of [-8, 8]) mk("path", { d: poly(Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(L, CY + dy + 5.5 * Math.cos(t), CZ - 3 + 5.5 * Math.sin(t)); })), class: "nf lo" }, g);
  // rivet seams: a dim line round each ring of plates, with rivet heads on it
  for (const x of [22, 44, 66, 88]) {
    mk("path", { d: "M" + ring(x, R, 16, -40, 120).map((q) => q.join(",")).join("L"), class: "nf lo" }, g);
    for (let t = -30; t <= 110; t += 20) { const t2 = rad(t); place(flatDot(g, C, 0.75, "dot off"), P(x + 2, CY + R * Math.cos(t2), CZ + R * Math.sin(t2))); }
  }
  // safety valve, then the gauge's stem and dial
  const [vr, vi] = rings(52, CY - 4, 60, CY + 4, 3, 1);
  put(solid(g), prism(P, front, vr, vi, CZ + R - 2, CZ + R + 8));
  const [gr, gi] = rings(GX - 1.5, CY - 1.5, GX + 1.5, CY + 1.5, 0.8, 0.5);
  put(solid(g), prism(P, front, gr, gi, CZ + R - 2, GZ - 6));
  const dial = mk("path", { class: "sil hi", d: poly(Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return P(GX + 7 * Math.cos(t), CY + 1, GZ + 7 * Math.sin(t)); })) }, g);
  const needle = mk("path", { class: "nf" }, g);

  const p = spring(REST);
  let last = NaN;
  function draw(v) {
    if (Math.abs(v - last) < 0.0005) return;
    last = v;
    const a = rad(225 - 270 * v * full);
    needle.setAttribute("d", seg(P(GX, CY + 1.2, GZ), P(GX + 5.5 * Math.cos(a), CY + 1.2, GZ + 5.5 * Math.sin(a))));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(p, dt); draw(p.x); return m; });
  bag.add(B.unregister);

  const mid = P(L / 2, CY, CZ);
  function aim(pt) {
    let f = -1;
    if (pt) {
      const d = Math.hypot(pt[0] - mid[0], (pt[1] - mid[1]) * 1.4);
      if (d < 200) f = 1 - clamp((d - 30) / 150, 0, 1);
    }
    p.t = f < 0 ? REST : REST + (1 - REST) * f;
    read.textContent = f < 0 ? "rest" : Math.round(200 * p.t * full) + "psi";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "lancashireboiler",
  means: "A long riveted Lancashire boiler on its setting: as the pointer nears, the pressure gauge's needle rises round the dial.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.75, 1],
  tour: [[200, 160], [230, 175], [170, 150], null],
  mount,
});
