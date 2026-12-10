/**
 * Winch beck: a deep dye tank, and above its open bath a slatted winch reel
 * lying between two stands, with three ropes of cloth running up from the
 * bath over the reel and back down into it. The pointer slides along the
 * tank: the reel turns after it and the cloth circulates, marks on each rope
 * travelling down into the bath. At rest the reel stands part turned,
 * bright. The slider is where it rests.
 *
 * The pattern: one part following the pointer along a track (slide).
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 72, W = 44, TZ = 26, XR = 36, ZR = TZ + 18, R = 8, YS = [12, 22, 32], XB = 9, XF = L - 9;

function mount({ stage, svg, read }, value) {
  let rest = clamp(value, 0, L), over = false;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [XR, 0, ZR + R + 2], [XR, W, ZR + R + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const ring = (r, y) => { const p = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; p.push(P(XR + r * Math.cos(t), y, ZR + r * Math.sin(t))); } return p; };

  box(solid(g), 0, 0, L, W, 0, TZ, 6, 3);
  // the rope's two runs: up from the bath behind the reel, down into it in front
  const runB = (y) => [[XB, y, TZ], [XR - R, y, ZR]], runF = (y) => [[XR + R, y, ZR], [XF, y, TZ]];
  mk("path", { class: "nf", d: YS.map((y) => seg(...runB(y).map((p) => P(...p)))).join("") }, g);
  box(solid(g), XR - 3, -2, XR + 3, 2, TZ, ZR + 2, 1.5, 0.6);
  const reel = solid(g), slats = mk("path", { class: "nf lo" }, g);
  reel.sil.classList.add("hi");
  put(reel, { sil: poly(hull(ring(R, 3).concat(ring(R, W - 3)))), crease: poly(ring(R - 1.4, W - 3)) });
  mk("path", { class: "nf", d: YS.map((y) => seg(...runF(y).map((p) => P(...p)))).join("") }, g);
  const marks = mk("path", { class: "nf lo" }, g);
  box(solid(g), XR - 3, W - 2, XR + 3, W + 2, TZ, ZR + 2, 1.5, 0.6);

  const sp = spring(rest);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const a = s * 0.2;
    let d = "";
    for (let i = 0; i < 8; i++) {
      const t = a + (i / 8) * Math.PI * 2, c = Math.cos(t), n = Math.sin(t);
      if (0.61 * c + 0.5 * n < 0.15) continue;
      d += seg(P(XR + (R + 0.5) * c, 5, ZR + (R + 0.5) * n), P(XR + (R + 0.5) * c, W - 5, ZR + (R + 0.5) * n));
    }
    slats.setAttribute("d", d);
    let m = "";
    for (const y of YS) for (let i = 0; i < 3; i++) {
      const f = (i / 3 + s * 0.02) % 1, [p, q] = i === 2 ? runB(y) : runF(y);
      const x = p[0] + (q[0] - p[0]) * f, z = p[2] + (q[2] - p[2]) * f;
      m += seg(P(x, y - 2.5, z), P(x, y + 2.5, z));
    }
    marks.setAttribute("d", m);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; sp.t = rest; read.textContent = "rest"; B.wake(); return; }
    const [wx, wy] = unproj(C, p[0], p[1], TZ);
    if (wy < -16 || wy > W + 16 || wx < -10 || wx > L + 10) return aim(null);
    over = true;
    sp.t = clamp(wx, 0, L);
    read.textContent = Math.round(lerp(20, 60, sp.t / L)) + " rpm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rest = clamp(v, 0, L); if (!over) { sp.t = rest; B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "winchbeck",
  means: "A winch beck: the winch reel turns after the pointer and the ropes of cloth circulate down through the dye bath.",
  rules: [1, 3, 5, 6],
  range: [0, 30, 72],
  tour: [[138, 120], [188, 145], [262, 182], null],
  mount,
});
