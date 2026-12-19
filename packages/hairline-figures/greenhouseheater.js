/**
 * Greenhouse heater: a paraffin heater, a round fuel tank with the wick
 * knob on its front, a tall square flue with a mica window, a vented cap
 * and a wire carry handle. The pointer sets the wick by where it is across
 * the heater: the knob turns and the flame in the window rises toward it,
 * and the flame is bright. At rest the flame is a low pilot, the knob
 * bright. The slider is the most the wick will give.
 *
 * The pattern: one value from the pointer (spring), turning a knob and
 * growing a flame.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TR = 20, TZ = 16, FW = 10, FZ = 66, REST = 0.12;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-TR, -TR, 0], [TR, TR, 0], [TR, -TR, 0], [-TR, TR, 0], [0, 0, 86], [17, 17, 8]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, disc(TR), disc(TR - 1.6), 0, TZ));
  const [fr, fi] = rings(-FW, -FW, FW, FW, 3, 1);
  const flue = solid(g);
  put(flue, prism(P, front, fr, fi, TZ, FZ));
  // the mica window on the flue's right face, the flame behind it
  const win = fillet([[-7, 23], [7, 23], [7, 52], [-7, 52]], [2, 2, 2, 2], 4).map(([y, z]) => P(FW, y, z));
  mk("path", { class: "nf", d: poly(win) }, flue.g);
  const flame = mk("path", { class: "nf" }, flue.g);
  let [cr, ci] = rings(-13, -13, 13, 13, 4, 1.2);
  put(solid(g), prism(P, front, cr, ci, FZ, FZ + 4));
  [cr, ci] = rings(-8, -8, 8, 8, 3, 1);
  const top = solid(g);
  put(top, prism(P, front, cr, ci, FZ + 4, FZ + 7));
  mk("path", { class: "nf lo", d: [-3, 0, 3].map((x) => seg(P(x, -4.5, FZ + 7), P(x, 4.5, FZ + 7))).join("") }, top.g);
  const arch = [];
  for (let k = 0; k <= 16; k++) { const t = (k / 16) * Math.PI; arch.push(P(0, 12 * Math.cos(t), FZ + 4 + 15 * Math.sin(t))); }
  mk("path", { class: "nf", d: open(arch) }, g);

  // the wick knob: a short drum on the tank's front, a notch that turns
  const u = [Math.SQRT1_2, -Math.SQRT1_2], dir = [Math.SQRT1_2, Math.SQRT1_2], KZ = 8;
  const at = (d, r, a) => P(dir[0] * d + r * Math.cos(a) * u[0], dir[1] * d + r * Math.cos(a) * u[1], KZ + r * Math.sin(a));
  const ringK = (d, r) => { const o = []; for (let k = 0; k < 20; k++) o.push(at(d, r, (k / 20) * Math.PI * 2)); return o; };
  const knob = solid(g);
  put(knob, { sil: poly(hull(ringK(TR - 1, 4.5).concat(ringK(TR + 3.5, 4.5)))), crease: poly(ringK(TR + 3.5, 3.6)) });
  const notch = mk("path", { class: "nf" }, knob.g);

  const lv = spring(REST);
  let last = NaN;
  function draw(l) {
    if (l === last) return;
    last = l;
    const a = Math.PI / 2 - l * Math.PI * 1.5;
    notch.setAttribute("d", seg(at(TR + 3.5, 0.6, a), at(TR + 3.5, 3.4, a)));
    const h = 4 + 21 * l, w = 2 + 3 * l, pts = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
      pts.push(s < 0 ? [w * c, 25 + w + w * s] : [w * c * (1 - s) ** 0.7, 25 + w + (h - w) * s]);
    }
    flame.setAttribute("d", poly(pts.map(([y, z]) => P(FW, y, z))));
  }

  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(clamp(lv.x, 0, 1)); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const t = over === null ? REST : clamp((over + 50) / 100, 0.15, 1) * amp;
    lv.t = t;
    flame.classList.toggle("hi", over !== null);
    knob.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(3 + t * 9) + " °C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x - y) > 150 ? null : x - y; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "greenhouseheater",
  means: "A paraffin greenhouse heater: the wick knob turns and the flame in the window rises as the pointer moves across it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[160, 200], [222, 161], [285, 235], null],
  mount,
});
