/**
 * Annealing lehr: a long belt bed running through a low rounded tunnel, its
 * mouth open on the near end, and three pieces of glassware standing on the
 * belt. The belt carries the glassware along toward the pointer, on a spring,
 * in through the tunnel and out of its mouth. At rest the glass waits at the
 * entry, the lead bottle bright. The read-out is the lehr's temperature where
 * the lead piece stands. The slider is how stiffly the belt follows.
 *
 * The pattern: a continuous follow along one axis; the hit is on the bed plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BED = 8, TX0 = -24, TX1 = 24, TY = 17, TH = 30, SMIN = -44, SMAX = 62, REST = -38, GAP = 15;
const HT = [17, 11, 14], RR = [4.2, 5.2, 3.6];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const temp = (x) => Math.round(lerp(540, 60, clamp((x - TX0) / (TX1 - TX0), 0, 1)) / 10) * 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-72, -12, 0], [72, 12, 0], [72, -12, 0], [-72, 12, 0], [TX0, -TY, TH], [TX1, TY, TH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the belt bed, with the rollers at each end
  const [br, bi] = rings(-72, -12, 72, 12, 4, 1.2);
  const bed = solid(g);
  put(bed, prism(P, front, br, bi, 0, BED));
  mk("path", { class: "nf lo", d: [-64, -40, 40, 64].map((x) => seg(P(x, -10, BED), P(x, 10, BED))).join("") }, bed.g);

  // the tunnel, its mouth on the near end
  const [tr, ti] = rings(TX0, -TY, TX1, TY, 6, 1.8);
  const tunnel = solid(g);
  put(tunnel, prism(P, front, tr, ti, 0, TH));
  const mouth = rrect(-11, BED, 11, BED + 20, 4, 4).map((q) => P(TX1, q.u, q.v));
  mk("path", { class: "nf lo", d: poly(mouth) }, tunnel.g);

  const items = HT.map((h, i) => {
    const grp = mk("g", {}, g);
    return { i, h, r: RR[i], grp, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) };
  });
  items[0].sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i], x = sp.x - i * GAP, r = it.r, h = it.h;
      const pts = ringAt(P, disc(x, 0, r), BED).concat(ringAt(P, disc(x, 0, r), BED + h * 0.62), ringAt(P, disc(x, 0, r * 0.42), BED + h));
      it.sil.setAttribute("d", poly(hull(pts)));
      it.cr.setAttribute("d", poly(ringAt(P, disc(x, 0, r * 0.42 - 0.6, 16), BED + h)));
      if (x > TX1) g.appendChild(it.grp); else tunnel.g.before(it.grp);
    }
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], BED);
    const over = Math.abs(y) < 26 && x > -82 && x < 82;
    sp.t = over ? clamp(x, SMIN, SMAX) : REST;
    read.textContent = over ? temp(sp.t) + "°C" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "annealinglehr",
  means: "An annealing lehr: the belt carries the glassware through the tunnel toward the pointer, cooling as it goes.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[141, 101], [200, 150], [293, 209], null],
  mount,
});
