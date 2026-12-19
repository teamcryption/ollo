/**
 * Fresnel lens: a lighthouse optic on its pedestal, a glass drum ringed with
 * prism bands above and below a belt of four bull's-eye panels, under a vented
 * cap. The pointer is where the light should go: the drum turns on a spring
 * until a panel faces it, and that panel is bright. At rest the drum stands
 * turned a little off the viewer, one panel bright. The slider is how quickly
 * it follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 20, ZB = 15, ZT = 55, ZC = 35, REST = rad(20);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const zf = Math.sqrt(1 - C.k * C.k), VA = Math.atan2(Math.cos(C.az) * zf, Math.sin(C.az) * zf);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [0, 0, ZT + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(17, 48), circ(15.6, 48), 0, 9));
  put(solid(g), prism(P, front, circ(23, 64), circ(21.6, 64), 9, ZB));
  put(solid(g), prism(P, front, circ(R, 64), null, ZB, ZT));
  // the prism bands: dim front arcs round the drum
  const bands = [19, 23, 27, 43, 47, 51].map((z) => ringAt(P, run(circ(R + 0.1, 64), front), z));
  mk("path", { class: "nf lo", d: bands.map(open).join("") }, g);
  const panels = [0, 1, 2, 3].map(() => ({ rings: [0, 1, 2].map((i) => mk("path", { class: i === 2 ? "nf" : "nf lo" }, g)) }));
  put(solid(g), prism(P, front, circ(23, 64), circ(21.6, 64), ZT, ZT + 3));
  const vent = circ(13, 48), tip = circ(3, 24);
  put(solid(g), { sil: poly(hull(ringAt(P, vent, ZT + 3).concat(ringAt(P, tip, ZT + 13)))), crease: "" });

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, act = 0;

  /** A bull's-eye: three rings wrapped on the drum round the panel's middle. */
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    panels.forEach((pn, k) => {
      const phi = sp.x + (k * Math.PI) / 2;
      pn.rings.forEach((el, i) => {
        const rr = 3 + i * 3.4, pts = [];
        for (let j = 0; j < 36; j++) {
          const t = (j / 36) * Math.PI * 2, a = phi + (rr * Math.cos(t)) / R;
          pts.push({ p: P((R + 0.3) * Math.cos(a), (R + 0.3) * Math.sin(a), ZC + rr * Math.sin(t)), f: Math.cos(a - VA) > 0.02 });
        }
        const vis = run(pts, (q) => q.f).map((q) => q.p);
        el.setAttribute("d", vis.length === 36 ? poly(vis) : vis.length > 1 ? open(vis) : "");
      });
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a) {
    // turn the nearest panel to a, the short way round
    const quarter = Math.PI / 2, base = a === null ? REST : a;
    let best = 0, bd = Infinity;
    for (let k = 0; k < 4; k++) { const d = Math.abs(wrap(base - k * quarter - sp.t)); if (d < bd) { bd = d; best = k; } }
    sp.t = sp.t + wrap(base - best * quarter - sp.t);
    act = best;
    panels.forEach((pn, k) => pn.rings[2].classList.toggle("hi", k === act));
    const deg = ((Math.round((base * 180) / Math.PI) % 360) + 360) % 360;
    read.textContent = a === null ? "rest" : deg + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      aim(r < 8 || r > 110 ? null : Math.atan2(y, x));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fresnellens",
  means: "A lighthouse Fresnel lens: the drum turns on its pedestal until a bull's-eye panel faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 230], [270, 220], [210, 270], null],
  mount,
});
