/**
 * Bottle drying tree: a post on a round weighted foot carries five hoops that
 * narrow toward the top, each hoop ringed with upturned spikes for bottles to
 * hang on, with a ball finial on the post. The pointer turns the tree: across
 * it from left to right the hoops spin on the foot, and one marked spike
 * shows how far. At rest the tree stands a little turned, the marked spike
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous angle on a spring; the hit is the pointer's
 * screen x over the tree's rest box, which never moves. Spikes behind the
 * post are painted before it, the rest after.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HOOPS = [[14, 26, 11], [30, 23, 10], [46, 20, 9], [62, 16, 8], [78, 12, 6]], TOPZ = 96, REST = 20, SPAN = 300;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-31, -31, 0], [31, 31, 0], [31, -31, 0], [-31, 31, 0], [0, 0, TOPZ + 4], [-30, 0, 28], [30, 0, 28]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const foot = solid(g);
  put(foot, prism(P, front, circ(18, 64), circ(16.6, 64), 0, 4));
  put(solid(g), prism(P, front, circ(5, 32), circ(4, 32), 4, 8));
  const isFront = (a) => Math.cos(a) + Math.sin(a) > 0;
  const arc = (r, z, want) => {
    const pts = [];
    for (let i = 0; i <= 48; i++) { const t = rad((want ? -45 : 135) + (i / 48) * 180); pts.push(P(r * Math.cos(t), r * Math.sin(t), z)); }
    return open(pts);
  };
  mk("path", { class: "nf sil", d: HOOPS.map(([z, r]) => arc(r, z, false)).join("") }, g);
  const back = mk("path", { class: "nf sil" }, g);
  put(solid(g), prism(P, front, circ(1.8, 16), null, 8, TOPZ));
  const ball = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; ball.push(P(3.4 * Math.cos(t), 0, TOPZ + 3.4 + 3.4 * Math.sin(t)), P(0, 3.4 * Math.cos(t), TOPZ + 3.4 + 3.4 * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(ball)) }, g);
  mk("path", { class: "nf sil", d: HOOPS.map(([z, r]) => arc(r, z, true)).join("") }, g);
  const fore = mk("path", { class: "nf sil" }, g);
  const mark = mk("path", { class: "nf sil hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false, markFront = null;
  function draw() {
    const phi = sp.x;
    if (Math.abs(phi - last) < 1e-3) return;
    last = phi;
    let b = "", f = "", m = "", mf = true;
    HOOPS.forEach(([z, r, n], h) => {
      for (let i = 0; i < n; i++) {
        const a = rad(phi + (i / n) * 360 + h * 17), c = Math.cos(a), s = Math.sin(a);
        const d = seg(P(r * c, r * s, z), P((r + 2.5) * c, (r + 2.5) * s, z + 6)) + seg(P((r + 2.5) * c, (r + 2.5) * s, z + 6), P((r + 4) * c, (r + 4) * s, z + 15));
        if (h === 1 && i === 0) { m = d; mf = isFront(a); continue; }
        if (isFront(a)) f += d; else b += d;
      }
      for (let i = 0; i < 3; i++) {
        const a = rad(phi + 30 + i * 120), d = seg(P(1.8 * Math.cos(a), 1.8 * Math.sin(a), z), P(r * Math.cos(a), r * Math.sin(a), z));
        if (isFront(a)) f += d; else b += d;
      }
    });
    back.setAttribute("d", b); fore.setAttribute("d", f); mark.setAttribute("d", m);
    if (mf !== markFront) { markFront = mf; (mf ? fore : back).after(mark); }
    const deg = ((Math.round(sp.t) % 360) + 360) % 360;
    read.textContent = over ? deg + "°" : "rest";
  }

  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(); return mv; });
  bag.add(B.unregister);
  const x0 = P(-31, 31, 0)[0], x1 = P(31, -31, 0)[0];
  function retarget(p) {
    over = !!p && p[0] > x0 - 15 && p[0] < x1 + 15 && p[1] > 15 && p[1] < 305;
    sp.t = over ? REST + clamp((p[0] - x0) / (x1 - x0), 0, 1) * SPAN - SPAN / 2 : REST;
    last = NaN; draw();
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bottletree",
  means: "A bottle drying tree: hoops of upturned spikes on a post that spins on its foot as the pointer moves across it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[235, 165], [150, 200], [280, 150], null],
  mount,
});
