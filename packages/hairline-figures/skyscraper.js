/**
 * Skyscraper: a stepped tower on a plaza, four square tiers with setbacks,
 * each ribbed with tall window strips, and a tapering spire. The pointer's
 * height is how tall the tower stands: the tiers telescope up out of one
 * another, the lowest first, each on its own spring. At rest it stands part
 * way up with its third tier bright. The slider is how far the tiers reach.
 *
 * The pattern: a continuous height (terrain's spring); the hit is the
 * pointer's screen height against a fixed scale, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = [26, 20, 14, 8.5], LO = [22, 13, 10, 8], HI = [37, 33, 29, 22], RIBS = [5, 4, 3, 2];
const REST = [0.8, 0.5, 0.35, 0.3, 0.3], FAV = 2, BZ = 4, PL = 42;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[PL, PL, 0], [-PL, PL, 0], [PL, -PL, 0], [0, 0, BZ + 121 + 25]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (h, z0, z1, r, b) => prism(P, front, ...rings(-h, -h, h, h, r, b), z0, z1);
  put(solid(g), box(PL, 0, 2, 5, 1.6));
  put(solid(g), box(31, 2, BZ, 3, 1.2));
  const tree = (x, y) => {
    put(solid(g), prism(P, front, disc(x, y, 0.8, 12), null, 2, 7));
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; pts.push(...ringAt(P, disc(x, y, 4 * Math.sin(t) + 0.01), 10 - 5 * Math.cos(t))); }
    mk("path", { d: poly(hull(pts)) }, g);
  };
  tree(-36, -36); tree(-36, 12); tree(12, -36);

  const tiers = W.map((w, i) => {
    const grp = mk("g", {}, g);
    return { w, s: solid(grp), ribs: mk("path", { class: "nf lo" }, grp), door: i ? null : mk("path", { class: "nf" }, grp), sp: spring(REST[i]) };
  });
  const tip = mk("path", { class: "sil" }, g), tipSp = spring(REST[4]);
  tree(36, -14); tree(-14, 36); tree(36, 36);

  let last = "";
  function draw() {
    const key = tiers.map((t) => t.sp.x.toFixed(3)).join() + tipSp.x.toFixed(3);
    if (key === last) return;
    last = key;
    let z = BZ;
    tiers.forEach((t, i) => {
      const h = LO[i] + (HI[i] - LO[i]) * t.sp.x, z1 = z + h, w = t.w;
      put(t.s, box(w, z, z1, 1.4, 1.5));
      let d = "";
      const n = RIBS[i], p = (2 * w - 5) / n;
      for (let k = 0; k <= n; k++) {
        const a = -w + 2.5 + k * p, foot = z + (i ? 1.5 : Math.abs(a) < w * 0.45 ? 12 : 1.5);
        d += seg(P(w, a, foot), P(w, a, z1 - 3.5)) + seg(P(a, w, foot), P(a, w, z1 - 3.5));
      }
      t.ribs.setAttribute("d", d);
      if (t.door) t.door.setAttribute("d", [(a, b) => P(w, a, b), (a, b) => P(a, w, b)].map((F) => poly([F(-5, z), F(-5, z + 7), F(-3, z + 9.5), F(3, z + 9.5), F(5, z + 7), F(5, z)])).join(""));
      z = z1;
    });
    const L = 9 + 16 * tipSp.x;
    tip.setAttribute("d", poly(hull([...ringAt(P, disc(0, 0, 3.2), z), ...ringAt(P, disc(0, 0, 2.2), z + L * 0.3), P(0, 0, z + L)])));
  }

  const B = register(stage, (dt) => {
    let m = stepS(tipSp, dt);
    for (const t of tiers) if (stepS(t.sp, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  const yLo = P(0, 0, 8)[1], yHi = P(0, 0, 125)[1];
  let over = null;
  function retarget() {
    const t = over, e = (i) => (t === null ? REST[i] : clamp(t * 4.6 - i * 0.75, 0, 1) * reach);
    tiers.forEach((q, i) => {
      q.sp.t = e(i);
      q.s.sil.classList.toggle("hi", i === (t === null ? FAV : Math.min(3, Math.floor(t * 4))));
    });
    tipSp.t = e(4);
    read.textContent = t === null ? "rest" : Math.round(LO.reduce((s, l, i) => s + l + (HI[i] - l) * e(i), 0) * 0.72) + " floors";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.abs(p[0] - 200) < 125 ? clamp((p[1] - yLo) / (yHi - yLo), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "skyscraper",
  means: "A stepped skyscraper: raise the pointer and its tiers telescope up out of one another, spire last.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.9, 1],
  tour: [[200, 80], [200, 150], [200, 210], null],
  mount,
});
