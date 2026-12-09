/**
 * Milking carousel: a rotary parlour, a round deck of herringbone stalls
 * turning round a central drum, with an operator's step at the front. The
 * pointer picks a stall by where it stands at rest: the deck turns to bring
 * that stall to the step, and the stall's milking arm swings in. At rest one
 * stall sits at the step with its arm in, bright. The slider is the arm's reach.
 *
 * The pattern: one of many round a ring; the hit reads the rest pose of the
 * deck, never the turning one, so a still pointer keeps one stall.
 */
const {
  Cam, circ, rrect, fit, facing, prism, proj, rings, seg, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 12, RO = 62, RI = 24, DZ = 5, RAIL = 15, OP = Math.PI / 4, FAV = 0, LEAN = 0.42;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const STEP = (Math.PI * 2) / N, COWS = [0, 1, 3, 4, 7, 9, 10];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const BODY = [rrect(-12, -4.5, 12, 4.5, 3, 4), rrect(-11, -3.5, 11, 3.5, 2, 4)], HEAD = [rrect(-17, -2.5, -11, 2.5, 2, 4), null];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([(RO + 2) * Math.cos(a), (RO + 2) * Math.sin(a), 0]); }
  ext.push([0, 0, 30], [(RO + 16) * Math.cos(OP), (RO + 16) * Math.sin(OP), 0]);
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RO, 96), circ(RO - 2, 96), 0, DZ));
  const backRails = mk("path", { class: "nf lo" }, g);
  const backCows = mk("g", {}, g), backArms = mk("path", { class: "nf sil" }, g);
  const drum = solid(g);
  put(drum, prism(P, front, circ(RI - 6, 48), circ(RI - 7.5, 48), DZ, 30));
  const frontRails = mk("path", { class: "nf lo" }, g);
  const frontCows = mk("g", {}, g), frontArms = mk("path", { class: "nf sil" }, g);
  const cows = COWS.map((k) => { const grp = mk("g", {}, backCows); return { k, grp, body: solid(grp), head: solid(grp) }; });
  const hiG = mk("g", {}, g), hiRail = mk("path", { class: "nf hi" }, hiG);
  // the operator's step, outside the deck at the front
  const sx = (RO + 11) * Math.cos(OP), sy = (RO + 11) * Math.sin(OP);
  const [sr, si] = rings(sx - 7, sy - 7, sx + 7, sy + 7, 3, 1.2);
  put(solid(g), prism(P, front, sr, si, 0, 3));

  // stall k at deck angle th sits at angle th + k·STEP; its divider leans across the deck
  const ang = (k, th) => th + k * STEP;
  const W = (r, a, z) => P(r * Math.cos(a), r * Math.sin(a), z);
  const restTh = OP - FAV * STEP;
  const deck = tween(restTh), arms = Array.from({ length: N }, (_, k) => tween(k === FAV ? 0.8 : 0));
  let lastKey = "", act = -2;

  function divider(a) {
    const a0 = a - STEP / 2, a1 = a0 + LEAN;
    let d = "";
    for (const z of [DZ + 7, DZ + RAIL]) d += seg(W(RI, a0, z), W(RO - 5, a1, z));
    d += seg(W(RI, a0, DZ), W(RI, a0, DZ + RAIL)) + seg(W(RO - 5, a1, DZ), W(RO - 5, a1, DZ + RAIL));
    return d;
  }
  function arm(a, t) {
    // pivot on the rump post; parked along the rim, swung in toward the stall's middle
    const a1 = a - STEP / 2 + LEAN, px = (RO - 5) * Math.cos(a1), py = (RO - 5) * Math.sin(a1), z = DZ + RAIL;
    const parkA = a1 + Math.PI / 2 + 0.3, inA = Math.atan2(-py, -px) - 0.35;
    const ta = parkA + wrap(inA - parkA) * t, L = 9 + 9 * reach * t;
    const ex = px + L * Math.cos(ta), ey = py + L * Math.sin(ta);
    return seg(P(px, py, z), P(ex, ey, z - 2 * t)) + seg(P(ex, ey, z - 2 * t), P(ex, ey, z - 2 - 6 * t));
  }
  const behind = (a) => Math.cos(a) + Math.sin(a) < 0;

  function draw(now) {
    const th = tval(deck, now), ts = arms.map((tw) => tval(tw, now));
    const key = th.toFixed(4) + ts.map((t) => t.toFixed(3)).join(",") + reach;
    if (key === lastKey) return;
    lastKey = key;
    let br = "", fr = "", ba = "", fa = "";
    // the rump rail and the neck rail: back halves before the drum, front halves after
    for (const [r, z] of [[RO - 5, DZ + RAIL], [RI, DZ + RAIL]]) for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, b = ((i + 1) / 48) * Math.PI * 2, s = seg(W(r, a, z), W(r, b, z));
      if (behind((a + b) / 2)) br += s; else fr += s;
    }
    const hiK = act >= 0 ? act : FAV;
    for (let k = 0; k < N; k++) {
      const a = ang(k, th), d = divider(a), m = arm(a, ts[k]);
      if (k === hiK) { hiRail.setAttribute("d", d + m); }
      else if (behind(a)) { br += d; ba += m; } else { fr += d; fa += m; }
    }
    const placed = cows.map((c) => {
      const a = ang(c.k, th), am = a + LEAN / 2 - 0.02, r = (RI + RO - 5) / 2 + 2, cx = r * Math.cos(am), cy = r * Math.sin(am);
      const dir = Math.atan2((RO - 5) * Math.sin(a - STEP / 2 + LEAN) - RI * Math.sin(a - STEP / 2), (RO - 5) * Math.cos(a - STEP / 2 + LEAN) - RI * Math.cos(a - STEP / 2));
      put(c.body, prism(P, front, turn(BODY[0], dir, cx, cy), turn(BODY[1], dir, cx, cy), DZ + 2, DZ + 11));
      put(c.head, prism(P, front, turn(HEAD[0], dir, cx, cy), null, DZ + 7, DZ + 13));
      return { c, d: cx + cy, back: behind(am) };
    }).sort((p, q) => p.d - q.d);
    for (const { c, back } of placed) (back ? backCows : frontCows).appendChild(c.grp);
    backRails.setAttribute("d", br); frontRails.setAttribute("d", fr);
    backArms.setAttribute("d", ba); frontArms.setAttribute("d", fa);
    const a = ang(hiK, th);
    if (behind(a)) drum.g.before(hiG); else frontArms.after(hiG);
  }

  const B = register(stage, (_dt, now) => {
    draw(now);
    return !tdone(deck, now) || arms.some((tw) => !tdone(tw, now));
  });
  bag.add(B.unregister);

  function setActive(k) {
    if (k === act) return;
    act = k;
    const now = performance.now(), sel = k >= 0 ? k : FAV, cur = tval(deck, now);
    const target = OP - sel * STEP;
    tset(deck, cur + wrap(target - cur), now, 0);
    arms.forEach((tw, j) => tset(tw, j === sel ? (k >= 0 ? 1 : 0.8) : 0, now, j === sel ? 450 : 0));
    read.textContent = k >= 0 ? "stall " + (k + 1) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DZ), r = Math.hypot(x, y);
      if (r > RO + 20 || r < RI - 6) return setActive(-1);
      // the stall that stands there in the rest pose
      const k = ((Math.round(wrap(Math.atan2(y, x) - restTh) / STEP) % N) + N) % N;
      setActive(k);
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);
  return { set: (v) => { reach = v; lastKey = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "milkingcarousel",
  means: "A rotary milking parlour: the deck turns to bring the stall under the pointer to the operator's step, and its arm swings in.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 120], [300, 130], [200, 90], null],
  mount,
});
