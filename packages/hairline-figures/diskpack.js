/**
 * Disk pack: a stack of five platters on a bottom cover, under a clear lid
 * with a centre handle. The nearer the pointer comes, the higher the lid
 * lifts off and the faster the platters spin, a mark on the top platter
 * turning with them. At rest the lid sits a little raised, its handle bright.
 * The slider is the top speed.
 *
 * The pattern: a continuous answer on a spring (terrain), picked on a fixed plane.
 */
const {
  Cam, circ, clamp, fit, facing, flatDot, place, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 40, NP = 5, PITCH = 6, T = 1.4, Z0 = 4, LR = 46, LH = 36, LIFT = 30, REST = 5;
const ZTOP = Z0 + 3 + (NP - 1) * PITCH + T;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-LR, -LR, 0], [LR, LR, 0], [LR, -LR, 0], [-LR, LR, 0], [0, 0, Z0 + REST + LIFT + LH + 7]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R + 3, 64), circ(R + 1, 64), 0, Z0));
  const plats = [];
  for (let i = 0; i < NP; i++) {
    const z = Z0 + 3 + i * PITCH, s = solid(g);
    put(s, prism(P, front, circ(R, 64), circ(R - 2, 64), z, z + T));
    plats.push(s);
  }
  const mark = mk("path", { class: "lo" }, g), dot = flatDot(g, C, 1.6, "dot m");
  put(solid(g), prism(P, front, circ(10, 32), circ(8, 32), ZTOP, ZTOP + 3));
  const lid = solid(g), handle = solid(g);
  lid.sil.classList.add("nf");
  const e = spring(0);
  let ang = 0.6, last = "";

  function draw() {
    const lift = Z0 + REST + e.x * LIFT, key = lift.toFixed(2) + ang.toFixed(3);
    if (key === last) return;
    last = key;
    const c = Math.cos(ang), s = Math.sin(ang);
    mark.setAttribute("d", seg(P(c * 11, s * 11, ZTOP), P(c * (R - 4), s * (R - 4), ZTOP)));
    place(dot, P(c * (R - 6), s * (R - 6), ZTOP));
    put(lid, prism(P, front, circ(LR, 72), circ(LR - 2, 72), lift, lift + LH));
    put(handle, prism(P, front, circ(6, 32), circ(4.5, 32), lift + LH, lift + LH + 6));
  }

  const B = register(stage, (dt) => {
    const moving = stepS(e, dt), spin = e.x > 0.01;
    if (spin) ang = (ang + dt * e.x * 9) % (Math.PI * 2);
    draw();
    return moving || spin;
  });
  bag.add(B.unregister);

  function aim(t) {
    e.t = t;
    handle.sil.classList.toggle("hi", t === 0);
    plats[NP - 1].sil.classList.toggle("hi", t > 0);
    read.textContent = t > 0 ? Math.round((t * top) / 10) * 10 + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZTOP), d = Math.hypot(x, y);
      aim(d > 120 ? 0 : clamp(1 - (d - 15) / 95, 0.12, 1));
    },
    leave: () => aim(0),
  }));
  bag.add(() => svg.replaceChildren());
  aim(0);
  draw();
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "diskpack",
  means: "A disk pack under a clear lid: as the pointer nears, the lid lifts off and the platters spin up.",
  rules: [1, 3, 5, 8],
  range: [1200, 2400, 3600],
  tour: [[200, 149], [258, 181], [142, 181], null],
  mount,
});
