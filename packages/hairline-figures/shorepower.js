/**
 * Shore power pedestal: a post on the pontoon with a cap, a round socket on
 * its face under a hinged flap, and a plug on its cable lying on the boards.
 * The pointer is the boat coming alongside: as it nears, the flap lifts on a
 * spring and the plug rises and pushes into the socket, the current read-out
 * climbing with it. At rest the flap is barely ajar, and bright.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rad, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SZ = 34, HZ = 41, FL = 13, REST = 0.1;
const PLUG0 = [40, 16, 3.4], PLUG1 = [16.5, 0, SZ], CABLE_END = [62, 36, 0];
const FLAP = fillet([[0, -6], [FL, -6], [FL, 6], [0, 6]], [1, 2, 2, 1]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-26, -26, -3], [66, 40, -3], [66, -26, -3], [-26, 40, -3], [0, 0, 56], [24, 0, 54]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-26, -26, 66, 40, 5, 1.6), -3, 0));
  put(solid(g), prism(P, front, ...rings(-10, -10, 10, 10, 3, 1), 0, 50));
  put(solid(g), prism(P, front, ...rings(-12.5, -12.5, 12.5, 12.5, 4, 1.2), 50, 55));
  const ringYZ = (x, y, z, r) => circ(r, 28).map((q) => P(x, y + q.u, z + q.v));
  mk("path", { class: "nf lo", d: poly(ringYZ(10.1, 0, SZ, 4.6)) + poly(ringYZ(10.1, 0, SZ, 2)) }, g);
  const flap = mk("path", {}, g), body = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  const cable = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const o = clamp(sp.x, 0, 1);
    if (Math.abs(o - drawn) < 1e-4) return;
    drawn = o;
    const f = rad(lerp(6, 105, Math.min(1, o * 1.6)));
    flap.setAttribute("d", poly(FLAP.map(([d, y]) => P(10.3 + d * Math.sin(f), y, HZ - d * Math.cos(f)))));
    // the plug lifts off the boards first, then slides along x into the socket
    const lift = Math.min(1, o * 1.6), push = clamp((o - 0.55) / 0.45, 0, 1);
    const c = [lerp(PLUG0[0], PLUG1[0] + 14, lift), lerp(PLUG0[1], PLUG1[1], lift), lerp(PLUG0[2], PLUG1[2], lift)];
    c[0] = lerp(c[0], PLUG1[0], push);
    const tipX = c[0] - 6, backX = c[0] + 6;
    body.setAttribute("d", poly(hull(ringYZ(tipX, c[1], c[2], 2.6).concat(ringYZ(backX, c[1], c[2], 3.4)))));
    cap.setAttribute("d", poly(ringYZ(backX, c[1], c[2], 2.2)));
    const a = [backX, c[1], c[2]], m = [lerp(a[0], CABLE_END[0], 0.3) + 6, lerp(a[1], CABLE_END[1], 0.5), 0];
    cable.setAttribute("d", open(Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, q = (j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * m[j] + t * t * CABLE_END[j];
      return P(q(0), q(1), Math.max(0.3, q(2)));
    })));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(o) {
    sp.t = o;
    flap.classList.toggle("hi", !over);
    body.classList.toggle("hi", over);
    read.textContent = over ? Math.round(32 * clamp((o - 0.6) / 0.4, 0, 1)) + "A" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - 10, y - 6);
      over = d < 95;
      set(over ? clamp(1 - (d - 14) / 60, 0, 1) : REST);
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
  name: "shorepower",
  means: "A shore power pedestal: as the pointer nears, the socket flap lifts and the cable's plug rises and pushes in.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[212, 212], [255, 190], [160, 215], null],
  mount,
});
