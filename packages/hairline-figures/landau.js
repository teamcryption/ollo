/**
 * Landau: a four-wheeled carriage, a deep body on large rear and smaller
 * front wheels, a coachman's box at the front, and two folding leather hoods,
 * one over each seat, each a fan of bows hinged on the body's sides. The
 * pointer is the weather: both hood halves rise on their springs, the one
 * nearer it higher, until they close over the seats. At rest the rear hood
 * is half up and bright, the front one folded. The slider is how far the
 * hoods rise.
 *
 * The pattern: a falloff by distance (one spring per hood); the hit is on the
 * plane of the hood hinges, which never moves.
 */
const { Cam, fit, facing, hull, poly, open, prism, proj, rings, seg, unproj, clamp, lerp, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const W = 15, HZ = 40, L = 23, PV = 14, F0 = 0.17, TOP = 1.85, WY = 19, TW = 1.4;
const REST = [1.05, 0.38];
const ring = (P, c, r, off, n = 36) => {
  const o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI; o.push(P(c[0] + r * Math.cos(t), c[1] + off, c[2] + r * Math.sin(t))); }
  return o;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-52, -WY - 2, 0], [52, WY + 2, 0], [-38, -W, HZ + L + 2], [38, W, HZ + L + 2], [-PV - L, 0, HZ + 8], [PV + L, 0, HZ + 8]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (x, y, r) => {
    const c = [x, y, r], off = y < 0 ? -TW : TW;
    mk("path", { class: "sil", d: poly(hull(ring(P, c, r, -TW).concat(ring(P, c, r, TW)))) }, g);
    mk("path", { class: "nf lo", d: poly(ring(P, c, r - 2.2, off)) }, g);
    mk("path", { class: "nf lo", d: ring(P, c, r - 2.2, off, 12).map((q) => seg(P(x, y + off, r), q)).join("") }, g);
  };
  wheel(-30, -WY, 20);
  wheel(32, -WY, 15);
  const [br, bi] = rings(-40, -W, 36, W, 7, 1.6);
  put(solid(g), prism(P, front, br, bi, 22, HZ));
  mk("path", { class: "nf lo", d: open([P(-40, W, 30), P(-20, W, 26), P(20, W, 26), P(36, W, 30)]) }, g);
  // the two hoods, rear (pivot behind the middle, opening forward) then front, far to near
  const hoods = [-1, 1].map((side, k) => ({ k, side, px: side * PV, shell: mk("path", { class: "sil" }, g), bows: mk("path", { class: "nf lo" }, g), sp: spring(REST[k]), drawn: NaN }));
  const [dr, di] = rings(38, -12, 50, 12, 4, 1.4);
  put(solid(g), prism(P, front, dr, di, 28, 50));
  wheel(-30, WY, 20);
  wheel(32, WY, 15);

  // a bow at angle f from the horizontal, pointing away from the middle when f is small
  const tip = (h, f, y) => P(h.px + h.side * L * Math.cos(f), y, HZ + L * Math.sin(f));
  function draw(h) {
    const a = h.sp.x;
    if (Math.abs(a - h.drawn) < 1e-4) return;
    h.drawn = a;
    const pts = [P(h.px, -W, HZ), P(h.px, W, HZ)];
    for (let i = 0; i <= 10; i++) { const f = lerp(F0, a, i / 10); pts.push(tip(h, f, -W), tip(h, f, W)); }
    h.shell.setAttribute("d", poly(hull(pts)));
    let d = "";
    for (let i = 1; i <= 3; i++) { const f = lerp(F0, a, i / 3); d += seg(tip(h, f, -W + 1), tip(h, f, W - 1)); }
    h.bows.setAttribute("d", d + seg(P(h.px, W, HZ), tip(h, a, W)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const h of hoods) { if (stepS(h.sp, dt)) m = true; draw(h); }
    return m;
  });
  bag.add(B.unregister);

  function aim(over) {
    let near = over ? (over[0] < 0 ? 0 : 1) : 0;
    for (const h of hoods) {
      if (!over) { h.sp.t = REST[h.k]; continue; }
      const d = Math.hypot(over[0] - h.px * 2, over[1]), f = Math.max(0.15, Math.exp(-(d * d) / (2 * 34 * 34)));
      h.sp.t = lerp(F0 + 0.2, F0 + 0.2 + (TOP - F0 - 0.2) * reach, f);
    }
    hoods.forEach((h) => h.shell.classList.toggle("hi", h.k === near));
    read.textContent = over ? Math.round((hoods[near].sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HZ);
      aim(Math.abs(x) < 90 && Math.abs(y) < 70 ? [clamp(x, -50, 50), clamp(y, -30, 30)] : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "landau",
  means: "A landau carriage: its two folding leather hoods rise over the seats, the half nearer the pointer higher, until they close.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[235, 158], [170, 110], [215, 190], null],
  mount,
});
