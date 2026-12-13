/**
 * Steam donkey: a logging winch on a wooden sled, the upright boiler with
 * its domed top and smokestack at the back, a spoked, flanged cable drum at
 * the front, and the cable running off it toward the logs. The pointer along
 * the sled is the throttle: the drum winds round, and puffs of steam rise
 * from the stack as it turns. At rest it idles, the drum bright and a few
 * puffs hanging. The slider is how far the throttle opens.
 *
 * The pattern: a continuous throttle on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, circ, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = -22, DZ = 24, RF = 14, RB = 8, SZ = 84, RISE = 26, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-44, -18, 0], [44, 18, 0], [-44, 18, 0], [44, -18, 0], [64, 0, 0], [BX - 8, 0, SZ + 1.5 * RISE + 15], [BX + 22, -4, SZ + 1.5 * RISE + 15]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (ring, du, dv) => ring.map((q) => ({ ...q, u: q.u + du, v: q.v + dv }));
  const disc = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), DZ + r * Math.sin(t)); });

  // the sled: two runners with upturned noses, the deck across them
  for (const y of [-14, 14]) {
    const s = solid(g), pts = [[-44, 0], [36, 0], [44, 7], [40, 9], [-44, 9]];
    const side = (yy) => pts.map(([x, z]) => P(x, yy, z));
    put(s, { sil: poly(hull(side(y - 2.5).concat(side(y + 2.5)))), crease: "" });
  }
  const [dr, di] = rings(-40, -18, 36, 18, 2.5, 1.2);
  put(solid(g), prism(P, front, dr, di, 5, 9));
  mk("path", { class: "nf lo", d: [-24, -8, 8, 24].map((x) => seg(P(x, 18, 7), P(x, 18, 9))).join("") }, g);
  // the boiler, its dome and stack
  put(solid(g), prism(P, front, at(circ(13, 36), BX, 0), at(circ(11.6, 36), BX, 0), 9, 60));
  put(solid(g), prism(P, front, at(circ(10, 28), BX, 0), at(circ(8.6, 28), BX, 0), 60, 64));
  put(solid(g), prism(P, front, at(circ(4.2, 20), BX, 0), at(circ(3.2, 20), BX, 0), 64, SZ - 3));
  put(solid(g), prism(P, front, at(circ(6, 20), BX, 0), at(circ(4.8, 20), BX, 0), SZ - 3, SZ));
  mk("path", { class: "nf", d: open([P(BX + 13, 0, 44), P(0, 0, 44), P(6, 0, 34)]) }, g);
  // the drum along x: far flange, barrel, near flange with spokes
  const cable = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "", d: poly(hull(disc(6, RF).concat(disc(8, RF)))) }, g);
  mk("path", { class: "", d: poly(hull(disc(8, RB).concat(disc(32, RB)))) }, g);
  const coils = mk("path", { class: "nf lo" }, g);
  const drum = solid(g);
  put(drum, { sil: poly(hull(disc(32, RF).concat(disc(34, RF)))), crease: poly(disc(34, RF - 2.4)) });
  drum.sil.classList.add("hi");
  const spokes = mk("path", { class: "nf" }, drum.g);
  const puffs = [0, 1, 2, 3, 4].map(() => mk("path", { class: "nf" }, g));

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const u = th.x;
    if (u === last) return;
    last = u;
    const ang = 0.7 + u * 14;
    let d = "";
    for (let k = 0; k < 6; k++) {
      const a = ang + (k / 6) * Math.PI * 2;
      d += seg(P(34, 3 * Math.cos(a), DZ + 3 * Math.sin(a)), P(34, (RF - 2.4) * Math.cos(a), DZ + (RF - 2.4) * Math.sin(a)));
    }
    spokes.setAttribute("d", d + poly(disc(34, 3, 14)));
    const wound = 3 + u * 3;
    let c = "";
    for (let i = 1; i < wound; i++) c += open(disc(8 + (24 * i) / wound, RB, 36).slice(9, 28));
    coils.setAttribute("d", c);
    cable.setAttribute("d", open([P(26, 0, DZ + RB), P(62, 0, 1)]));
    puffs.forEach((el, k) => {
      if (k > u * 5) { el.setAttribute("d", ""); return; }
      const ph = ((ang / (Math.PI * 2)) * 0.5 + k / 5) % 1, w = [BX + ph * 9 * (0.5 + u), -ph * 3, SZ + 4 + ph * RISE * (0.5 + u)];
      const [cx, cy] = P(...w), pts = [], r = (2 + ph * 4) * (0.6 + u * 1.2) * (P(w[0], w[1], w[2] + 1)[1] - cy) * -1.15;
      for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2; pts.push([cx + r * Math.cos(t), cy + r * 0.8 * Math.sin(t)]); }
      el.setAttribute("d", poly(pts));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    th.t = t == null ? REST : t;
    read.textContent = t == null ? "rest" : Math.round(t * 120) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(y) > 50 || x < -70 || x > 80 ? null : clamp((x + 44) / 88, 0, 1) * reach);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "steamdonkey",
  means: "A steam donkey on its sled: the pointer opens the throttle, the cable drum winds round and steam puffs rise.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[242, 278], [150, 230], [205, 255], null],
  mount,
});
