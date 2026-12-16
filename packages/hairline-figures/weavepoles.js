/**
 * Weave poles: a straight base rail with nine slender poles standing up from
 * it, each in a collar. The pointer picks a pole by its screen x: that pole
 * flexes toward the reader, and the poles on either side lean in toward it,
 * the nearest first, the lean fading along the line. At rest the line waves a
 * little and the sixth pole is bowed, bright. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, circ, rad, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, SP = 17, H = 60, RW = 1.7, BZ = 5, FAV = 5;
const X1 = (N - 1) * SP + 16;
const REST_X = [3, -2, 4, 0, -3, 0, 2, -4, 1], LEAN = [0, 10, 8, 6, 4, 2, 1, 0, 0];
const disc = (x, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-6, -8, 0], [X1 + 6, 8, 0], [X1 + 6, -8, 0], [-6, 8, 0], [0, 0, BZ + H + 2], [X1, 0, BZ + H + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-6, -8, X1 + 6, 8, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const poles = Array.from({ length: N }, (_, k) => {
    const x = 8 + k * SP, grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, 3.6), disc(x, 2.6), BZ, BZ + 3));
    const el = mk("path", { class: "sil" }, grp);
    return { k, x, grp, el, ax: tween(REST_X[k]), ay: tween(k === FAV ? 14 : 0), last: "" };
  });

  function draw(p, ax, ay) {
    const key = ax.toFixed(2) + "," + ay.toFixed(2);
    if (key === p.last) return;
    p.last = key;
    const c = [];
    for (let j = 0; j <= 10; j++) {
      const s = j / 10, b = s * s * H;
      c.push(P(p.x + Math.sin(rad(ax)) * b, Math.sin(rad(ay)) * b, BZ + 2 + H * s * (1 - 0.12 * s * (Math.abs(Math.sin(rad(ax))) + Math.abs(Math.sin(rad(ay)))))));
    }
    const w = RW * C.S, L = [], R = [];
    c.forEach((q, j) => {
      const a = c[Math.max(0, j - 1)], b = c[Math.min(10, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
      L.push([q[0] - (dy / n) * w, q[1] + (dx / n) * w]); R.push([q[0] + (dy / n) * w, q[1] - (dx / n) * w]);
    });
    const t = c[10], a = c[9], n = Math.hypot(t[0] - a[0], t[1] - a[1]), ux = (t[0] - a[0]) / n, uy = (t[1] - a[1]) / n;
    const cap = [0.5, 1, 0.5].map((f, i) => [t[0] + ux * w * f + (-uy * w) * (1 - i) * 0.8, t[1] + uy * w * f + (ux * w) * (1 - i) * 0.8]);
    p.el.setAttribute("d", poly(L.concat(cap.reverse(), R.reverse())));
  }

  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of poles) { draw(p, tval(p.ax, now), tval(p.ay, now)); if (!tdone(p.ax, now) || !tdone(p.ay, now)) moving = true; }
    const o = poles.slice().sort((a, b) => a.ay.t - b.ay.t || a.k - b.k), key = o.map((p) => p.k).join();
    if (key !== order) { order = key; for (const p of o) g.appendChild(p.grp); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = poles.map((p) => P(p.x, 0, BZ + H / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    poles.forEach((p, k) => {
      const d = k - a, ax = a < 0 ? REST_X[k] : -Math.sign(d) * LEAN[Math.min(8, Math.abs(d))];
      const delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(p.ax, clamp(ax, -22, 22), now, delay); tset(p.ay, a < 0 ? (k === FAV ? 14 : 0) : d === 0 ? 22 : 0, now, delay);
      p.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "pole " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "weavepoles",
  means: "Agility weave poles on a rail: the pole under the pointer flexes out and its neighbours lean in toward it in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[136, 122], [200, 154], [262, 185], null],
  mount,
});
