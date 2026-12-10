/**
 * Self-steering gear: a frame on a yacht's transom, a tall wind vane pivoted
 * on top of its post and a pendulum oar hung below it in the water. The
 * pointer is where the wind comes from: the vane tilts toward it and the oar
 * swings out the same way, both on one spring. At rest the vane leans a
 * little to port and is bright.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -4, VZ = 66, OZ = 12, REST = 14, MAX = 38;
// plates in their own (x, h) plane: the vane stands up from its pivot, the oar hangs down from its own
const VANE = fillet([[-3, -1], [3, -1], [5, 34], [-13, 34], [-9, -1]], [1, 1, 2, 2, 1]);
const OAR = fillet([[-1.4, 0], [1.4, 0], [1.4, 26], [3.5, 30], [3.5, 52], [-5.5, 52], [-5.5, 30], [-1.4, 26]], [1, 1, 2, 2, 2.5, 2.5, 2, 2]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [[-70, -30, 12], [-22, 30, 12], [-70, 30, 12], [-22, -30, 12], [PX, 0, VZ + 36], [PX, 30, VZ + 26], [PX, -30, VZ + 26], [PX, 34, -30], [PX, -34, -30]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf dash", d: poly(circ(30, 48).map((q) => P(PX + q.u, q.v, 0))) }, g);
  put(solid(g), prism(P, front, ...rings(-70, -30, -22, 30, 10, 2), 12, 30));
  put(solid(g), prism(P, front, ...rings(-24, -2, PX, 2, 1, 0.5), 22, 25));
  const oar = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, circ(2.2, 20), null, OZ, VZ - 1));
  const vane = mk("path", { class: "sil" }, g), edge = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-3) return;
    drawn = a;
    const va = rad(a), oa = rad(a * 0.75);
    const V = (x, h, d) => P(PX + x, h * Math.sin(va) + d * Math.cos(va), VZ + h * Math.cos(va) - d * Math.sin(va));
    edge.setAttribute("d", poly(VANE.map(([x, h]) => V(x, h, -0.8))));
    vane.setAttribute("d", poly(VANE.map(([x, h]) => V(x, h, 0.8))));
    oar.setAttribute("d", poly(OAR.map(([x, h]) => P(PX + x, h * Math.sin(oa), OZ - h * Math.cos(oa)))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(a) {
    sp.t = a;
    vane.classList.toggle("hi", !over);
    oar.classList.toggle("hi", over);
    read.textContent = over ? Math.round(a) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x - PX, y) < 110;
      set(over ? clamp(y * 0.9, -MAX, MAX) : REST);
    },
    leave: () => { over = false; set(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  set(REST);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "selfsteering",
  means: "Self-steering gear on a transom: the wind vane tilts toward the pointer and the pendulum oar swings out the same way.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[201, 241], [290, 195], [175, 255], null],
  mount,
});
