/**
 * Tabla: a pair of hand drums on ring cushions, a wide metal bayan behind and
 * a narrow wooden dayan in front, each laced with straps from the head to the
 * foot, each head with a dark spot (the bayan's off centre). The pointer is a
 * hand over the heads: the head nearest it flexes, deepest under the hand and
 * fading with distance, and the other gives a little. At rest the dayan head
 * is bright. The slider is how deep a head gives.
 *
 * The pattern: a continuous press (terrain's spring, on a depth); the hit is
 * on each head's own resting plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const CU = 4;
// profile [radius, height] from foot to head; spot offset; pitch range
const DRUMS = [
  { name: "bayan", x: 0, y: 0, prof: [[10, 0], [15.5, 5], [18, 12], [17, 18], [15, 21]], spot: [-4, -3, 4.2], hz: [86, 140], straps: 10 },
  { name: "dayan", x: 40, y: 22, prof: [[11, 0], [12.2, 12], [11.6, 24], [10, 31]], spot: [0, 0, 3.6], hz: [290, 380], straps: 12 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 3.8);
  fit(C, [[-24, -24, 0], [62, 44, 0], [62, -24, 0], [-24, 44, 0], [0, 0, 26], [40, 22, 36]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const drums = DRUMS.map((d, k) => {
    const grp = mk("g", {}, g), R = d.prof[d.prof.length - 1][0], top = CU + d.prof[d.prof.length - 1][1];
    // the ring cushion: a low round pad, its hole a dim ring
    put(solid(grp), prism(P, front, disc(d.x, d.y, d.prof[0][0] + 5), disc(d.x, d.y, d.prof[0][0] + 3.5), 0, CU));
    const pts = [];
    for (const [r, z] of d.prof) pts.push(...ringAt(P, disc(d.x, d.y, r), CU + z));
    const body = mk("path", { d: poly(hull(pts)), class: "sil" }, grp);
    // straps: head rim to foot, on the near side only
    let s = "";
    for (let i = 0; i < d.straps; i++) {
      const t = (i / d.straps) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
      if (c + sn < 0.25) continue;
      const line = d.prof.map(([r, z]) => P(d.x + r * c * 0.98, d.y + r * sn * 0.98, CU + z));
      s += "M" + line.map((p) => p.join(",")).join("L");
    }
    mk("path", { d: s, class: "nf lo" }, grp);
    const head = mk("path", { d: poly(ringAt(P, disc(d.x, d.y, R, 48), top)), class: "nf" }, grp);
    mk("path", { d: poly(ringAt(P, disc(d.x, d.y, R - 1.6, 48), top)), class: "nf lo" }, grp);
    const flex = mk("path", { class: "nf lo" }, grp), spotEl = mk("path", { class: "nf" }, grp);
    return { ...d, k, R, top, body, head, flex, spotEl, sp: spring(k === 1 ? 0.12 : 0), last: NaN, near: 0 };
  });

  function draw(d) {
    const v = d.sp.x;
    if (v === d.last) return;
    d.last = v;
    const D = v * 3.6, [ox, oy, sr] = d.spot;
    // the head bows: rings sink by the depth at their radius
    let s = "";
    for (const f of [0.55, 0.3]) s += poly(ringAt(P, disc(d.x, d.y, d.R * f, 36), d.top - D * (1 - f * f)));
    d.flex.setAttribute("d", s);
    const sz = d.top - D * (1 - (Math.hypot(ox, oy) / d.R) ** 2);
    d.spotEl.setAttribute("d", poly(ringAt(P, disc(d.x + ox, d.y + oy, sr, 24), sz)) + poly(ringAt(P, disc(d.x + ox, d.y + oy, sr * 0.45, 16), sz)));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const d of drums) { if (stepS(d.sp, dt)) moving = true; draw(d); }
    return moving;
  });
  bag.add(B.unregister);

  let over = -2;
  function aim(p) {
    let best = -1, bd = Infinity;
    const ds = drums.map((d) => {
      const [wx, wy] = unproj(C, p[0], p[1], d.top), r = Math.hypot(wx - d.x, wy - d.y) / d.R;
      if (r < bd) { bd = r; best = d.k; }
      return r;
    });
    if (bd > 1.6) best = -1;
    drums.forEach((d, k) => {
      const r = ds[k], f = best < 0 ? 0 : k === best ? clamp(1.25 - r * 0.5, 0.45, 1) : clamp(0.6 - r * 0.15, 0.08, 0.3);
      d.sp.t = best < 0 ? (k === 1 ? 0.12 : 0) : f * depth;
      d.near = r;
    });
    if (best !== over) {
      over = best;
      drums.forEach((d, k) => d.head.classList.toggle("hi", k === (best < 0 ? 1 : best)));
    }
    if (best < 0) read.textContent = "rest";
    else { const d = drums[best], f = clamp(1 - d.near, 0, 1); read.textContent = Math.round(d.hz[0] + (d.hz[1] - d.hz[0]) * f * depth) + "Hz"; }
    B.wake();
  }
  aim([-999, -999]);
  bag.add(pointer(stage, { move: aim, leave: () => aim([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "tabla",
  means: "A pair of tabla drums on ring cushions: the head nearest the pointer flexes under it, deepest where the hand is.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[224, 108], [158, 72], [236, 120], null],
  mount,
});
