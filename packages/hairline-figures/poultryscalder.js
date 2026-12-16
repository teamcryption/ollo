/**
 * Poultry scalder: a hot-water tank with a round wire basket hung from a
 * hoist arm on a post. The pointer's height over the scalder is the basket's:
 * low dunks it into the tank, high lifts it clear of the rim. At rest the
 * basket hangs half in, and the water's opening is bright. The read-out is
 * the water's heat, which drops a little as the load goes in. The slider is
 * how deep the basket may go.
 *
 * The pattern: a continuous depth on a spring; the hit is static screen bands
 * from the rest pose (rule 01). The tank's front wall is painted over the
 * basket, so what is under the water is hidden honestly.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 36, BR = 17, BH = 22, AH = 100, PX = -46, REST = 0.3;
const UP = TZ + 8, DOWN = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-34, -26, 0], [34, 26, 0], [34, -26, 0], [-34, 26, 0], [PX, 0, AH + 6], [8, 0, AH + 6], [PX, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the hoist post, behind the tank
  const [pr, pi] = rings(PX - 3, -3, PX + 3, 3, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, 0, AH + 4));
  const [tr, ti] = rings(-34, -26, 34, 26, 7, 2.2);
  mk("path", { d: prism(P, front, tr, ti, 0, TZ).sil, class: "sil" }, g);
  const water = mk("path", { d: poly(ringAt(P, ti, TZ)), class: "lo" }, g);
  const bk = mk("g", {}, g);
  const rod = mk("path", { class: "nf lo" }, bk), basket = mk("path", { class: "sil" }, bk);
  const mesh = mk("path", { class: "nf lo" }, bk), rim = mk("path", { class: "nf lo" }, bk), bail = mk("path", { class: "nf" }, bk);
  const fr = run(tr, front);
  mk("path", { d: poly(ringAt(P, fr, TZ).concat(ringAt(P, fr, 0).reverse())), class: "fo" }, g);
  mk("path", { d: prism(P, front, tr, ti, 0, TZ).sil, class: "nf sil" }, g);
  const [ar, ai] = rings(PX, -2.5, 8, 2.5, 2, 0.8);
  put(solid(g), prism(P, front, ar, ai, AH, AH + 4));

  const ring = circ(BR, 40), fb = run(ring, front);
  const f = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const z = Math.round(lerp(UP, DOWN, f.x) * 10) / 10;
    if (z === last) return;
    last = z;
    const top = z + BH, hook = top + 14;
    basket.setAttribute("d", poly(hull(ringAt(P, ring, z).concat(ringAt(P, ring, top)))));
    rim.setAttribute("d", poly(ringAt(P, circ(BR - 1.6, 40), top)));
    let m = "";
    for (const h of [0.33, 0.66]) m += "M" + ringAt(P, fb, z + BH * h).map((p) => p.join(",")).join("L");
    mesh.setAttribute("d", m);
    bail.setAttribute("d", seg(P(-BR, 0, top), P(0, 0, hook)) + seg(P(BR, 0, top), P(0, 0, hook)));
    rod.setAttribute("d", seg(P(0, 0, hook), P(0, 0, AH)));
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, AH - 6)[1], yBot = P(0, 0, 14)[1], cx = P(0, 0, 0)[0];
  function retarget(t) {
    over = t !== null;
    f.t = over ? clamp(t, 0, reach) : REST;
    water.setAttribute("class", over ? "lo" : "hi");
    basket.classList.toggle("hi", over);
    read.textContent = over ? Math.round(64 - 6 * f.t) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => retarget(Math.abs(sx - cx) < 95 && sy > yTop - 30 && sy < yBot + 70 ? (sy - yTop) / (yBot - yTop) : null),
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "poultryscalder",
  means: "A scalding tank with a wire basket on a hoist: the pointer's height dunks the basket into the hot water or lifts it out.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1],
  tour: [[200, 110], [200, 180], [200, 240], null],
  mount,
});
