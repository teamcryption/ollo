/**
 * Tiffin: a round stacked lunch carrier, four tiers each with a pressed band
 * and a rim, a domed lid on top with a loop handle. The pointer picks a tier
 * by where it stands in the stack: that tier and everything above it lift
 * apart, one after another from the pointer up, each opening a gap over the
 * one below. At rest the lid sits ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single column (riffle, stood up); the hit is
 * on the parts' rest heights, never on the lifted pose.
 */
const {
  Cam, circ, fillet, fit, facing, hull, open, poly, prism, proj, ringAt, run, tdone, tset, tval, tween,
  disposer, mk, pointer, register,
} = HL;

const N = 4, R = 21, H = 13, GAP = 7, AJAR = 7;

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const TOPZ = N * H + N * GAP + 18;
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R, -R, TOPZ], [R, R, TOPZ - 10], [0, 0, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = circ(R, 56), inner = circ(R - 1.4, 56), fr = run(ring, front);

  const parts = [];
  for (let k = 0; k <= N; k++) {
    const grp = mk("g", {}, g), el = { k, grp, z: tween(k === N ? AJAR : 0), last: NaN };
    if (k < N) {
      el.sil = mk("path", { class: "sil" }, grp); el.cr = mk("path", { class: "nf lo" }, grp);
      el.band = mk("path", { class: "nf lo" }, grp); el.rim = mk("path", { class: "nf lo" }, grp);
    } else {
      el.sil = mk("path", { class: "sil" }, grp); el.cr = mk("path", { class: "nf lo" }, grp); el.loop = mk("path", { class: "" }, grp);
    }
    parts.push(el);
  }

  function draw(el, lift) {
    if (lift === el.last) return;
    el.last = lift;
    const z0 = el.k * H + lift;
    if (el.k < N) {
      const pr = prism(P, front, ring, inner, z0, z0 + H);
      el.sil.setAttribute("d", pr.sil); el.cr.setAttribute("d", pr.crease);
      el.band.setAttribute("d", open(ringAt(P, fr, z0 + H * 0.45)));
      el.rim.setAttribute("d", poly(ringAt(P, circ(R - 2.4, 56), z0 + H)));
    } else {
      const pts = [];
      for (const [r, z] of [[R + 0.6, 0], [R + 0.6, 2], [R * 0.8, 6], [R * 0.45, 8.5], [4, 9]]) pts.push(...ringAt(P, circ(r, 48), z0 + z));
      el.sil.setAttribute("d", poly(hull(pts)));
      el.cr.setAttribute("d", open(ringAt(P, run(circ(R - 0.4, 48), front), z0 + 2)));
      const arc = (r) => Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return P(r * Math.cos(t) * 0.7071, -r * Math.cos(t) * 0.7071, z0 + 9 + r * Math.sin(t) * 0.8); });
      el.loop.setAttribute("d", poly(fillet(arc(8).concat(arc(5.6).reverse()), Array(26).fill(0.6), 2)));
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const el of parts) { draw(el, tval(el.z, now)); if (!tdone(el.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = parts.map((el) => P(0, 0, el.k < N ? el.k * H + H / 2 : N * H + 5)[1]);
  const cx = P(0, 0, 0)[0];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > R * 2.3 * 1.1) return -1;
    if (sy < mids[N] - 40 || sy > mids[0] + 30) return -1;
    let best = 0, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m - sy); if (d < bd) { bd = d; best = k; } });
    return Math.max(1, best);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    parts.forEach((el) => {
      const up = a < 0 ? (el.k === N ? AJAR : 0) : el.k >= a ? (el.k - a + 1) * GAP : 0;
      tset(el.z, up, now, a < 0 ? 0 : Math.max(0, el.k - a) * stag);
      el.sil.classList.toggle("hi", el.k === (a < 0 ? N : a));
    });
    read.textContent = a < 0 ? "rest" : (N + 1 - a) + " up";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tiffin",
  means: "A stacked tiffin carrier: the tier under the pointer and every tier above it lift apart, one after another.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 268], [200, 215], [200, 175], null],
  mount,
});
