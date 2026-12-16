/**
 * Moving panorama: a painted scroll of hills wound between two tall spools on
 * a plinth, a crank on top of the near spool. The pointer, moved along the
 * scroll, winds it: the painted hills and the panel seams slide across, and
 * the crank turns with them. At rest the scroll is part-wound and the crank
 * is bright. The slider is the gearing, metres of scroll per sweep.
 *
 * The pattern: a continuous wind (a spring on one offset); the hit is the
 * pointer's screen x between the spools' fixed axes.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, H = 50, Z0 = 6, R = 7, ZT = Z0 + H, OFF0 = 14;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gear = value;
  const C = Cam(45, 0.5, 2.25);
  const ext = [[-13, -12, 0], [W + 13, 12, 0], [-13, 12, 0], [W + 13, -12, 0], [0, 0, ZT + 3], [W, -14, ZT + 12], [W, 14, ZT + 12]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [pr, pi] = rings(-13, -11, W + 13, 11, 6, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, Z0));
  const spool = (x) => {
    put(solid(g), prism(P, front, disc(x, 0, R + 2.6), disc(x, 0, R + 1.4), Z0, Z0 + 2.4));
    put(solid(g), prism(P, front, disc(x, 0, R), null, Z0 + 2.4, ZT - 2.4));
    return solid(g);
  };
  const capL = spool(0);
  put(capL, prism(P, front, disc(0, 0, R + 2.6), disc(0, 0, R + 1.4), ZT - 2.4, ZT));

  // the scroll: a thin plate tangent to both spools, its painted face toward us
  const cv = solid(g);
  put(cv, prism(P, front, rrect(0, R - 1, W, R, 0.4, 4), null, Z0 + 5, ZT - 5));
  const paint = mk("path", { class: "nf lo" }, cv.g);

  const capR = spool(W);
  put(capR, prism(P, front, disc(W, 0, R + 2.6), disc(W, 0, R + 1.4), ZT - 2.4, ZT));
  // the crank: an arm on the cap, a hub, and an upright knob at the arm's end
  const arm = solid(g), hub = solid(g), knob = solid(g);
  put(hub, prism(P, front, disc(W, 0, 2.6, 16), null, ZT, ZT + 3.4));
  const ARM = rings(-1.8, -1.8, 13, 1.8, 1.6, 0.6);
  let knobFirst = null;

  const sp = spring(OFF0);
  let drawn = NaN;
  function draw(off) {
    if (Math.abs(off - drawn) < 1e-3) return;
    drawn = off;
    const pts = [], y = R;
    for (let x = 2; x <= W - 2; x += 2) {
      const s = x + off;
      pts.push(P(x, y, Z0 + 21 + 6 * Math.sin(s * 0.09) + 3 * Math.sin(s * 0.23 + 1)));
    }
    let d = open(pts);
    for (let i = 0; i < 4; i++) {
      const span = W - 6, x = 3 + ((((i * span) / 4 + off * 1.0) % span) + span) % span;
      d += seg(P(x, y, Z0 + 6), P(x, y, ZT - 6));
    }
    paint.setAttribute("d", d);
    const a = off / R;
    put(arm, prism(P, front, turn(ARM[0], a, W, 0), turn(ARM[1], a, W, 0), ZT, ZT + 2));
    const kx = W + 11.5 * Math.cos(a), ky = 11.5 * Math.sin(a);
    put(knob, prism(P, front, disc(kx, ky, 1.9, 16), null, ZT + 2, ZT + 11));
    const kf = Math.cos(a) + Math.sin(a) < 0;
    if (kf !== knobFirst) { knobFirst = kf; if (kf) hub.g.before(knob.g); else knob.g.before(hub.g); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const xL = P(0, 0, Z0 + H / 2)[0], xR = P(W, 0, Z0 + H / 2)[0];
  const yT = P(0, -14, ZT + 12)[1] - 6, yB = P(W, 14, 0)[1] + 6;
  function setOver(p) {
    let on = false;
    if (p && p[1] > yT && p[1] < yB) {
      const t = (p[0] - xL) / (xR - xL);
      if (t > -0.15 && t < 1.15) { on = true; sp.t = OFF0 + clamp(t, 0, 1) * 70 * gear; }
    }
    if (!on) sp.t = OFF0;
    cv.sil.classList.toggle("hi", on);
    knob.sil.classList.toggle("hi", !on);
    read.textContent = on ? (sp.t / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  setOver(null);
  bag.add(pointer(stage, { move: (p) => setOver(p), leave: () => setOver(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gear = v; }, destroy: bag.dispose };
}

hairline({
  name: "panorama",
  means: "A moving panorama: sweep along the scroll and it winds between its spools, the hills slide past and the crank turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 145], [189, 161], [250, 185], null],
  mount,
});
