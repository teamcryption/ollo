/**
 * Vertical axis wind turbine: a round plinth, a mast and a rotor of three
 * twisted blades held on two rings of struts, a cap on the mast's top. The
 * pointer is the wind: the nearer it comes, the further the rotor winds
 * round on its spring, and the blades are bright. At rest the rotor stands
 * a little turned and the cap is bright. The slider is how far it winds.
 *
 * The pattern: one continuous value (terrain's spring) from the pointer's
 * distance on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 19, Z0 = 26, Z1 = 78, TW = 0.55, REST = 0.35, REACH = 110;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-24, -24, 0], [24, 24, 0], [-R - 3, R + 3, Z1 + 6], [R + 3, -R - 3, Z1 + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(20, 48), circ(18.4, 48), 0, 4));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.8, 32), 4, 12));
  const BL = rings(-1.8, -6, 1.8, 6, 1.4, 0.6);
  const rotor = mk("g", {}, g);
  const blades = [0, 1, 2].map(() => ({ g: mk("g", {}, rotor) }));
  const mast = mk("g", {}, rotor);
  put(solid(mast), prism(P, front, circ(2, 20), null, 12, Z1 + 2));
  const struts = mk("path", { class: "nf sil" }, mast);
  const cap = solid(mast);
  put(cap, prism(P, front, circ(3.6, 24), circ(2.8, 24), Z1 + 2, Z1 + 5));
  for (const b of blades) { b.sil = mk("path", { class: "sil" }, b.g); b.cr = mk("path", { class: "nf lo" }, b.g); }

  const sp = spring(0);
  let drawn = NaN;
  function draw(t) {
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const a0 = REST + t * Math.PI * 2 * 1.4 * reach;
    const sl = [];
    const order = blades.map((b, k) => {
      const a = a0 + (k * Math.PI * 2) / 3, cx = R * Math.cos(a), cy = R * Math.sin(a);
      const cx1 = R * Math.cos(a + TW), cy1 = R * Math.sin(a + TW);
      const bot = turn(BL[0], a, cx, cy), top = turn(BL[0], a + TW, cx1, cy1), ti = turn(BL[1], a + TW, cx1, cy1);
      b.sil.setAttribute("d", poly(hull(ringAt(P, bot, Z0).concat(ringAt(P, top, Z1)))));
      b.cr.setAttribute("d", open(ringAt(P, run(ti, front), Z1)));
      for (const [z, f] of [[Z0 + 8, 0.15], [Z1 - 8, 0.85]]) {
        const aa = a + TW * f;
        sl.push(seg(P(2 * Math.cos(aa), 2 * Math.sin(aa), z), P((R - 1.4) * Math.cos(aa), (R - 1.4) * Math.sin(aa), z)));
      }
      return { b, d: Math.cos(a + TW / 2) + Math.sin(a + TW / 2) };
    });
    struts.setAttribute("d", sl.join(""));
    // far blades first, then the mast, then the near blades
    order.sort((p, q) => p.d - q.d);
    for (const o of order) if (o.d < 0) rotor.append(o.b.g);
    rotor.append(mast);
    for (const o of order) if (o.d >= 0) rotor.append(o.b.g);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(p) {
    sp.t = p;
    const on = p > 0;
    for (const b of blades) b.sil.classList.toggle("hi", on);
    cap.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(30 + p * 220) + "rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      set(d > REACH ? 0 : clamp(1.08 - d / REACH, 0.12, 1));
    },
    leave: () => set(0),
  }));
  bag.add(() => svg.replaceChildren());
  set(0);
  draw(0);
  return { set: (v) => { reach = v; drawn = NaN; draw(sp.x); }, destroy: bag.dispose };
}

hairline({
  name: "verticalturbine",
  means: "A vertical axis wind turbine: its twisted blades wind round faster the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[196, 95], [108, 248], [250, 262], null],
  mount,
});
