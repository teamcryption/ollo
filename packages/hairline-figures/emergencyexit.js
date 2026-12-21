/**
 * Emergency exit: a door in a building wall with a lit sign box over it,
 * opening outward onto a railed landing with a stair down the side. The
 * pointer on the landing is where the door is pushed to: it swings on its
 * hinge on a spring and shows the push bar on its inside face. At rest it
 * stands ajar and the sign is bright. The slider is how far it may swing.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LH = 22, HX = -14, DW = 28, DH = 50, REST = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-46, -4, 0], [72, 40, 0], [72, -4, 0], [-46, 40, 0], [-46, -4, 100], [30, -4, 100]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const el = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  box(-46, -6, 30, 0, 0, 100, 1.5, 0.8);
  const frame = mk("path", { class: "nf" }, g);
  frame.setAttribute("d", poly([P(HX - 2, 0, LH), P(HX + DW + 2, 0, LH), P(HX + DW + 2, 0, LH + DH + 2), P(HX - 2, 0, LH + DH + 2)]));
  const gap = mk("path", { class: "nf lo" }, g);
  gap.setAttribute("d", poly([P(HX, 0, LH), P(HX + DW, 0, LH), P(HX + DW, 0, LH + DH), P(HX, 0, LH + DH)]) + seg(P(HX, 0, LH + DH), P(HX + 3, -4, LH + DH - 3)));
  const sign = box(HX + 6, 0, HX + DW - 6, 5, LH + DH + 6, LH + DH + 13, 1, 0.5);
  const win = mk("path", { class: "nf lo" }, g);
  win.setAttribute("d", poly([P(-40, 0, 40), P(-26, 0, 40), P(-26, 0, 62), P(-40, 0, 62)]) + seg(P(-33, 0, 40), P(-33, 0, 62)));
  // landing and the stair down its right side, far to near
  box(-44, 0, 26, 38, 0, LH, 1.5, 0.8);
  for (let s = 0; s < 5; s++) box(26 + s * 8, 4, 26 + (s + 1) * 8, 30, 0, LH - (s + 1) * 4.2, 0.8, 0.4);
  const rail = mk("path", { class: "nf" }, g);
  let rd = seg(P(-42, 36, LH + 16), P(24, 36, LH + 16)) + seg(P(24, 36, LH + 16), P(66, 30, 4 + 16 - 2));
  for (const x of [-42, -20, 2, 24]) rd += seg(P(x, 36, LH), P(x, 36, LH + 16));
  rd += seg(P(66, 30, 0), P(66, 30, 18));
  rail.setAttribute("d", rd);
  const leaf = solid(g), bar = mk("path", { class: "nf" }, g);
  const sp = spring(REST);
  let last = "", over = null;

  function draw() {
    const key = sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = sp.x * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), nx = s, ny = -c;
    const pt = (u, w, z) => P(HX + c * u + nx * w, s * u + ny * w + 0.01, z);
    const pts = [];
    for (const u of [0, DW]) for (const w of [-2, 0]) for (const z of [LH + 0.5, LH + DH]) pts.push(pt(u, w, z));
    const h = hull(pts);
    leaf.sil.setAttribute("d", poly(fillet(h, h.map(() => 1))));
    leaf.cr.setAttribute("d", seg(pt(DW, 0, LH + 1), pt(DW, 0, LH + DH - 1)));
    const b = [pt(4, 2.5, LH + 24), pt(DW - 3, 2.5, LH + 24), pt(DW - 3, 2.5, LH + 27), pt(4, 2.5, LH + 27)];
    bar.setAttribute("d", poly(b) + seg(pt(5, 0, LH + 25.5), pt(5, 2.5, LH + 25.5)) + seg(pt(DW - 4, 0, LH + 25.5), pt(DW - 4, 2.5, LH + 25.5)));
    if (s - c > 0) leaf.g.after(bar); else leaf.g.before(bar);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    bar.setAttribute("class", over == null ? "nf" : "nf hi");
    sign.sil.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : `${Math.round(over)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], LH);
      over = x < -60 || x > 50 || y < -10 || y > 60 ? null : clamp(Math.atan2(Math.max(y, 0.1), x - HX) * 180 / Math.PI, 10, maxA);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "emergencyexit",
  means: "An exit door opening outward onto a railed landing and stair: it swings to where the pointer pushes, showing its push bar.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 130],
  tour: [[224, 200], [177, 199], [130, 185], null],
  mount,
});
