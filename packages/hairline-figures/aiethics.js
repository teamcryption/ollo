/**
 * AI safety check: a balance on a stepped base, a beam on a pillar, a small
 * robot on the left pan and a shield on the right. The pointer's place along
 * the beam sets the tilt: toward the robot it sinks, toward the shield the
 * shield sinks, at the pillar the beam levels. At rest the shield sits a
 * little low, bright. The slider is the most the beam can tilt.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;

const H = 62, L = 34, HANG = 24, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-48, -14, 0], [48, 14, 0], [-48, 14, 0], [48, -14, 0], [0, 0, H + 4], [-L, 0, H + 14], [L, 0, H + 14], [-L, 0, H - HANG - 14], [L, 0, H - HANG - 14]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  box(g, -22, -14, 22, 14, 0, 4, 5, 1.2);
  box(g, -12, -8, 12, 8, 4, 8, 4, 1);
  box(g, -3, -3, 3, 3, 8, H - 2, 2, 0.8);

  const left = mk("g", {}, g), beamG = mk("g", {}, g), right = mk("g", {}, g);
  const mkPan = (par) => ({ wires: mk("path", { class: "nf lo" }, par), pan: solid(par), load: solid(par), det: mk("path", { class: "nf lo" }, par) });
  const pl = mkPan(left), pr = mkPan(right), beam = solid(beamG), pin = mk("circle", { class: "dot m", r: 2 }, beamG);
  const pp = P(0, 0, H); pin.setAttribute("cx", pp[0]); pin.setAttribute("cy", pp[1]);

  function drawPan(o, cx, cz, robot) {
    const ring = circ(12, 20).map((s) => ({ ...s, u: s.u + cx })), inner = circ(10.6, 20).map((s) => ({ ...s, u: s.u + cx }));
    put(o.pan, prism(P, front, ring, inner, cz, cz + 2));
    const top = P(cx, 0, cz + HANG);
    o.wires.setAttribute("d", seg(top, P(cx - 11, 0, cz + 2)) + seg(top, P(cx + 11, 0, cz + 2)) + seg(top, P(cx, -10, cz + 2)) + seg(top, P(cx, 10, cz + 2)));
    const z = cz + 2;
    if (robot) {
      const body = rings(cx - 5, -4, cx + 5, 4, 2.4, 0.8), head = rings(cx - 4, -3.5, cx + 4, 3.5, 2.2, 0.8);
      const a = prism(P, front, body[0], body[1], z, z + 9), b = prism(P, front, head[0], head[1], z + 10, z + 16);
      put(o.load, { sil: a.sil + b.sil, crease: a.crease + b.crease });
      o.det.setAttribute("d", seg(P(cx - 2, 3.5, z + 13), P(cx + 2, 3.5, z + 13)) + seg(P(cx, 0, z + 16), P(cx, 0, z + 19)));
    } else {
      const prof = fillet([[0, 0], [8, 5], [8, 16], [0, 19], [-8, 16], [-8, 5]], [2, 2, 2, 2, 2, 2], 3);
      const a = prof.map(([u, w]) => P(cx + u, -1.5, z + w)), b = prof.map(([u, w]) => P(cx + u, 1.5, z + w));
      put(o.load, { sil: poly(hull(a.concat(b))), crease: "" });
      const ins = fillet([[0, 3], [5, 6.5], [5, 14.5], [0, 16.5], [-5, 14.5], [-5, 6.5]], [1.5, 1.5, 1.5, 1.5, 1.5, 1.5], 3);
      o.det.setAttribute("d", poly(ins.map(([u, w]) => P(cx + u, 1.5, z + w))));
    }
  }
  const ang = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return; last = t;
    const c = Math.cos(rad(t)), s = Math.sin(rad(t)), pts = [];
    for (const u of [-L - 3, L + 3]) for (const y of [-1.6, 1.6]) for (const w of [-1.6, 1.6]) pts.push(P(u * c + w * s, y, H - u * s + w * c));
    put(beam, { sil: poly(hull(pts)), crease: open([P(-L * c, 1.6, H + L * s + 1.6 * c), P(L * c, 1.6, H - L * s + 1.6 * c)]) });
    drawPan(pl, -L * c, H + L * s - HANG, true);
    drawPan(pr, L * c, H - L * s - HANG, false);
    const hi = Math.abs(t) < 1.5 ? 0 : t > 0 ? 1 : -1;
    beam.sil.classList.toggle("hi", hi === 0); pr.load.sil.classList.toggle("hi", hi === 1); pl.load.sil.classList.toggle("hi", hi === -1);
  }
  // t > 0 lowers the right (shield) end
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H - HANG);
    if (Math.abs(x) > L + 16 || Math.abs(y) > 24) { leave(); return; }
    ang.t = clamp(x / L, -1, 1) * maxT;
    const v = Math.round(ang.t);
    read.textContent = v === 0 ? "level" : Math.abs(v) + "°";
    B.wake();
  }
  function leave() { ang.t = REST; read.textContent = "rest"; B.wake(); }
  ang.x = ang.t = REST; read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxT = v; }, destroy: bag.dispose };
}

hairline({
  name: "aiethics",
  means: "A balance with a robot on one pan and a shield on the other: the beam tilts toward the side under the pointer, level at the pillar.",
  rules: [1, 3, 5, 8],
  range: [6, 14, 20],
  tour: [[142, 119], [200, 150], [266, 181], null],
  mount,
});
