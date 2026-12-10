/**
 * Modular transporter: a self-propelled flatbed on five lines of hydraulic
 * axles, a power pack standing on its front end. The pointer is where the
 * deck should rise: the axles under it push up most, the far end less, so the
 * deck lifts and leans toward the pointer. At rest it rides low, the power
 * pack bright. The slider is the most the axles can lift.
 *
 * The pattern: a continuous lift (terrain's spring, on two ends of one deck);
 * the hit is on a fixed plane through the deck's resting top.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 100, W = 30, AX = [10, 30, 50, 70, 90], YS = [6, 24], R = 4.2, H0 = 13, LIFT = 12, TH = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-2, -2, 0], [L + 2, W + 2, 0], [L + 2, -2, 0], [-2, W + 2, 0], [L - 14, 4, H0 + LIFT * 1.5 + TH + 13], [0, 0, H0 + LIFT * 1.5 + TH]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the axles: a tyre on each side of each line, and the hydraulic strut over it, far to near
  const struts = [];
  const spots = [];
  for (const x of AX) for (const y of YS) spots.push([x, y]);
  spots.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y] of spots) {
    const grp = mk("g", {}, g), a = [], b = [], hub = [];
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      a.push(P(x + R * c, y - 2.4, R + R * s)); b.push(P(x + R * c, y + 2.4, R + R * s)); hub.push(P(x + 1.8 * c, y + 2.4, R + 1.8 * s));
    }
    mk("path", { class: "sil", d: poly(hull(a.concat(b))) }, grp);
    mk("path", { class: "nf lo", d: poly(hub) }, grp);
    struts.push({ x, y, s: solid(grp), ring: rings(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0.8, 0.4) });
  }

  const deck = mk("g", {}, g);
  const dSil = mk("path", { class: "sil" }, deck), dCr = mk("path", { class: "nf lo" }, deck);
  const pack = solid(g), packR = rings(L - 15, 5, L - 2, W - 5, 2.5, 1);
  const outer = rrect(0, 0, L, W, 3, 4), inner = rrect(1.2, 1.2, L - 1.2, W - 1.2, 2, 4);

  const rear = spring(H0), fore = spring(H0);
  let last = "";
  function draw() {
    const key = rear.x.toFixed(2) + "," + fore.x.toFixed(2);
    if (key === last) return;
    last = key;
    const h = (x) => lerp(rear.x, fore.x, x / L);
    for (const st of struts) put(st.s, prism(P, front, st.ring[0], st.ring[1], 2 * R - 0.5, h(st.x)));
    const lo = outer.map((q) => P(q.u, q.v, h(q.u))), hi = outer.map((q) => P(q.u, q.v, h(q.u) + TH));
    dSil.setAttribute("d", poly(hull(lo.concat(hi))));
    dCr.setAttribute("d", open(run(inner, front).map((q) => P(q.u, q.v, h(q.u) + TH))));
    put(pack, prism(P, front, packR[0], packR[1], h(L - 8) + TH, h(L - 8) + TH + 12));
  }

  const B = register(stage, (dt) => { const a = stepS(rear, dt), b = stepS(fore, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over == null) { rear.t = H0; fore.t = H0; }
    else {
      const f = over / L, top = LIFT * amp;
      fore.t = H0 + top * lerp(0.25, 1, f);
      rear.t = H0 + top * lerp(1, 0.25, f);
    }
    dSil.classList.toggle("hi", over != null);
    pack.sil.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(((fore.t + rear.t) / 2 - H0) * 4.5) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H0 + TH);
      over = x < -8 || x > L + 8 || y < -10 || y > W + 10 ? null : clamp(x, 0, L);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "modulartransporter",
  means: "A modular transporter on hydraulic axles: the deck lifts toward the pointer, highest over the axles under it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[150, 130], [200, 167], [255, 215], null],
  mount,
});
