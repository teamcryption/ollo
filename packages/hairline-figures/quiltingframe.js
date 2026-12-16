/**
 * Quilting frame: a floor frame, two panelled end stands holding a back and
 * a front roller, a quilt stretched flat between them with its stitched
 * squares, and a toothed ratchet wheel on each roller's end. The pointer
 * nearing the front winds the quilt on: both rollers turn, their ratchets
 * with them, the front roller fattens, the back one thins, and the stitched
 * rows slide forward, on a spring. At rest a stretch is wound on and the
 * quilt is bright. The slider is the longest advance, in centimetres.
 *
 * The pattern: a continuous advance (spotlights' spring, on one length); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, fillet, hull, lerp, open, poly, proj, spring, stepS, unproj,
  disposer, mk, pointer, register,
} = HL;

const XB = 0, XF = 44, ZR = 30, Y0 = 0, Y1 = 100, A0 = 18, GAP = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-12, -6, 0], [56, 110, 0], [56, -6, 0], [-12, 110, 0], [XB, Y0, ZR + 10], [XF, Y1 + 10, ZR + 11], [-4, -6, 40]], 200, 166);
  const P = proj(C);
  const xz = (cx, y, cz, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });
  const g = mk("g", {}, svg);
  // an end stand: a filleted trapezoid slab in the x–z plane, a recessed panel on its outer face
  const OUT = fillet([[-12, 0], [56, 0], [48, 38], [-4, 38]], [3, 3, 4, 4], 4), PAN = fillet([[0, 6], [44, 6], [39, 28], [5, 28]], [3, 3, 3, 3], 4);
  function stand(y0, y1, face) {
    const sil = mk("path", { class: "sil" }, g);
    sil.setAttribute("d", poly(hull(OUT.map(([x, z]) => P(x, y0, z)).concat(OUT.map(([x, z]) => P(x, y1, z))))));
    mk("path", { class: "nf lo", d: poly(PAN.map(([x, z]) => P(x, face, z))) }, g);
  }
  stand(-6, -2, -2);
  const rollB = mk("path", { class: "sil" }, g), rollF = mk("path", { class: "sil" }, g);
  const quilt = mk("path", { class: "sil" }, g), stitch = mk("path", { class: "nf lo" }, g);
  stand(102, 106, 106);
  const stubs = mk("path", { class: "sil" }, g), gears = [0, 1].map(() => mk("path", {}, g)), hubs = mk("path", { class: "nf lo" }, g);

  const a = spring(A0);
  let last = NaN;
  function gear(cx, r, rot) {
    const pts = [];
    for (let i = 0; i < 14; i++) for (const [f, rr] of [[0, r + 2.4], [0.7, r]]) { const t = ((i + f) / 14) * Math.PI * 2 + rot; pts.push(P(cx + rr * Math.cos(t), 110, ZR + rr * Math.sin(t))); }
    return poly(pts);
  }
  function draw(v) {
    if (v === last) return;
    last = v;
    const rb = 7 - v * 0.03, rf = 4.5 + v * 0.04;
    const roll = (x, r) => poly(hull(xz(x, -2, ZR, r).concat(xz(x, 102, ZR, r))));
    rollB.setAttribute("d", roll(XB, rb));
    rollF.setAttribute("d", roll(XF, rf));
    const zb = ZR + rb, zf = ZR + rf, Z = (x) => lerp(zb, zf, (x - XB) / (XF - XB));
    quilt.setAttribute("d", poly([P(XB, 6, zb), P(XF, 6, zf), P(XF, 94, zf), P(XB, 94, zb)]));
    let d = "";
    const off = (v * 0.6) % GAP;
    for (let x = XB + off; x < XF - 1; x += GAP) if (x > XB + 1) d += open([P(x, 8, Z(x)), P(x, 92, Z(x))]);
    for (let y = 17; y < 92; y += 11) d += open([P(XB + 2, y, Z(XB + 2)), P(XF - 2, y, Z(XF - 2))]);
    stitch.setAttribute("d", d);
    stubs.setAttribute("d", [[XB, rb], [XF, rf]].map(([x]) => poly(hull(xz(x, 106, ZR, 3.5, 16).concat(xz(x, 109, ZR, 3.5, 16))))).join(""));
    gears[0].setAttribute("d", gear(XB, 6, -v / 5));
    gears[1].setAttribute("d", gear(XF, 6, v / 5));
    hubs.setAttribute("d", poly(xz(XB, 110.2, ZR, 1.6, 12)) + poly(xz(XF, 110.2, ZR, 1.6, 12)));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(Math.round(a.x * 100) / 100); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    const on = x > -22 && x < 70 && y > -16 && y < 122;
    const v = on ? lerp(A0 + 6, amax, clamp((x + 8) / 56, 0, 1)) : A0;
    a.t = v;
    quilt.classList.toggle("hi", !on);
    gears.forEach((e) => e.classList.toggle("hi", on));
    read.textContent = on ? Math.round(v) + "cm" : "rest";
    B.wake();
  }
  move([-999, -999]);
  bag.add(pointer(stage, { move, leave: () => move([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amax = v; }, destroy: bag.dispose };
}

hairline({
  name: "quiltingframe",
  means: "A quilting frame: the nearer the pointer to the front, the further the rollers turn and wind the stitched quilt forward.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 100],
  tour: [[171, 181], [207, 199], [243, 217], null],
  mount,
});
