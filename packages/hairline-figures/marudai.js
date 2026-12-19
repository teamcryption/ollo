/**
 * Marudai: a kumihimo braiding stand, a round mirror with its centre hole on
 * four stout legs over a round foot, threads running from the hole over the
 * rim to eight bobbins hanging round it, and the braid hanging down through
 * the hole with its counterweight. The pointer's place across the stand
 * turns the bobbins round and lets the braid grow down; the bobbins nearest
 * the pointer lift on their threads. At rest one bobbin is lifted, bright.
 * The slider is the reach.
 *
 * The pattern: one continuous value (a spring) from the pointer's screen x,
 * with a falloff by angle from the pointer on a fixed plane at the mirror.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, seg, spring, stepS, unproj, ringAt,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, ZM = 62, N = 8, RB = 31, FAV = 1, REST = 0.2;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [0, 0, ZM + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 24), disc(0, 0, 22), 0, 4));
  const backB = mk("g", {}, g);
  const legs = [[-16, 0], [0, -16], [16, 0], [0, 16]];
  const legAt = (l) => put(solid(g), prism(P, front, disc(l[0], l[1], 3.6, 20), disc(l[0], l[1], 2.6, 20), 4, ZM));
  legs.slice(0, 2).forEach(legAt);
  const braid = mk("path", { class: "nf" }, g), weight = mk("path", { class: "sil" }, g);
  legs.slice(2).forEach(legAt);
  const mirror = solid(g);
  put(mirror, prism(P, front, disc(0, 0, R, 48), disc(0, 0, R - 2, 48), ZM - 3, ZM));
  const threads = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(0, 0, 3, 20), ZM)) }, g);
  const frontB = mk("g", {}, g);
  const bobs = [];
  for (let i = 0; i < N; i++) { const s = solid(g); bobs.push({ s, lift: 0 }); }

  const sp = spring(REST);
  let phi = null, last = NaN;
  const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  function draw(v) {
    if (v === last) return;
    last = v;
    const th = 0.2 + v * Math.PI * 0.75 * amt, Lb = lerp(18, 48, v * amt + (1 - amt) * REST);
    let th2 = "", pick = -1, pd = Infinity;
    bobs.forEach((b, i) => {
      const a = th + (i / N) * Math.PI * 2, x = RB * Math.cos(a), y = RB * Math.sin(a);
      const lift = phi === null ? (i === FAV ? 6 : 0) : 9 * Math.max(0, 1 - angDist(a, phi) / 1.3);
      const ztop = ZM - 12 + lift;
      put(b.s, prism(P, front, disc(x, y, 3.2, 16), disc(x, y, 2.2, 16), ztop - 8, ztop));
      const rim = [R * Math.cos(a), R * Math.sin(a)];
      th2 += seg(P(0, 0, ZM), P(rim[0], rim[1], ZM)) + seg(P(rim[0], rim[1], ZM), P(x, y, ztop));
      (x + y < 0 ? backB : frontB).appendChild(b.s.g);
      const d = phi === null ? (i === FAV ? 0 : 9) : angDist(a, phi);
      if (d < pd) { pd = d; pick = i; }
    });
    bobs.forEach((b, i) => b.s.sil.classList.toggle("hi", i === pick));
    threads.setAttribute("d", th2);
    const pts = [];
    for (let z = ZM - 3, j = 0; z > ZM - Lb; z -= 2.5, j++) pts.push(P(j % 2 ? 1.4 : -1.4, j % 2 ? -1.4 : 1.4, z));
    braid.setAttribute("d", pts.length > 1 ? "M" + pts.map((p) => p.join(" ")).join("L") : "M0 0");
    const zw = ZM - Lb;
    weight.setAttribute("d", poly(hull(ringAt(P, disc(0, 0, 4.5, 20), zw - 7).concat(ringAt(P, disc(0, 0, 3, 20), zw)))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], W = RB * 2.5 + 12, top = P(0, 0, ZM)[1] - 60, bot = P(0, 0, 0)[1] + 50;
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > W || sy < top || sy > bot) return null;
    const [x, y] = unproj(C, sx, sy, ZM);
    return [clamp((sx - (cx - W)) / (2 * W), 0, 1), Math.atan2(y, x)];
  }
  let key = "";
  function setActive(h) {
    const k = h ? Math.round(h[0] * 60) + ":" + Math.round(h[1] * 20) : "rest";
    if (k === key) return;
    key = k;
    phi = h ? h[1] : null;
    sp.t = h ? h[0] : REST;
    last = NaN;
    read.textContent = h ? Math.round(lerp(18, 48, h[0] * amt + (1 - amt) * REST) / 2) + " cm" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "marudai",
  means: "A marudai braiding stand: the bobbins circle toward the pointer, the nearest lift, and the braid grows down.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1],
  tour: [[160, 110], [253, 80], [220, 150], null],
  mount,
});
