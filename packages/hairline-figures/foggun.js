/**
 * Fog gun: a fog cannon on its generator housing, a turret post and a long
 * barrel with a flared muzzle. The pointer's height is the elevation: the
 * barrel tips up or down on a spring, and a puff of fog rolls out of the
 * muzzle, its rings swelling one after another. At rest it sits low with a
 * small puff, the muzzle bright. The read-out is the elevation in degrees.
 *
 * The pattern: a continuous aim (one spring on the angle) and a discrete puff
 * (a tween per ring, staggered); the hit reads the pointer's screen height.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, circ, spring, stepS, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 3.0, PIV = [0, 0, 26], REST = 14, AX = [Math.SQRT1_2, -Math.SQRT1_2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  const reach = (el, o) => [PIV[0] + AX[0] * Math.cos(el) * o, PIV[1] + AX[1] * Math.cos(el) * o, PIV[2] + Math.sin(el) * o];
  fit(C, [[-20, 20, 0], [-20, -16, 0], [20, -16, 0], reach(0, 78), reach(0.96, 74), reach(0.96, -14), [-16, 16, 36]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(-18, -14, 18, 14, 5, 1.6);
  put(solid(g), prism(P, front, hr, hi, 0, 16));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.8, 32), 16, 19));
  put(solid(g), prism(P, front, circ(4, 20), null, 19, PIV[2]));
  const body = mk("path", { class: "sil" }, g), cuff = mk("path", { class: "sil" }, g), muzzle = mk("path", { class: "nf hi" }, g);
  const puffs = [0, 1, 2].map((k) => ({ k, el: mk("path", { class: "nf lo" }, g), tw: tween(0.3) }));
  let gain = value, over = null, key = "";
  const el = spring((REST * Math.PI) / 180);
  const u = [AX[1], -AX[0], 0];

  function ring(e, o, r, n = 28) {
    const d = [AX[0] * Math.cos(e), AX[1] * Math.cos(e), Math.sin(e)], c = reach(e, o);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
  }

  function draw(now) {
    const e = el.x, s = puffs.map((p) => tval(p.tw, now).toFixed(3)).join(), k = e.toFixed(4) + s;
    if (k === key) return;
    key = k;
    body.setAttribute("d", poly(hull(ring(e, -12, 6).concat(ring(e, 46, 7)))));
    cuff.setAttribute("d", poly(hull(ring(e, 44, 8.4).concat(ring(e, 54, 10)))));
    muzzle.setAttribute("d", poly(ring(e, 54, 8.6)));
    for (const p of puffs) {
      const f = tval(p.tw, now), o = 58 + (p.k + 1) * 6 * f, r = 4 + (p.k + 2) * 2.6 * f;
      const c = P(...reach(e, o)), R = r * S;
      p.el.setAttribute("d", poly(circ(1, 20).map((q) => [c[0] + R * q.u, c[1] + R * q.v * 0.8 - (p.k * f * 3)])));
    }
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(el, dt);
    draw(now);
    return m || puffs.some((p) => !tdone(p.tw, now));
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    const deg = over == null ? REST : over;
    el.t = (deg * Math.PI) / 180;
    puffs.forEach((p) => tset(p.tw, over == null ? 0.3 : clamp(gain, 0.4, 1), now, p.k * 45));
    read.textContent = over == null ? "rest" : Math.round(deg) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = Math.round(clamp(((236 - p[1]) / 170) * 55, 0, 55)); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { gain = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "foggun",
  means: "A fog cannon on its housing: the barrel elevates with the pointer's height and rolls a puff of fog rings from the muzzle.",
  rules: [2, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[260, 90], [240, 240], [140, 150], null],
  mount,
});
