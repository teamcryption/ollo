/**
 * Time tracking: a big stopwatch standing at the back of a timesheet whose
 * rows are bars of logged hours, longer and taller the more they hold. The pointer is a time along the sheet: the
 * bar in its row grows to it, the other bars grow in proportion, later the
 * further off they are, and the watch's hand sweeps to match. At rest the
 * bars stand at uneven hours and the second row is bright. The slider is the
 * stagger.
 *
 * The pattern: a row and a value; the hit is on the sheet's plane.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = [4.4, 6.6, 2.6, 5.2], FAV = 1, X0 = -42, HR = 12, YS = [6, 22, 38, 54], WY = -20, WZ = 41, R = 33, MIX = [1, 0.72, 0.46, 0.28];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-62, -34, -5], [62, 66, -5], [-62, 66, -5], [62, -34, -5], [-6, WY, 90], [8, WY, 90]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const add = (cls, d) => mk("path", { class: cls, d }, g);
  const [sr, si] = rings(-62, -34, 62, 66, 8, 1.6);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  // the sheet, ruled in hours, with a round check at the head of every row
  add("", poly(ringAt(P, rrect(-57, -6, 57, 62, 3, 4), 0.5)));
  let rule = "";
  for (let h = 0; h <= 8; h += 2) rule += seg(P(X0 + h * HR, -3, 0.5), P(X0 + h * HR, 59, 0.5));
  add("nf lo", rule);

  // the watch: cradle, crown and pushers, then the round case and its dial
  const [cr, ci] = rings(-20, WY - 9, 20, WY + 9, 5, 1.2);
  const pt = (a, r, y) => P(r * Math.sin(a), y, WZ + r * Math.cos(a));
  const cir = (r, y, n = 72) => Array.from({ length: n }, (_, i) => pt((i / n) * Math.PI * 2, r, y));
  const stub = (a, r0, r1, w) => {
    const c = [];
    for (const y of [WY - w * 0.8, WY + w * 0.8]) for (const [r, s] of [[r0, -w], [r0, w], [r1 - 1, w], [r1, w - 1], [r1, 1 - w], [r1 - 1, -w]]) {
      c.push(P(r * Math.sin(a) + s * Math.cos(a), y, WZ + r * Math.cos(a) - s * Math.sin(a)));
    }
    const h = hull(c);
    return poly(fillet(h, h.map(() => 2.2), 4));
  };
  add("sil", stub(-0.72, R - 2, R + 7, 3.4)); add("sil", stub(0.72, R - 2, R + 7, 3.4));
  add("sil", stub(0, R - 2, R + 5, 3.6)); add("sil", stub(0, R + 4, R + 12, 6.2));
  put(solid(g), prism(P, front, cr, ci, 0, 9));
  add("sil", poly(hull(cir(R, WY - 6).concat(cir(R, WY + 6)))));
  add("nf", poly(cir(R - 3.6, WY + 6)));
  let marks = "";
  for (let i = 0; i < 24; i++) marks += seg(pt((i * Math.PI) / 12, R - 6, WY + 6), pt((i * Math.PI) / 12, R - (i % 6 ? 8 : 11.5), WY + 6));
  add("nf lo", marks);
  const wedge = add("nf lo", ""), hand = add("sil", ""), cap = add("sil", poly(cir(2.6, WY + 6, 20)));
  function drawHand(h) {
    const a = (h / 8) * Math.PI * 2, o = [pt(0, 0, WY + 6)];
    for (let i = 0; i <= 40; i++) o.push(pt((a * i) / 40, 17, WY + 6));
    wedge.setAttribute("d", poly(o));
    const q = (r, s) => P(r * Math.sin(a) + s * Math.cos(a), WY + 6, WZ + r * Math.cos(a) - s * Math.sin(a));
    hand.setAttribute("d", poly([q(-7, -1.7), q(-7, 1.7), q(R - 8, 0.5), q(R - 8, -0.5)]));
  }

  // the bars, far to near, each behind its check
  const bars = REST.map((h, i) => {
    add("", poly(Array.from({ length: 20 }, (_, k) => P(-50 + 3 * Math.cos((k * Math.PI) / 10), YS[i] + 3 * Math.sin((k * Math.PI) / 10), 0.6))));
    return { i, s: solid(g), h: tween(h), last: NaN };
  });
  const sweep = spring(REST[FAV]);
  let slast = NaN;
  const B = register(stage, (dt, now) => {
    let m = stepS(sweep, dt);
    for (const b of bars) {
      const h = tval(b.h, now);
      if (h !== b.last) {
        b.last = h;
        const [r, i] = rings(X0, YS[b.i] - 5.5, X0 + h * HR, YS[b.i] + 5.5, 2.2, 1);
        put(b.s, prism(P, front, r, i, 0.5, 3 + h * 1.9));
      }
      if (!tdone(b.h, now)) m = true;
    }
    if (sweep.x !== slast) { slast = sweep.x; drawHand(clamp(sweep.x, 0.05, 7.95)); }
    return m;
  });
  bag.add(B.unregister);

  let act = "none";
  function aim(p) {
    let hit = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 4.5);
      if (Math.abs(x) < 68 && y > -10 && y < 72) {
        let row = 0;
        YS.forEach((v, i) => { if (Math.abs(v - y) < Math.abs(YS[row] - y)) row = i; });
        hit = [row, clamp(Math.round(((x - X0) / HR) * 2) / 2, 1, 7.5)];
      }
    }
    if (String(hit) === act) return;
    act = String(hit);
    const now = performance.now(), row = hit ? hit[0] : FAV;
    bars.forEach((b) => {
      const d = Math.abs(b.i - row);
      tset(b.h, hit ? Math.max(1, hit[1] * MIX[d]) : REST[b.i], now, d * stag);
      b.s.sil.classList.toggle("hi", d === 0);
    });
    sweep.t = hit ? hit[1] : REST[FAV];
    read.textContent = hit ? hit[1].toFixed(1) + " h" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "timetracking",
  means: "A stopwatch on a timesheet: the bar under the pointer grows to it, the others follow, and the watch hand sweeps to the hours.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[255, 220], [120, 218], [211, 242], null],
  mount,
});
