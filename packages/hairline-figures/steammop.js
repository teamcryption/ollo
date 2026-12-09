/**
 * Steam mop: a flat rectangular mop head on a swivel joint, a pole leaning
 * back from it with a water tank on its lower half and a grip on top. The
 * head swivels on a spring to point at the pointer, held to the joint's
 * reach, and steam rises from its two ends. At rest the head sits a little
 * turned, two short wisps over it, the head bright. The slider is how high
 * the steam rises.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle) and one lift
 * (tween); the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rrect, run, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.35, MAXS = 1.2, TOPP = [-30, 8, 62], HEAD = rrect(-18, -6.5, 18, 6.5, 4.5, 10), HEADI = rrect(-16.8, -5.3, 16.8, 5.3, 3.3, 10);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrapHalf = (a) => a - Math.PI * Math.round(a / Math.PI);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], TOPP, [TOPP[0] - 3, TOPP[1] - 3, TOPP[2] + 4], [18, 18, 34], [-18, 18, 34], [18, -18, 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const head = solid(g);
  head.sil.classList.add("hi");
  put(solid(g), prism(P, front, circ(2.6, 20), circ(1.8, 20), 3, 6.5));
  const steam = [mk("path", { class: "nf lo" }, g), mk("path", { class: "nf lo" }, g)];
  // the pole: a leaning tube, the tank on its lower half and a grip at its top
  const along = (t) => [TOPP[0] * t, TOPP[1] * t, 6.5 + (TOPP[2] - 6.5) * t];
  const tube = (t0, t1, r, cls) => {
    const a = along(t0), b = along(t1), ra = circ(r, 24), pts = ra.map((q) => P(a[0] + q.u, a[1] + q.v, a[2])).concat(ra.map((q) => P(b[0] + q.u, b[1] + q.v, b[2])));
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(pts)));
    s.cr.setAttribute("d", r > 2 ? open(run(circ(r - 1, 24), front).map((q) => P(b[0] + q.u, b[1] + q.v, b[2]))) : "");
    if (cls) s.sil.classList.add(cls);
    return s;
  };
  tube(0, 1, 1.4);
  tube(0.2, 0.52, 4.6);
  tube(0.88, 1, 2.4);

  const sp = spring(REST), lift = tween(0);
  let lastA = NaN, lastL = NaN;
  function drawHead(a) {
    if (a === lastA) return;
    lastA = a;
    put(head, prism(P, front, turn(HEAD, a), turn(HEADI, a), 0, 3));
  }
  function drawSteam(a, l) {
    const h = 7 + 20 * l;
    steam.forEach((el, k) => {
      const e = k ? 13 : -13, x0 = e * Math.cos(a), y0 = e * Math.sin(a), pts = [];
      for (let i = 0; i <= 12; i++) { const z = 5 + (h * i) / 12; pts.push(P(x0 + 1.8 * Math.sin(i * 0.9 + k), y0 - 1.2 * Math.sin(i * 0.9 + k), z)); }
      el.setAttribute("d", open(pts));
    });
  }
  function draw(a, l) {
    drawHead(a);
    if (a !== lastL || l !== draw.l) { draw.l = l; lastL = a; drawSteam(a, l); }
  }
  draw(REST, 0);

  const B = register(stage, (dt, now) => {
    const m = stepS(sp, dt);
    draw(sp.x, tval(lift, now));
    return m || !tdone(lift, now);
  });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    const now = performance.now();
    let d = 0;
    if (over) {
      d = clamp(wrapHalf(Math.atan2(over[1], over[0]) - REST), -MAXS, MAXS);
      sp.t = REST + d;
    } else sp.t = REST;
    tset(lift, over ? high : 0, now, 0);
    read.textContent = over ? Math.round((d * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x, y);
      over = r > 70 || r < 2 ? null : [x, y];
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { high = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "steammop",
  means: "A steam mop: the head swivels on its joint to point at the pointer and steam rises from its two ends.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[245, 291], [110, 240], [160, 300], null],
  mount,
});
