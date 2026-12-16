/**
 * Leading lights: a low front light and a tall rear light on a spit of shore,
 * set on one line out to sea, and a small boat on the water. The pointer is
 * where the boat steers across the channel, on a spring; two dashed sight
 * lines run from it to the lanterns, and when it sits on the line the rear
 * light stands over the front one and is bright. At rest the boat is a little
 * off the line. The read-out is the boat's bearing off the line in degrees.
 *
 * The pattern: a continuous position (a spring along one axis); the hit is
 * on the water's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FR = [-4, 0], RR = [-52, 0], HF = 26, HR = 56, BD = 44, SPAN = 32, REST = 12;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const L = (l) => [BD, l];
  const ext = [[-64, -16, -4], [10, 16, -4], [-64, 16, -4], [10, -16, -4], [...RR, HR + 10], [BD + 14, SPAN + 6, 0], [BD - 14, -SPAN - 6, 0], [BD, -SPAN, 24]];
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sight = mk("path", { class: "dash" }, g);
  const [sr, si] = rings(-64, -16, 10, 16, 10, 2);
  put(solid(g), prism(P, front, turn(sr, 0, 0, 0), si, -4, 0));
  const tower = ([x, y], h, w) => {
    const [r, i] = rings(x - w, y - w, x + w, y + w, w * 0.4, 0.8);
    put(solid(g), prism(P, front, r, i, 0, h));
    const [lr, li] = rings(x - 3.4, y - 3.4, x + 3.4, y + 3.4, 3.4, 0.8);
    const lan = solid(g);
    put(lan, prism(P, front, lr, li, h, h + 6));
    const [cr, ci] = rings(x - 4.6, y - 4.6, x + 4.6, y + 4.6, 4.6, 1);
    put(solid(g), prism(P, front, cr, ci, h + 6, h + 7.6));
    return lan;
  };
  const rear = tower(RR, HR, 5.5), fore = tower(FR, HF, 4.5);
  const boat = solid(g), mast = mk("path", { class: "nf sil" }, g);
  const HULL = rings(-12, -4.6, 12, 4.6, 4.6, 1.2);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const [bx, by] = L(sp.x), a = 0;
    put(boat, prism(P, front, turn(HULL[0], a, bx, by), turn(HULL[1], a, bx, by), 0, 5));
    const top = P(bx - 2, by, 24);
    mast.setAttribute("d", seg(P(bx - 2, by, 5), top));
    sight.setAttribute("d", seg(top, P(...FR, HF + 3)) + seg(top, P(...RR, HR + 3)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function set(on, l) {
    sp.t = on ? l : REST;
    const deg = on ? (Math.atan2(l, BD + 4) * 180) / Math.PI : 0, lined = on && Math.abs(deg) < 1.5;
    rear.sil.classList.toggle("hi", !on || lined);
    boat.sil.classList.toggle("hi", on && !lined);
    read.textContent = on ? `${Math.abs(deg).toFixed(1)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < 18 || x > BD + 40) return set(false);
      set(true, Math.round(clamp(y, -SPAN, SPAN)));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "leadinglights",
  means: "Leading lights on a shore: steer the boat across the channel until the rear light stands over the front one; the read-out gives the bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 250], [315, 215], [225, 262], null],
  mount,
});
