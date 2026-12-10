/**
 * Diamond shears: a glassblower's shears lying open on the bench, two flat
 * steel arms crossed at a pivot screw, each blade cut with a V so that, shut,
 * the blades leave a diamond. The pointer, along the shears, closes them: both
 * arms swing on one spring and the read-out gives the opening in degrees. At
 * rest they lie part open, the pivot screw bright.
 * The slider is how quickly the arms follow (a stiffer or softer spring).
 */
const {
  Cam, fit, poly, proj, fillet, circ, unproj, clamp, lerp, rad, spring, stepS,
  disposer, mk, pointer, register, flatDot, place,
} = HL;

const ARM = [[-50, -2.5], [-6, -2.5], [10, 0], [17, 0], [25, 5.5], [33, 0], [46, 0], [42, 8.5], [6, 9], [-6, 5], [-50, 5]];
const LOOP = -57, REST = 13, MAX = 24, BASE = -18, T = 2.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  const ext = [];
  for (const s of [-1, 1]) for (const [u, v] of [[48, 10 * s], [-66, 10 * s], [-66, -10 * s]]) {
    const a = rad(BASE + s * MAX);
    ext.push([u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a), 0]);
  }
  fit(C, ext.concat([[0, 0, T]]), 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const arms = [-1, 1].map((s) => {
    const grp = mk("g", {}, g);
    return { s, under: mk("path", { class: "" }, grp), top: mk("path", { class: "sil" }, grp), eye: mk("path", { class: "nf lo" }, grp) };
  });
  const pin = flatDot(g, C, 2.2, "dot");
  place(pin, P(0, 0, T));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const h = sp.x;
    if (Math.abs(h - drawn) < 1e-3) return;
    drawn = h;
    for (const arm of arms) {
      const a = rad(BASE + arm.s * h), c = Math.cos(a), sn = Math.sin(a);
      const W = (u, v) => [u * c - v * arm.s * sn, u * sn + v * arm.s * c];
      const at = (z) => {
        const body = fillet(ARM.map(([u, v]) => P(...W(u, v), z)), ARM.map(() => 1.6), 3);
        const ring = circ(8, 28).map((q) => P(...W(LOOP + q.u, 1 + q.v), z));
        return poly(body) + poly(ring);
      };
      arm.under.setAttribute("d", at(0));
      arm.top.setAttribute("d", at(T));
      arm.eye.setAttribute("d", poly(circ(4.6, 24).map((q) => P(...W(LOOP + q.u, 1 + q.v), T))));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : over;
    pin.setAttribute("class", over === null ? "dot" : "dot m");
    for (const arm of arms) arm.top.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(over * 2) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      const u = x * Math.cos(rad(BASE)) + y * Math.sin(rad(BASE)), v = -x * Math.sin(rad(BASE)) + y * Math.cos(rad(BASE));
      over = Math.abs(v) > 40 || u < -80 || u > 64 ? null : lerp(MAX, 0, clamp((u + 60) / 106, 0, 1));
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
  name: "diamondshears",
  means: "Diamond shears lying open: the pointer along them closes the two V-cut blades until they shut round a diamond.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 145], [220, 170], [304, 196], null],
  mount,
});
