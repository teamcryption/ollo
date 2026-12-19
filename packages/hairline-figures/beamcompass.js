/**
 * Beam compass: a trammel lying over a sheet of paper, a long beam carrying
 * two heads, each with a thumbscrew on top: a needle leg pinned at the centre
 * and a pencil leg that slides along the beam. The pointer is where the
 * pencil should be: the beam swings round the needle toward it and the
 * pencil head slides out to its radius, drawing the arc behind it. At rest
 * the beam lies across the sheet with a short arc drawn, bright. The slider
 * is how quickly the beam follows.
 *
 * The pattern: a continuous aim (spotlights) in polar terms; the hit is on
 * the paper's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PW = 70, PD = 56, BZ = 14, RMIN = 18, RMAX = 54, REST = [-0.55, 40], SWEEP = 1.1;
const rot = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
const ringZ = (P, x, y, z, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x + r * Math.cos(t), y + r * Math.sin(t), z); });
const leg = (P, x, y, r, z1, tip) => poly(hull(ringZ(P, x, y, BZ, r).concat(ringZ(P, x, y, z1, r), ringZ(P, x, y, 0, tip))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-PW, -PD, -2], [PW, PD, -2], [PW, -PD, -2], [-PW, PD, -2], [0, 0, BZ + 9]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PW, -PD, PW, PD, 4, 2);
  put(solid(g), prism(P, front, pr, pi, -2, 0));
  const arc = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "sil", d: leg(P, 0, 0, 1.8, 4, 0.2) }, g);
  const pencil = mk("path", { class: "sil" }, g), lead = mk("path", { class: "nf lo" }, g);
  const beam = solid(g), screws = [solid(g), solid(g)];

  const ph = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), rr = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const a = ph.x, r = rr.x, key = a.toFixed(3) + "," + r.toFixed(2);
    if (key === last) return;
    last = key;
    const pts = [];
    for (let i = 0; i <= 24; i++) { const t = a - SWEEP / 2 + (SWEEP * i) / 24; pts.push(P(r * Math.cos(t), r * Math.sin(t), 0.1)); }
    arc.setAttribute("d", open(pts));
    const qx = r * Math.cos(a), qy = r * Math.sin(a);
    pencil.setAttribute("d", leg(P, qx, qy, 2.4, 5, 0.5));
    lead.setAttribute("d", poly(ringZ(P, qx, qy, 5, 2.4)));
    put(beam, prism(P, front, rot(rrect(-9, -2.6, RMAX + 10, 2.6, 2, 4), a), rot(rrect(-8.2, -1.8, RMAX + 9.2, 1.8, 1.4, 4), a), BZ, BZ + 4));
    [[0, 0], [qx, qy]].forEach(([x, y], k) => {
      const [sr, si] = rings(x - 3, y - 3, x + 3, y + 3, 3, 0.8);
      put(screws[k], prism(P, front, sr, si, BZ + 4, BZ + 8));
    });
    if (qx + qy < 0) screws[0].g.after(screws[1].g); else screws[1].g.after(screws[0].g);
  }
  const B = register(stage, (dt) => { const m1 = stepS(ph, dt), m2 = stepS(rr, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, txt = "rest";
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) < PW + 12 && Math.abs(y) < PD + 12 && Math.hypot(x, y) > 6) {
        t = [Math.atan2(y, x), clamp(Math.hypot(x, y), RMIN, RMAX)];
        txt = (t[1] / 4).toFixed(1) + " cm";
      }
    }
    const d = t[0] - ph.t;
    ph.t += Math.atan2(Math.sin(d), Math.cos(d));
    rr.t = t[1];
    read.textContent = txt;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { ph.k = rr.k = 100 * v; ph.c = rr.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "beamcompass",
  means: "A beam compass on paper: the beam swings round its needle and the pencil slides out to the pointer, drawing an arc.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[149, 204], [236, 128], [222, 236], null],
  mount,
});
