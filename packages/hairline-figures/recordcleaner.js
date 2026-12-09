/**
 * Record cleaning machine: a cabinet with a round bath on top, a record
 * turning in it, and a vacuum arm on a post at the back corner. The pointer
 * starts a clean: the closer it comes to the record, the further the arm
 * swings in over the grooves and the faster the record turns. At rest the
 * arm is parked, its nozzle bright. The slider is the reach.
 *
 * The pattern: one spring on the swing; the hit is on the plane of the
 * record's top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, ringAt, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RX = -6, RY = -2, RR = 29, BZ = 18, TOP = 22.4, PX = 34, PY = -30, AL = 38;
const A0 = (205 * Math.PI) / 180, A1 = (146 * Math.PI) / 180;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 50 * value, over = null, drawn = NaN;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-40, -34, 0], [40, 34, 0], [40, -34, 0], [-40, 34, 0], [-40, -34, 30], [PX, PY - 8, 30], [RX, RY - RR - 4, 30]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-40, -34, 40, 34, 7, 1.6);
  put(solid(g), prism(P, front, bo, bi, 0, BZ));
  // the bath, then the record in it with two grooves, its label and a dot on the label
  put(solid(g), prism(P, front, at(circ(RR + 4, 64), RX, RY), at(circ(RR + 2.6, 64), RX, RY), BZ, BZ + 4));
  const disc = solid(g);
  put(disc, prism(P, front, at(circ(RR, 64), RX, RY), at(circ(RR - 1, 64), RX, RY), BZ + 2.6, TOP));
  for (const r of [22, 15]) mk("path", { class: "nf lo", d: poly(ringAt(P, at(circ(r, 48), RX, RY), TOP)) }, disc.g);
  mk("path", { class: "nf", d: poly(ringAt(P, at(circ(8.5, 40), RX, RY), TOP)) }, disc.g);
  place(flatDot(disc.g, C, 0.9, "dot m"), P(RX, RY, TOP));
  const spot = flatDot(disc.g, C, 1, "dot off");
  // the post and the arm with its nozzle
  put(solid(g), prism(P, front, at(circ(3.4, 24), PX, PY), at(circ(2.6, 24), PX, PY), BZ, 30));
  const noz = solid(g), arm = solid(g);
  const ARM = rings(-3, -1.7, AL, 1.7, 1.6, 0.6), NOZ = rings(AL - 30, -2.6, AL + 1, 2.6, 1.8, 0.8);
  const sp = spring(0);

  function draw() {
    const t = clamp(sp.x, 0, 1);
    if (t === drawn) return;
    drawn = t;
    const a = lerp(A0, A1, t);
    put(arm, prism(P, front, turn(ARM[0], a, PX, PY), turn(ARM[1], a, PX, PY), 27, 30));
    put(noz, prism(P, front, turn(NOZ[0], a, PX, PY), turn(NOZ[1], a, PX, PY), TOP + 0.8, 27));
    const b = 0.6 + t * Math.PI * 2.2;
    place(spot, P(RX + 5.5 * Math.cos(b), RY + 5.5 * Math.sin(b), TOP));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? 0 : 0.25 + 0.75 * clamp(1 - over / reach, 0, 1);
    noz.sil.classList.toggle("hi", over === null);
    disc.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(33 * sp.t) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), d = Math.hypot(x - RX, y - RY);
      over = d < RR + 34 ? d : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = 50 * v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "recordcleaner",
  means: "A record cleaning machine: near the pointer the vacuum arm swings in over the record and the record turns in its bath.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[193, 148], [140, 140], [256, 152], null],
  mount,
});
