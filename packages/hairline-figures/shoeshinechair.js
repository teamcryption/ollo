/**
 * Shoeshine chair: a raised shoeshine stand, a boxed seat with a tall back
 * and two arm panels on a platform, and in front of it two shoe-shaped
 * footrests on short posts, each with a heel stop. The pointer is the foot
 * coming up: the footrest nearest it tilts its toe up to meet it, the other
 * a little, falling off with distance. At rest one rest is raised, bright.
 * The slider is how far the footrests tilt.
 *
 * The pattern: a continuous lean (terrain's spring, one angle per rest); the
 * hit is on a fixed plane at the posts' tops, against their rest positions.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 14, ZT = 30, PX = 16, YS = [-12, 12], REST = [rad(7), rad(20)], FAV = 1;
const SOLE = fillet([[-6, -3.4], [0, -4.6], [9, -4.6], [13, -2.4], [13, 2.4], [9, 4.6], [0, 4.6], [-6, 3.4]].map(([u, v]) => [u * 1.6, v * 1.5]), [3, 3, 3, 3.4, 3.4, 3, 3, 3], 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-36, -30, 0], [38, 30, 0], [38, -30, 0], [-36, 30, 0], [-32, -20, 68], [-32, 20, 68], [PX + 22, 0, ZT + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-36, -30, 38, 30, 4, 1.4, 0, ZP);
  box(-30, -24, -4, -20, 1.5, 0.6, ZP, 46);
  box(-33, -20, -26, 20, 2, 0.8, ZP, 68);
  box(-26, -20, -3, 20, 3, 1.2, ZP, 34);
  box(-30, 20, -4, 24, 1.5, 0.6, ZP, 46);
  const rests = YS.map((y, k) => {
    const post = solid(g);
    put(post, prism(P, front, rings(PX - 1.8, y - 1.8, PX + 1.8, y + 1.8, 1.8, 0.6)[0], null, ZP, ZT));
    const plate = solid(g), lip = mk("path", { class: "sil" }, g);
    return { k, y, plate, lip, sp: spring(REST[k], { k: 100, c: 18 }), drawn: NaN };
  });

  function draw(r) {
    const b = r.sp.x;
    if (Math.abs(b - r.drawn) < 1e-5) return;
    r.drawn = b;
    const c = Math.cos(b), s = Math.sin(b);
    const W = (u, v, n) => P(PX + u * c - n * s, r.y + v, ZT + u * s + n * c);
    const lo = SOLE.map(([u, v]) => W(u, v, 0)), hi = SOLE.map(([u, v]) => W(u, v, 1.6));
    put(r.plate, { sil: poly(hull(lo.concat(hi))), crease: poly(hi) });
    r.lip.setAttribute("d", poly(hull([W(-10.2, -4.8, 0), W(-10.2, 4.8, 0), W(-10.2, -4.5, 7), W(-10.2, 4.5, 7), W(-7.6, -4.5, 7), W(-7.6, 4.5, 7)])));
  }
  const B = register(stage, (dt) => { let m = false; for (const r of rests) { if (stepS(r.sp, dt)) m = true; draw(r); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const r of rests) {
      const d = over ? Math.hypot(over[0] - PX, over[1] - r.y) : Infinity;
      if (d < bd) { bd = d; near = r; }
      r.sp.t = over ? rad(5) + rad(40) * reach * Math.max(0.12, clamp(1 - d / 34, 0, 1)) : REST[r.k];
    }
    const lit = over ? near : rests[FAV];
    for (const r of rests) { r.plate.sil.classList.toggle("hi", r === lit); r.lip.classList.toggle("hi", r === lit); }
    read.textContent = over ? near.k + 1 + " · " + Math.round((near.sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      over = x < -6 || x > PX + 36 || Math.abs(y) > 36 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { reach = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shoeshinechair",
  means: "A shoeshine stand: the footrest nearest the pointer tilts its toe up to meet the foot, the other a little.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.15],
  tour: [[256, 177], [218, 196], [253, 194], null],
  mount,
});
