/**
 * Bowl feeder: a vibratory bowl on its drive base, a spiral track climbing
 * the inside wall and a chute leaving the rim. Parts sit on the track; as the
 * pointer nears the bowl they climb the spiral and drop out along the chute.
 * At rest the parts are spread up the track, the leading one bright. The
 * slider is how hard the bowl shakes (how far the parts climb).
 *
 * The pattern: one continuous value (a spring) from the pointer's distance on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const R = 46, ZB = 8, ZT = 34, TURNS = 2.2, TE = -1.05, CL = 0.36;
const REST = [0.02, 0.09, 0.15, 0.26, 0.33, 0.41, 0.5, 0.57, 0.68, 0.74, 0.86];
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.4);
  const cx = Math.cos(TE), cy = Math.sin(TE);
  fit(C, [[-R, -R, ZB - 14], [R, R, ZB - 14], [R, -R, ZT], [-R, R, 0], [(R + 24) * cx, (R + 24) * cy, ZT]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the drive base, then the bowl: tapered wall, rim, and its inner lip
  put(solid(g), prism(P, front, circ(27, 48), circ(25.5, 48), ZB - 14, ZB));
  const bowl = solid(g);
  bowl.sil.setAttribute("d", poly(hull(ringAt(P, circ(R - 7, 64), ZB).concat(ringAt(P, circ(R, 64), ZT)))));
  bowl.cr.setAttribute("d", poly(ringAt(P, circ(R, 64), ZT)) + poly(ringAt(P, circ(R - 2.2, 64), ZT)));
  bowl.cr.setAttribute("class", "nf lo");

  // the spiral track on the inside wall, drawn only where the rim lets it be seen
  const th = (u) => TE - (1 - u) * TURNS * Math.PI * 2;
  const at = (u, e = 2) => { const r = R - 2.6 - e - 3 * (1 - u), a = th(u); return [r * Math.cos(a), r * Math.sin(a), ZB + 3 + (ZT - ZB - 4) * u]; };
  const seen = ([x, y, z]) => {
    if (x * V[0] + y * V[1] > 0) return false;
    const t = (ZT - z) / V[2];
    return Math.hypot(x + t * V[0], y + t * V[1]) < R - 2.4;
  };
  let d = "";
  for (const e of [0, 4.5]) {
    let runPts = [];
    for (let i = 0; i <= 300; i++) {
      const p = at(i / 300, e);
      if (seen(p)) runPts.push(P(...p));
      else { if (runPts.length > 1) d += open(runPts); runPts = []; }
    }
    if (runPts.length > 1) d += open(runPts);
  }
  mk("path", { class: "nf lo", d }, g);

  // the chute: a short trough leaving the rim, outward along TE
  const ch = rrect(R - 6, -5, R + 24, 5, 2.5, 6).map((q) => ({
    u: q.u * cx - q.v * cy, v: q.u * cy + q.v * cx, nu: q.nu * cx - q.nv * cy, nv: q.nu * cy + q.nv * cx,
  }));
  const chIn = rrect(R - 5, -3.8, R + 23, 3.8, 1.5, 6).map((q) => ({
    u: q.u * cx - q.v * cy, v: q.u * cy + q.v * cx, nu: q.nu * cx - q.nv * cy, nv: q.nu * cy + q.nv * cx,
  }));
  put(solid(g), prism(P, front, ch, chIn, ZT - 4, ZT - 1));

  // the parts: dots on the track, or out on the chute past the top
  const dots = REST.map(() => mk("circle", { class: "dot m", r: 2.8 }, g));
  const s = spring(0);
  let last = NaN, out = 0;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    out = 0;
    let lead = -1, lu = -1;
    REST.forEach((u0, i) => {
      const u = u0 + s.x * CL;
      let p;
      if (u >= 1) { out++; const k = Math.min(u - 1, 0.18) / 0.18; p = [(R - 2 + 22 * k) * cx, (R - 2 + 22 * k) * cy, ZT - 1]; }
      else p = at(u);
      const vis = u >= 1 || seen(p);
      place(dots[i], P(...p));
      dots[i].setAttribute("r", vis ? 2.8 : 0);
      if (vis && u > lu) { lu = u; lead = i; }
    });
    dots.forEach((el, i) => el.setAttribute("class", i === lead ? "dot" : "dot m"));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  let near = false;
  function aim(t, on) {
    s.t = t; near = on;
    read.textContent = on ? `${REST.filter((u) => u + t * CL >= 1).length} out` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT), r = Math.hypot(x, y);
      if (r > R + 70) return aim(0, false);
      aim(amp * clamp(1 - (r - R * 0.5) / 90, 0.2, 1), true);
    },
    leave: () => aim(0, false),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(0, false);
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "bowlfeeder",
  means: "A vibratory bowl feeder: as the pointer nears the bowl, the parts climb its spiral track and drop out along the chute.",
  rules: [3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[300, 120], [197, 100], [120, 140], null],
  mount,
});
