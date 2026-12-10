/**
 * Fire finder: a round map table on a pedestal, ringed by a sighting ring
 * that carries a low rear peep and a tall front sight with its hair. A smoke
 * is plotted on the map. The pointer turns the ring to face it: the sights
 * swing round on a spring, and the read-out gives the bearing. At rest the
 * sights lie on the plotted smoke, which is the bright mark. The slider is
 * how quickly the ring follows.
 *
 * The pattern: a continuous aim on a spring; the hit is on the table's plane.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const RT = 48, ZT = 36, ZS = ZT + 5, RR = 43, FIRE = rad(-115), FR = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, ZS + 18], [-RT, RT, ZS + 18], [-RT, -RT, ZS + 18], [RT, RT, ZS]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(20, 48), circ(18.4, 48), 0, 4));
  put(solid(g), prism(P, front, circ(7, 28), circ(6, 28), 4, ZT));
  put(solid(g), prism(P, front, circ(RT, 72), circ(RT - 2, 72), ZT, ZS));
  mk("path", { d: poly(circ(RR, 72).map((q) => P(q.u, q.v, ZS))), class: "nf lo" }, g);
  mk("path", { d: seg(P(-30, 0, ZS), P(30, 0, ZS)) + seg(P(0, -30, ZS), P(0, 30, ZS)), class: "nf lo" }, g);
  const line = mk("path", { class: "nf dash" }, g);
  const fire = mk("circle", { r: 2.6, class: "dot" }, g);
  place(fire, P(FR * Math.cos(FIRE), FR * Math.sin(FIRE), ZS));
  const sights = [[9, 2.4, 9, false], [8, 2, 20, true]].map(([w, t, h, tall]) => {
    const grp = mk("g", {}, g), s = solid(grp);
    return { grp, s, w, t, h, tall, win: tall ? mk("path", { class: "nf lo" }, grp) : mk("path", { class: "nf lo" }, grp) };
  });
  const sp = spring(FIRE, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function plate(o, th) {
    const c = [RR * Math.cos(th), RR * Math.sin(th)], T = [-Math.sin(th), Math.cos(th)], R = [Math.cos(th), Math.sin(th)];
    const tr = (ring) => ring.map((q) => ({ u: c[0] + q.u * T[0] + q.v * R[0], v: c[1] + q.u * T[1] + q.v * R[1], nu: q.nu * T[0] + q.nv * R[0], nv: q.nu * T[1] + q.nv * R[1] }));
    const ring = tr(rrect(-o.w / 2, -o.t / 2, o.w / 2, o.t / 2, 0.9, 4)), inner = tr(rrect(-o.w / 2 + 0.5, -o.t / 2 + 0.5, o.w / 2 - 0.5, o.t / 2 - 0.5, 0.5, 4));
    put(o.s, prism(P, front, ring, inner, ZS, ZS + o.h));
    const q = (u, z) => P(c[0] + u * T[0], c[1] + u * T[1], z);
    o.win.setAttribute("d", o.tall
      ? poly([q(-2.4, ZS + 5), q(2.4, ZS + 5), q(2.4, ZS + 17), q(-2.4, ZS + 17)]) + seg(q(0, ZS + 5), q(0, ZS + 17))
      : poly(circ(1.3, 12).map((p) => q(p.u, ZS + 6 + p.v))));
    return c[0] + c[1];
  }
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const dr = plate(sights[0], sp.x + Math.PI), df = plate(sights[1], sp.x);
    if (df > dr) sights[0].grp.after(sights[1].grp); else sights[1].grp.after(sights[0].grp);
    line.setAttribute("d", seg(P(-RR * Math.cos(sp.x), -RR * Math.sin(sp.x), ZS), P(RR * Math.cos(sp.x), RR * Math.sin(sp.x), ZS)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(xy) {
    over = !!xy;
    let t = xy ? Math.atan2(xy[1], xy[0]) : FIRE;
    while (t - sp.t > Math.PI) t -= 2 * Math.PI;
    while (t - sp.t < -Math.PI) t += 2 * Math.PI;
    sp.t = t;
    sights[1].s.sil.classList.toggle("hi", over);
    fire.setAttribute("class", over ? "dot m" : "dot");
    const deg = Math.round((((t * 180) / Math.PI) % 360 + 450) % 360);
    read.textContent = over ? `${String(deg).padStart(3, "0")}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZS), r = Math.hypot(x, y); aim(r > 100 || r < 4 ? null : [x, y]); },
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
  name: "firefinder",
  means: "A fire finder: the pointer turns the sighting ring around the map table onto the smoke, and the read-out gives the bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[128, 108], [128, 180], [200, 191], null],
  mount,
});
