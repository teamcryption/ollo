/**
 * Egg coddler: a porcelain cup, wider at the top, and its screw lid with a
 * wire lifting ring. The pointer is the hand: the nearer it comes, the more
 * the lid unscrews, turning, lifting and drifting off toward the pointer. At
 * rest the lid sits a quarter turn loose, bright. The slider is how far the
 * hand reaches.
 *
 * The pattern: a continuous falloff (terrain's spring, on the turn and the
 * drift); the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const RF = 12, RT = 18, H = 32, LH = 7, LIFT = 14, DRIFT = 9, TURN = 300, REST = 0.12;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 90 * value;
  const C = Cam(45, 0.5, 4.1);
  const ext = [[-RT - 14, -RT - 14, 0], [RT + 14, RT + 14, 0], [RT + 14, -RT - 14, H + LIFT + LH + 9], [-RT - 14, RT + 14, H + LIFT + LH + 9]];
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RF + 1, 48), circ(RF - 0.2, 48), 0, 2.5));
  put(solid(g), {
    sil: poly(hull(ringAt(P, circ(RF, 56), 2.5).concat(ringAt(P, circ(RT - 2, 56), H - 6), ringAt(P, circ(RT - 1, 56), H)))),
    crease: open(ringAt(P, run(circ(RT - 2.6, 56), front), H)),
  });
  const lidG = mk("g", {}, g);
  const lid = solid(lidG), cap = solid(lidG);
  lid.sil.classList.add("hi");
  const loop = mk("path", { class: "nf sil" }, lidG), mark = mk("circle", { class: "dot m", r: 1.1 }, lidG);

  const t = spring(REST), ox = spring(0), oy = spring(0);
  let key = "";
  function draw() {
    const k = t.x.toFixed(4) + ox.x.toFixed(3) + oy.x.toFixed(3);
    if (k === key) return;
    key = k;
    const z = H + LIFT * t.x, a = (TURN * t.x * Math.PI) / 180, x = ox.x, y = oy.x;
    put(lid, prism(P, front, at(circ(RT + 0.6, 56), x, y), at(circ(RT - 0.8, 56), x, y), z, z + LH));
    put(cap, prism(P, front, at(circ(RT - 5, 48), x, y), at(circ(RT - 6.2, 48), x, y), z + LH, z + LH + 2));
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const th = (i / 16) * Math.PI, r = 7 * Math.cos(th);
      pts.push(P(x + r * Math.cos(a), y + r * Math.sin(a), z + LH + 2 + 8 * Math.sin(th)));
    }
    loop.setAttribute("d", open(pts));
    place(mark, P(x + (RT - 1.5) * Math.cos(a + 1.3), y + (RT - 1.5) * Math.sin(a + 1.3), z + LH));
  }

  const B = register(stage, (dt) => { const m = [t, ox, oy].map((s) => stepS(s, dt)).some(Boolean); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let f = REST, dx = 0, dy = 0;
    if (over) {
      const d = Math.hypot(over[0], over[1]);
      f = clamp(REST + (1 - REST) * clamp(1 - d / reach, 0, 1), REST, 1);
      if (d > 1) { dx = over[0] / d; dy = over[1] / d; }
    }
    t.t = f; ox.t = dx * DRIFT * f; oy.t = dy * DRIFT * f;
    read.textContent = over ? Math.round(TURN * f) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x, y) > 120 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { reach = 90 * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "eggcoddler",
  means: "An egg coddler: the screw lid turns, lifts and drifts off toward the pointer, further the nearer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 272], [150, 255], [250, 255], null],
  mount,
});
