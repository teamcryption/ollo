/**
 * Lawn aerator: a spiked drum on an axle, a yoke and a long handle with a
 * cross grip, rolled over the lawn. The pointer is where it is pushed: the
 * drum rolls toward it, turning as it goes, and every row it passes is left
 * punched with holes. At rest it stands part way along a punched strip, its
 * grip bright. The slider is how heavy the drum is (a softer spring).
 *
 * The pattern: a continuous aim (one spring on the drum's x); the hit is the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, register,
} = HL;

const R = 11, SPK = 4, ZC = R + SPK, HY = 18, X0 = -46, X1 = 46, ROWS = [-12, 0, 12], REST = -6;
const ring = (cx, y, r, th, n = 32) => Array.from({ length: n + 1 }, (_, k) => { const t = th + (k / n) * Math.PI * 2; return [cx + r * Math.cos(t), y, ZC + r * Math.sin(t)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[X0 - 44, 0, ZC + 46], [X0 - 4, -HY - 4, 0], [X1 + 16, HY + 4, 0], [X1 + 16, -HY, ZC + R], [X0 - 4, HY + 4, 0]], 200, 166);
  const P = proj(C), Q = (p) => P(p[0], p[1], p[2]);
  const g = mk("g", {}, svg);
  const holes = [];
  for (let x = X0; x <= X1; x += 7) for (const y of ROWS) holes.push({ x, y, el: flatDot(g, C, 1.3, "dot off"), on: null });
  const back = mk("path", { class: "nf lo" }, g), farArm = mk("path", { class: "nf sil" }, g);
  const drum = mk("path", { class: "sil" }, g), end = mk("path", { class: "nf lo" }, g), spikes = mk("path", { class: "nf lo" }, g);
  const arms = mk("path", { class: "nf sil" }, g), grip = mk("path", { class: "nf sil" }, g);

  const sp = spring(REST, { k: 100 / value, c: 18 / Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const cx = sp.x;
    if (Math.abs(cx - drawn) < 1e-3) return;
    drawn = cx;
    const th = -cx / R;
    drum.setAttribute("d", poly(hull(ring(cx, -HY, R, 0).concat(ring(cx, HY, R, 0)).map(Q))));
    end.setAttribute("d", open(ring(cx, HY, R - 1.6, 0).map(Q)) + open(ring(cx, HY, 1.6, 0, 12).map(Q)));
    let f = "", b = "";
    for (let k = 0; k < 10; k++) {
      const t = th + (k / 10) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), vis = c * 0.61 + s * 0.5 > 0;
      for (const y of ROWS) {
        const d = seg(P(cx + R * c, y, ZC + R * s), P(cx + (R + SPK) * c, y, ZC + (R + SPK) * s));
        if (vis) f += d; else b += d;
      }
    }
    spikes.setAttribute("d", f); back.setAttribute("d", b);
    const apex = [cx - 16, 0, ZC + 15], top = [cx - 42, 0, ZC + 44];
    farArm.setAttribute("d", seg(P(cx, -HY - 2, ZC), Q(apex)));
    arms.setAttribute("d", seg(P(cx, HY + 2, ZC), Q(apex)) + seg(Q(apex), Q(top)));
    grip.setAttribute("d", seg(P(top[0], -11, top[2]), P(top[0], 11, top[2])));
    let n = 0;
    for (const h of holes) {
      const on = h.x < cx - R * 0.6;
      if (on) n++;
      if (!on) place(h.el, P(cx, 0, ZC)); else if (on !== h.on) place(h.el, P(h.x, h.y, 0));
      h.on = on;
    }
    return n;
  }
  let active = false;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); const n = draw(); if (active && n !== undefined) read.textContent = n + " holes"; return m; });
  bag.add(B.unregister);

  function aim(p) {
    active = !!p;
    sp.t = p ? clamp(p[0], X0 + 4, X1) : REST;
    drum.classList.toggle("hi", active);
    grip.classList.toggle("hi", !active);
    if (active) read.textContent = holes.filter((h) => h.x < sp.t - R * 0.6).length + " holes";
    else read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 0); aim(Math.abs(y) < 50 && x > X0 - 50 && x < X1 + 30 ? [x, y] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 / v; sp.c = 18 / Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "lawnaerator",
  means: "A lawn aerator: the spiked drum rolls toward the pointer, turning, and leaves the lawn punched with holes.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.6],
  tour: [[269, 273], [150, 215], [310, 290], null],
  mount,
});
