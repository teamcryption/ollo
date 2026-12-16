/**
 * Hay loader: a long slatted elevator raked up from a pickup roll on the
 * ground, its side rails held over a pair of spoked wheels by two struts,
 * and a lump of hay riding on the slats. The pointer, anywhere along the
 * elevator, is where the hay should be: the slats carry it up or down the
 * slope to there, on a spring, and the read-out gives its height. At rest
 * the hay sits a third of the way up, bright. The slider is the belt's pull.
 *
 * The pattern: a continuous position (terrain's spring, along one line);
 * the hit is the nearest point of the deck's rest centre line on screen.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const X0 = 58, Z0 = 6, X1 = -44, Z1 = 74, W = 15, AX = 8, WR = 17, WY = 26;
const LEN = Math.hypot(X1 - X0, Z1 - Z0), CX = (X1 - X0) / LEN, CZ = (Z1 - Z0) / LEN, PITCH = 9, REST = 0.36;
const D = (s, y, h = 0) => [X0 + s * CX + h * CZ, y, Z0 + s * CZ - h * CX];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [D(0, -W - 3), D(0, W + 3), D(LEN, -W - 3, 8), D(LEN, W + 3, 8), [AX, WY + 3, 0], [AX, -WY, 2 * WR], [X0 + 6, W + 3, 0]], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const hullD = (pts, r = 1.5) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r))); };
  const box = (a, b, w, h) => { const pts = []; for (const e of [a, b]) for (const dy of [-w, w]) for (const dz of [0, h]) pts.push([e[0], e[1] + dy, e[2] + dz]); return pts; };
  const wheel = (y) => {
    const rim = [], hub = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; for (const dy of [-1.5, 1.5]) rim.push([AX + WR * Math.cos(a), y + dy, WR + WR * Math.sin(a)]); }
    mk("path", { class: "sil", d: hullD(rim, 0) }, g);
    const inner = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(AX + (WR - 2.5) * Math.cos(a), y + 1.5, WR + (WR - 2.5) * Math.sin(a)); });
    let sp = poly(inner);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; sp += seg(P(AX + 3 * Math.cos(a), y + 1.5, WR + 3 * Math.sin(a)), P(AX + (WR - 2.5) * Math.cos(a), y + 1.5, WR + (WR - 2.5) * Math.sin(a))); }
    mk("path", { class: "nf lo", d: sp }, g);
  };
  const sAx = (AX - X0) / CX;
  const strut = (y) => mk("path", { class: "sil", d: hullD(box([AX, y, WR], D(sAx - 10, y, -1), 1.6, 3)) }, g);
  // far wheel and strut, the pickup roll, the deck and its far rail
  wheel(-WY); strut(-W - 2);
  const roll = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; for (const y of [-W - 2, W + 2]) roll.push([X0 + 2 + 5 * Math.cos(a), y, 5 + 5 * Math.sin(a)]); }
  mk("path", { class: "sil", d: hullD(roll, 0) }, g);
  mk("path", { class: "nf lo", d: [-10, -4, 2, 8, 14].map((y) => seg(P(X0 + 7, y, 3), P(X0 + 10, y, 1))).join("") }, g);
  mk("path", { class: "sil", d: hullD(box(D(0, -W - 2), D(LEN, -W - 2), 1.6, 7)) }, g);
  mk("path", { class: "sil", d: hullD([D(0, -W), D(0, W), D(LEN, W), D(LEN, -W)], 3) }, g);
  const slats = mk("path", { class: "nf lo" }, g);
  const hay = mk("path", { class: "sil hi" }, g), straw = mk("path", { class: "nf lo" }, g);
  // near rail, strut and wheel
  mk("path", { class: "sil", d: hullD(box(D(0, W + 2), D(LEN, W + 2), 1.6, 7)) }, g);
  mk("path", { class: "nf lo", d: open([P(...D(2, W + 2, 6)), P(...D(LEN - 2, W + 2, 6))]) }, g);
  strut(W + 2); wheel(WY);
  const line = Array.from({ length: 41 }, (_, i) => P(...D((i / 40) * LEN, 0, 3)));
  const sp = spring(REST * LEN, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = false, last = null;

  function draw() {
    const s = Math.round(sp.x * 20) / 20;
    if (s === last) return;
    last = s;
    let d = "";
    for (let q = (s % PITCH) + 2; q < LEN - 1; q += PITCH) d += seg(P(...D(q, -W + 1.5)), P(...D(q, W - 1.5)));
    slats.setAttribute("d", d);
    const pts = [];
    for (const [a, y, h] of [[-13, -13, 0], [13, -13, 0], [-13, 13, 0], [13, 13, 0], [-8, -10, 11], [6, -9, 13], [-5, 9, 12], [9, 10, 9], [0, 0, 16]]) pts.push(D(s + a, y, h));
    hay.setAttribute("d", hullD(pts, 5));
    straw.setAttribute("d", seg(P(...D(s - 4, 6, 7)), P(...D(s + 5, -2, 9))) + seg(P(...D(s - 1, 10, 4)), P(...D(s + 8, 4, 5))));
    read.textContent = over ? `${(D(sp.t, 0)[2] / 10).toFixed(1)} m` : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => {
      let bi = 0, bd = Infinity;
      line.forEach((q, i) => { const dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bd) { bd = dd; bi = i; } });
      over = bd < 60;
      sp.t = over ? clamp((bi / 40) * LEN, 12, LEN - 12) : REST * LEN;
      last = null; B.wake();
    },
    leave: () => { over = false; sp.t = REST * LEN; last = null; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hayloader",
  means: "A hay loader: the slatted elevator carries its lump of hay up or down the slope to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[245, 215], [200, 165], [150, 110], null],
  mount,
});
