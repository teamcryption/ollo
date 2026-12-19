/**
 * Clavichord: a long oblong case on a moulded plinth, a short keyboard jutting
 * from the left of its front face, and inside a soundboard strung end to end
 * with a curved bridge, under a lid hinged along the back edge. The pointer
 * lifts the lid: the higher the pointer over the case, the wider the lid
 * opens, on one spring, showing the strings. At rest it stands ajar, bright.
 * The slider is how wide the lid may open.
 *
 * The pattern: a continuous value (a spring) from the pointer's screen height
 * over fixed rest geometry, so the lid never moves out from under the hit.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, prism, proj, facing, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 132, D = 46, H = 22, T = 2.2, REST = 24;
const KX0 = 12, KX1 = 74, NK = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value, over = null;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-3, -3, 0], [W + 3, D + 12, 0], [W + 3, -3, 0], [-3, D + 12, 0], [0, 6, H + D], [W, 6, H + D]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the plinth, the case, then the strings and bridge on its soundboard
  block(-3, -3, W + 3, D + 3, 3, 1.2, 0, 4);
  const box = block(0, 0, W, D, 2.4, 1.6, 4, H);
  let st = "";
  for (let k = 0; k < 7; k++) { const y = 6 + k * 2.6; st += seg(P(8, y, H), P(W - 6, y + 2, H)); }
  const br = [];
  for (let k = 0; k <= 10; k++) { const x = W - 40 + k * 3; br.push(P(x, 4 + k * 1.6 + Math.sin(k / 3) * 2, H)); }
  mk("path", { class: "nf lo", d: st + open(br) }, box.g);
  mk("path", { class: "nf lo", d: seg(P(KX1 + 4, 30, H), P(W - 6, 30, H)) + seg(P(KX1 + 4, 36, H), P(W - 6, 36, H)) }, box.g);

  // the lid, a thin plate on the back hinge
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const a = (clamp(sp.x, 2, 80) * Math.PI) / 180;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), nY = -s * T, nZ = c * T;
    const lo = [[-1, 0, H], [W + 1, 0, H], [W + 1, (D + 1) * c, H + (D + 1) * s], [-1, (D + 1) * c, H + (D + 1) * s]];
    const hi = lo.map(([x, y, z]) => [x, y + nY, z + nZ]);
    const pts = hull(lo.concat(hi).map((q) => P(...q)));
    const top = hi.map((q) => P(...q));
    put(lid, { sil: poly(fillet(pts, pts.map(() => 2))), crease: seg(top[3], top[2]) });
  }

  // the keyboard: white keys out of the front face, black ones on their backs
  for (let k = 0; k < NK; k++) {
    const x0 = KX0 + k * ((KX1 - KX0) / NK) + 0.4, x1 = KX0 + (k + 1) * ((KX1 - KX0) / NK) - 0.4;
    block(x0, D - 2, x1, D + 11, 1, 0.6, 11, 14);
  }
  for (const k of [1, 2, 4, 5, 6]) { const cx = KX0 + k * ((KX1 - KX0) / NK); block(cx - 2, D - 2, cx + 2, D + 4, 0.8, 0.5, 14, 16.5); }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const hy = P(W / 2, 0, H)[1], xl = P(0, D, 0)[0] - 10, xr = P(W, 0, 0)[0] + 10;
  function retarget() {
    if (over) {
      const t = clamp((hy + 20 - over[1]) / 80, 0, 1);
      sp.t = 4 + t * (MAX - 4);
      read.textContent = Math.round(sp.t) + "°";
    } else { sp.t = REST; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = p[0] > xl && p[0] < xr ? p : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { MAX = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "clavichord",
  means: "A clavichord on its plinth: the lid on the back hinge opens toward the pointer, wider the higher it is.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 80],
  tour: [[108, 176], [224, 128], [326, 116], null],
  mount,
});
