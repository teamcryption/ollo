/**
 * Pelorus: a bearing ring on a pedestal, a flat card on a gimbal bowl, and a
 * sight vane laid across it with an upright sight at each end. The pointer is
 * the mark to take a bearing on: the vane turns on its card to aim at it, on
 * a spring. At rest the vane sits a little off the lubber line, whose dot is
 * bright. The slider is how quickly the vane follows.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 34, H = 44, ARM = R - 5, REST = 0.6;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const shift = (ring, du, dv) => ring.map((q) => ({ ...q, u: q.u + du, v: q.v + dv }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-R, -R, H], [R, R, H], [R, -R, H], [-R, R, H], [20, 20, 0], [-20, -20, 0], [0, 0, H + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(20, 48), circ(18.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(5, 32), null, 3, H - 6));
  put(solid(g), prism(P, front, circ(13, 48), circ(11.8, 48), H - 6, H - 1));
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 1.6, 72), H - 1, H + 1));
  for (let k = 0; k < 12; k++) {
    if (k === 0) continue;
    const a = (k / 12) * Math.PI * 2;
    place(flatDot(g, C, 0.9, "dot off"), P((R - 4) * Math.cos(a), (R - 4) * Math.sin(a), H + 1));
  }
  const lubber = flatDot(g, C, 1.5, "dot");
  place(lubber, P(R - 4, 0, H + 1));
  const bar = solid(g), pin = solid(g), far = solid(g), near = solid(g);
  const [BR, BI] = rings(-ARM, -1.6, ARM, 1.6, 1, 0.5), [SR, SI] = rings(-1, -4.5, 1, 4.5, 0.6, 0.3);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(bar, prism(P, front, turn(BR, a), turn(BI, a), H + 1, H + 3));
    put(pin, prism(P, front, circ(3, 24), circ(2.2, 24), H + 3, H + 5));
    const ends = [ARM, -ARM].map((u) => ({ u, d: u * (Math.cos(a) + Math.sin(a)) })).sort((p, q) => p.d - q.d);
    [far, near].forEach((s, i) => {
      const r = turn(shift(SR, ends[i].u, 0), a), ri = turn(shift(SI, ends[i].u, 0), a);
      put(s, prism(P, front, r, ri, H + 1, H + 17));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    sp.t = sp.t + wrap(aim - sp.t);
    lubber.setAttribute("class", over ? "dot m" : "dot");
    for (const s of [far, near]) s.sil.classList.toggle("hi", !!over);
    const deg = Math.round(((aim * 180) / Math.PI + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), r = Math.hypot(x, y);
      over = r < 4 || r > R + 70 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pelorus",
  means: "A pelorus on its pedestal: the sight vane turns on the bearing card to aim at the pointer, and reads the bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[209, 88], [290, 180], [110, 160], null],
  mount,
});
