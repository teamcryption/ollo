/**
 * Hubbard tank: a deep rounded tub with a hoist post at its back corner, a
 * boom out over the tub, and a stretcher slung from the boom's hook on four
 * cables. The pointer is how deep: the nearer it comes to the middle of the
 * tub, the lower the stretcher goes, on a spring, into the water behind the
 * tub's near wall. At rest the stretcher hangs just above the rim, bright.
 * The slider is the spring.
 *
 * The pattern: a continuous value (terrain's spring, on one height); the hit
 * is on the plane of the tub's rim, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 24, HOOK = 80, BOOM = 94, LOW = 16, HIGH = 46, REST = 38, PX = -46, PY = -28;

function rot(ring, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-36, -20, 0], [36, 20, 0], [36, -20, 0], [-36, 20, 0], [PX - 9, PY - 9, 0], [PX, PY, BOOM + 2], [6, 4, BOOM + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the hoist post on its foot, behind the tub
  const [fr, fi] = rings(PX - 8, PY - 8, PX + 8, PY + 8, 6, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  put(solid(g), prism(P, front, rot(circ(3, 24), PX, PY, 0), null, 4, BOOM));
  // the tub: its body, the far lip and the water line seen through the opening
  const outer = rrect(-35, -19, 35, 19, 13, 6), inner = rrect(-31.5, -15.5, 31.5, 15.5, 9.5, 6);
  const body = prism(P, front, outer, null, 0, TZ).sil;
  mk("path", { class: "sil", d: body }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, inner, TZ)) + poly(ringAt(P, rrect(-30, -14, 30, 14, 8, 6), TZ - 6)) }, g);
  // the stretcher on its cables, and the block on the hook
  const sg = mk("g", {}, g), str = solid(sg), cables = mk("path", { class: "nf lo" }, sg), block = solid(sg);
  const [sr, si] = rings(-22, -8, 22, 8, 3, 0.8);
  put(block, prism(P, front, ...rings(-3, -3, 3, 3, 1.5, 0.6), HOOK, HOOK + 5));
  // the tub's near wall over whatever is inside, then its outline again
  const over = mk("g", {}, g);
  const fi2 = run(inner, front), fo2 = run(outer, front);
  mk("path", { class: "fo", d: poly(ringAt(P, fi2, TZ).concat(ringAt(P, fo2, 0).reverse())) }, over);
  mk("path", { class: "nf sil", d: body }, over);
  mk("path", { class: "nf lo", d: open(ringAt(P, fi2, TZ)) }, over);
  // the boom, from the post's top out over the tub
  const ba = Math.atan2(-PY, -PX), bl = Math.hypot(PX, PY) + 7;
  const [wr, wi] = rings(0, -2.4, bl, 2.4, 2, 0.6);
  put(solid(g), prism(P, front, rot(wr, PX, PY, ba), rot(wi, PX, PY, ba), BOOM - 4, BOOM));
  put(solid(g), prism(P, front, rot(circ(4.6, 24), PX, PY, 0), rot(circ(3.7, 24), PX, PY, 0), BOOM - 5, BOOM + 1.5));

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;
  str.sil.classList.add("hi");

  function draw() {
    if (h.x === last) return;
    last = h.x;
    const z = h.x, zt = z + 2.5;
    put(str, prism(P, front, sr, si, z, zt));
    const top = P(0, 0, HOOK);
    cables.setAttribute("d", [[-20, -6], [20, -6], [-20, 6], [20, 6]].map(([x, y]) => seg(P(x, y, zt), top)).join("") + seg(P(0, 0, HOOK + 5), P(0, 0, BOOM - 4)));
    if (z > TZ + 1) over.after(sg); else over.before(sg);
    read.textContent = on ? Math.round((HIGH - z) * 2) + " cm" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function lower(t) {
    on = t !== null;
    h.t = on ? t : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ), r = Math.hypot(x / 40, y / 24);
      if (r > 2.2) return lower(null);
      lower(lerp(LOW, HIGH, clamp((r - 0.25) / 1.2, 0, 1)));
    },
    leave: () => lower(null),
  }));
  bag.add(() => svg.replaceChildren());
  lower(null);
  draw();
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hubbardtank",
  means: "A Hubbard tank with a hoist: the nearer the pointer comes to the tub's middle, the lower the stretcher goes into the water.",
  rules: [1, 3, 6, 8],
  range: [0.5, 1, 1.6],
  tour: [[260, 190], [200, 214], [140, 200], null],
  mount,
});
