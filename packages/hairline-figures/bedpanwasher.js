/**
 * Bedpan washer: a tall disinfector cabinet with a control strip on top and
 * a loading door hinged at its foot over the washing chamber. As the pointer
 * nears, the door drops open toward it on a spring and lights. At rest the
 * door stands just ajar and the panel's lamp is bright. The slider is how
 * far the door may drop.
 *
 * The pattern: one continuous angle (a spring), read from the pointer's
 * screen distance to a fixed point, never from the moving door.
 */
const {
  Cam, clamp, fillet, fit, lerp, open, poly, prism, proj, rad, rings, facing, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X = 26, HZ = 28, H = 40, W = 20, REST = 0.08, RAD = 150, V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxDeg = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [-26, -26, 86], [X + H, W, HZ], [X + H, -W, HZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [o, i] = rings(-26, -26, 26, 26, 7, 1.6);
  const body = solid(g);
  put(body, prism(P, front, o, i, 0, 86));
  const face = (pts) => poly(fillet(pts, [3, 3, 3, 3]).map(([y, z]) => P(X, y, z)));
  mk("path", { class: "nf lo", d: face([[-17, 31], [17, 31], [17, 65], [-17, 65]]) + face([[-20, 73], [20, 73], [20, 80], [-20, 80]]) }, body.g);
  mk("path", { class: "nf lo", d: open([[-9, 40], [-9, 52], [9, 52], [9, 40]].map(([y, z]) => P(X, y, z))) }, body.g);
  const lamp = flatDot(g, C, 1.8, "dot");
  place(lamp, P(X, 14, 76.5));
  const inner = mk("path", { class: "lo" }, g), outer = mk("path", { class: "sil" }, g), handle = mk("path", { class: "nf lo" }, g);

  const s = spring(REST);
  let last = NaN, over = false;

  function draw() {
    if (s.x === last) return;
    last = s.x;
    const b = rad(maxDeg * clamp(s.x, 0, 1.05)), n = [Math.cos(b), 0, -Math.sin(b)];
    const pt = (y, h, off) => P(X + 0.4 + h * Math.sin(b) + n[0] * off, y, HZ + h * Math.cos(b) + n[2] * off);
    const plate = (off) => poly(fillet([[-W, 0], [W, 0], [W, H], [-W, H]], [2, 2, 4, 4]).map(([y, h]) => pt(y, h, off)));
    const toward = n[0] * V[0] + n[2] * V[2] > 0;
    inner.setAttribute("d", plate(toward ? 0 : 2));
    outer.setAttribute("d", plate(toward ? 2 : 0));
    handle.setAttribute("d", toward ? poly([pt(-8, 35, 2), pt(8, 35, 2), pt(8, 37, 2), pt(-8, 37, 2)]) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const anchor = P(X + 20, 0, 40);
  function set(close) {
    over = close !== null;
    s.t = over ? lerp(0.35, 1, close) : REST;
    outer.classList.toggle("hi", over);
    lamp.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? Math.round(lerp(85, 40, close)) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const d = Math.hypot(p[0] - anchor[0], p[1] - anchor[1]); set(d < RAD ? clamp(1 - d / RAD, 0, 1) : null); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return { set: (v) => { maxDeg = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "bedpanwasher",
  means: "A bedpan washer-disinfector: its loading door drops open toward the pointer as it nears.",
  rules: [1, 3, 5, 8],
  range: [50, 85, 95],
  tour: [[238, 205], [281, 251], [200, 150], null],
  mount,
});
