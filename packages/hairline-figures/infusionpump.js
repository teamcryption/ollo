/**
 * Infusion pump: a rounded pump body with a display on its top and a door
 * on its front face, hinged at its left edge, over the tubing channel. The
 * pointer on the ground in front sets how far the door swings: it opens to
 * point at the pointer, and the rate bar on the display climbs with it. At
 * rest the door stands ajar and the rate bar is bright. The slider is how
 * quickly the door follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim on one hinge; the hit is on the ground plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -22, X1 = 22, Y0 = -14, Y1 = 14, H = 58, DZ0 = 8, DZ1 = 38, HX = X0 + 3, DW = 38, AMAX = 110, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  const far = (a) => [HX + DW * Math.cos(a * Math.PI / 180), Y1 + DW * Math.sin(a * Math.PI / 180)];
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, H], [X1, Y1, H], [...far(AMAX), DZ1], [...far(70), 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the body, its display and the tubing channel behind the door
  const [ro, ri] = rings(X0, Y0, X1, Y1, 6, 1.4);
  const body = solid(g);
  put(body, prism(P, front, ro, ri, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(X0 + 5, Y0 + 5, X1 - 5, Y1 - 5, 3, 4), H)) }, body.g);
  mk("path", { class: "nf lo", d: open([P(0, Y1, DZ1 + 6), P(0, Y1, DZ0 - 2)]) + open([P(0, Y1, DZ0 - 2), P(2, Y1 + 8, 0)]) }, body.g);
  const bar = mk("path", { class: "nf hi" }, g);
  const door = mk("path", { class: "sil" }, g), doorCr = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, active = false;

  function draw(a) {
    if (a === last) return;
    last = a;
    const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), nx = -s * 2, ny = c * 2;
    const [fx, fy] = far(a);
    const face = [[HX, Y1, DZ0], [fx, fy, DZ0], [fx, fy, DZ1], [HX, Y1, DZ1]];
    const pts = face.concat(face.map(([x, y, z]) => [x + nx, y + ny, z])).map((p) => P(...p));
    door.setAttribute("d", poly(hull(pts)));
    const out = face.map(([x, y, z]) => P(x + nx, y + ny, z));
    const hx = HX + (DW - 6) * c + nx, hy = Y1 + (DW - 6) * s + ny;
    doorCr.setAttribute("d", poly(out) + open([P(hx, hy, DZ0 + 10), P(hx, hy, DZ1 - 10)]));
    const t = clamp(a / AMAX, 0, 1);
    bar.setAttribute("d", open([P(X0 + 9, 0, H), P(X0 + 9 + t * (X1 - X0 - 18), 0, H)]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(a) {
    active = a !== null;
    sp.t = active ? a : REST;
    door.classList.toggle("hi", active);
    bar.classList.toggle("hi", !active);
    bar.classList.toggle("lo", active);
    read.textContent = active ? Math.round(20 + (a / AMAX) * 480) + " ml/h" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) > 80 || y > 80 || y < Y1) { set(null); return; }
      set(clamp(Math.atan2(y - Y1, x - HX) * 180 / Math.PI, 6, AMAX));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "infusionpump",
  means: "An infusion pump: its door swings open to point at the pointer, and the rate on its display climbs with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[67, 291], [120, 300], [170, 305], null],
  mount,
});
