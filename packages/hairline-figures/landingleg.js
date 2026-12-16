/**
 * Landing leg: the base of a rocket stage over its engine bell, with four
 * folding legs, each a tapered strut on a hinge with a piston and a foot pad.
 * The pointer moving down the stage unfolds the legs on a spring, from stowed
 * against the body to planted on the ground. At rest they are part open and
 * the front-left leg is bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous angle (a spring on one number); the hit is a
 * band of screen y measured on the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, hull, open, poly, prism, proj, rad, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 16, ZB = 24, TOPZ = 104, HZ = 28, LL = 62, AREST = 72;
const AMAX = Math.round((Math.acos(-(HZ - 1) / LL) * 180) / Math.PI);
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const far = R + 1 + LL * Math.sin(rad(AMAX)) + 4;
  fit(C, [[far, 0, 0], [-far, 0, 0], [0, far, 0], [0, -far, 0], [0, 0, TOPZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const leg = (deg) => {
    const a = rad(deg), d = [Math.cos(a), Math.sin(a)], t = [-d[1], d[0]];
    // a back leg stands behind its piston, a front leg in front of it
    const back = d[0] + d[1] < 0, l = { d, t };
    if (back) { l.plate = mk("path", { class: "sil" }, g); l.pad = solid(g); l.piston = mk("path", { class: "nf sil" }, g); }
    else { l.piston = mk("path", { class: "nf sil" }, g); l.plate = mk("path", { class: "sil" }, g); l.pad = solid(g); }
    return l;
  };
  const legs = [leg(180), leg(270)];
  // the engine bell, then the body
  const foot = circ(11, 40), top = circ(5, 24);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 8).concat(ringAt(P, top, ZB)))), crease: open(ringAt(P, run(circ(10, 40), front), 8)) });
  put(solid(g), prism(P, front, circ(R, 64), circ(R - 1.2, 64), ZB, TOPZ));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R, 64), front), 70)) }, g);
  legs.push(leg(0), leg(90));
  const fav = legs[3];

  let drawn = NaN;
  function draw(phi) {
    if (Math.abs(phi - drawn) < 0.01) return;
    drawn = phi;
    const f = rad(phi);
    for (const l of legs) {
      const W = (s, w, z0) => {
        const x = R + 1 + s * Math.sin(f), z = z0 + s * Math.cos(f);
        return P(x * l.d[0] + w * l.t[0], x * l.d[1] + w * l.t[1], z);
      };
      l.plate.setAttribute("d", poly(fillet([W(0, -7, HZ), W(LL, -2.6, HZ), W(LL, 2.6, HZ), W(0, 7, HZ)], [2, 1.2, 1.2, 2])));
      const tip = R + 1 + LL * Math.sin(f), tz = HZ + LL * Math.cos(f);
      put(l.pad, prism(P, front, disc(tip * l.d[0], tip * l.d[1], 4), disc(tip * l.d[0], tip * l.d[1], 3.2), tz - 1.6, tz));
      const m = 0.42 * LL;
      l.piston.setAttribute("d", seg(P(R * l.d[0], R * l.d[1], 76), W(m, 0, HZ)));
    }
  }

  const sp = spring(AREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  fav.plate.classList.add("hi");

  const x0 = P(0, 0, 0)[0], yA = P(0, 0, 90)[1], yZ = P(0, 0, 0)[1];
  const yT = P(0, 0, TOPZ + 3)[1] - 10, yB = P(far, far, 0)[1];
  function aim(phi) {
    sp.t = phi == null ? AREST : phi;
    read.textContent = phi == null ? "rest" : Math.round(phi) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = Math.abs(p[0] - x0) < 150 && p[1] > yT && p[1] < yB;
      aim(inside ? Math.round(clamp((p[1] - yA) / (yZ - yA), 0, 1) * AMAX) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "landingleg",
  means: "The base of a rocket stage: move down it and the four landing legs unfold from stowed until their feet meet the ground.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 90], [200, 250], [180, 175], null],
  mount,
});
