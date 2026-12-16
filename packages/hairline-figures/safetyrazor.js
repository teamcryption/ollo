/**
 * Safety razor: a butterfly-opening razor standing on its twist knob, a
 * knurled handle, a T-bar head with the blade on it and two doors hinged
 * along the middle. The pointer's place across the razor is the twist: the
 * knob turns and the doors open like wings, wider the further right, baring
 * the blade. At rest the doors sit just ajar and the knob is bright, where the
 * hand starts. The slider is how wide the doors open.
 *
 * The pattern: one continuous value (a spring on the twist); the hit is the
 * pointer's screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 64.8, W = 9, L = 15, REST = 0.14, KN = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 4.0);
  fit(C, [[-16, -10, 0], [16, 10, 0], [16, -10, 0], [-16, 10, 0], [-16, -9, HZ + 10], [16, 9, HZ + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const knob = solid(g);
  put(knob, prism(P, front, circ(4.4, 32), circ(3.6, 32), 0, KN));
  const marks = mk("path", { class: "nf lo" }, knob.g);
  put(solid(g), prism(P, front, circ(3.2, 32), null, KN, 58));
  const half = run(circ(3.2, 32), front);
  let knurl = "";
  for (let z = 14; z <= 52; z += 4.75) knurl += open(ringAt(P, half, z));
  mk("path", { class: "nf lo", d: knurl }, g);
  put(solid(g), prism(P, front, circ(2.4, 24), null, 58, 61));
  const [tr, ti] = rings(-L, -3.5, L, 3.5, 2, 0.6);
  put(solid(g), prism(P, front, tr, ti, 61, 64));
  const [blr, bli] = rings(-L - 1.5, -5.5, L + 1.5, 5.5, 1, 0.4);
  put(solid(g), prism(P, front, blr, bli, 64, 64.6));
  const doors = [-1, 1].map((s) => ({ s, sil: mk("path", { class: "sil" }, g), cr: null }));
  doors.forEach((d) => { d.cr = mk("path", { class: "nf lo" }, d.sil.parentNode); });
  // keep each door's crease right after its own silhouette
  doors[0].sil.after(doors[0].cr);

  const face = fillet([[-L, 0], [L, 0], [L, W], [-L, W]], [0.6, 0.6, 2.6, 2.6], 4);
  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const th = t * wide * (Math.PI / 180), c = Math.cos(th), sn = Math.sin(th);
    for (const d of doors) {
      const topF = face.map(([u, w]) => P(u, d.s * w * c, HZ + w * sn));
      const botF = face.map(([u, w]) => P(u, d.s * (w * c + 0.9 * sn), HZ + w * sn - 0.9 * c));
      d.sil.setAttribute("d", poly(hull(topF.concat(botF))));
      d.cr.setAttribute("d", poly(topF));
    }
    let m = "";
    for (let i = 0; i < 6; i++) {
      const a = t * Math.PI + (i / 6) * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a);
      if (front({ u: cx, v: sy, nu: cx, nv: sy })) m += seg(P(4.4 * cx, 4.4 * sy, 1.8), P(4.4 * cx, 4.4 * sy, KN - 1.8));
    }
    marks.setAttribute("d", m);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function twist(t) {
    sp.t = t === null ? REST : t;
    knob.sil.classList.toggle("hi", t === null);
    doors.forEach((d) => d.sil.classList.toggle("hi", t !== null));
    read.textContent = t === null ? "rest" : Math.round(t * 180) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => twist(sx < 50 || sx > 350 || sy < 10 || sy > 310 ? null : clamp((sx - 110) / 180, 0, 1)),
    leave: () => twist(null),
  }));
  bag.add(() => svg.replaceChildren());
  twist(null);
  return { set: (v) => { wide = v; drawn = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "safetyrazor",
  means: "A butterfly safety razor: twisting the knob opens the two doors like wings over the blade, wider the further right the pointer is.",
  rules: [1, 3, 5, 8],
  range: [50, 75, 90],
  tour: [[150, 120], [228, 84], [300, 170], null],
  mount,
});
