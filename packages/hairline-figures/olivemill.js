/**
 * Olive oil mill: two upright millstones on one axle in a round stone
 * trough, a screw press with its stack of mats, oil jars in front and olive
 * trees behind. The stones roll round the post after the pointer, turning on
 * their own axle as they go, and the press screws down with them. At rest
 * one stone stands toward the viewer, bright. The slider is the mats' squeeze.
 *
 * The pattern: one angle on a spring, followed round the centre.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the ground: a soft, uneven outline
const land = (cx, cy, rx, ry, b) => Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 1 + 0.018 * Math.sin(3 * a + 1) + 0.014 * Math.sin(5 * a);
  return { u: cx + Math.sign(c) * Math.abs(c) ** 0.5 * (rx * w - b), v: cy + Math.sign(s) * Math.abs(s) ** 0.5 * (ry * w - b), nu: c, nv: s };
});
const MX = 64, MY = 70, R = 35, BED = 13, SR = 16, SH = 9, ORB = 20, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let squeeze = value;
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[6, 6, 0], [150, 124, -7], [152, 10, -7], [4, 122, -7], [24, 20, 60], [72, 10, 58]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W3 = (a) => a.map((q) => P(...q));
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const face = (a, cls = "", p = g) => path(poly(W3(a)), cls, p);
  const lines = (ls, cls = "nf lo", p = g) => path(ls.map((l) => open(W3(l))).join(""), cls, p);
  const form = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  const box = (x0, y0, x1, y1, z0, z1, r, b, p = g) => { const e = solid(p); put(e, form(x0, y0, x1, y1, z0, z1, r, b)); return e; };
  const cyl = (x, y, r, z0, z1, p = g, b = 1) => { const e = solid(p); put(e, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return e; };
  // a round, lobed crown on a short trunk
  const tree = (x, y, h, r, n = 9, fruit = 0) => {
    const [cx, cy] = P(x, y, h), [bx, by] = P(x, y, 0), k = C.S || 1.5, R = r * k;
    path(`M${bx - 3} ${by}Q${bx - 1.5} ${by - 8} ${cx - 2} ${cy}L${cx + 2} ${cy}Q${bx + 1.5} ${by - 8} ${bx + 3} ${by}Z`, "");
    let d = "";
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 + 0.3, q = [cx + R * Math.cos(a), cy + R * 0.82 * Math.sin(a)], s = R * 0.42; d += i ? `A${s} ${s} 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}` : `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }
    path(d + "Z", "sil");
    path(`M${cx - R * 0.5} ${cy - R * 0.1}q${R * 0.2} ${-R * 0.35} ${R * 0.5} ${-R * 0.2}M${cx + R * 0.05} ${cy + R * 0.35}q${R * 0.3} ${R * 0.1} ${R * 0.45} ${-R * 0.2}`, "nf lo");
    for (let i = 0; i < fruit; i++) mk("circle", { cx: cx + R * 0.72 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / fruit), cy: cy + R * 0.6 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / fruit), r: 1.5, class: "dot m" }, g);
  };
  put(solid(g), prism(P, front, land(77, 65, 76, 63, 0), land(77, 65, 76, 63, 2), -6, 0));
  tree(20, 26, 36, 17, 9, 9); tree(66, 12, 34, 16, 10, 8); tree(116, 14, 28, 13, 8, 6);

  // the press: two posts, a beam, the screw and the mats
  const px = 124, py = 54;
  box(px - 14, py - 14, px + 14, py + 14, 0, 6, 2, 1.4);
  box(px - 2.5, py - 14, px + 2.5, py - 9, 6, 46, 1);
  cyl(px, py, 10.5, 6, 8.5, g, 1.2);
  const mats = Array.from({ length: 5 }, () => solid(g)), plate = solid(g), screw = path("", ""), thread = path("", "nf lo");
  box(px - 2.5, py + 9, px + 2.5, py + 14, 6, 46, 1);
  box(px - 4, py - 17, px + 4, py + 17, 46, 52, 1.4, 1.2);
  const shaft = path("", ""), bar = path("", "nf sil");

  // the trough: a drum with a raised rim, its bed inside
  const ringOf = (r) => circ(r, 64).map((q) => ({ ...q, u: q.u + MX, v: q.v + MY }));
  put(solid(g), prism(P, front, ringOf(R + 3), ringOf(R + 3), 0, 4));
  put(solid(g), prism(P, front, ringOf(R), ringOf(R - 3.5), 4, BED + 3));
  path(poly(ringAt(P, ringOf(R - 3.5), BED + 3)), "");
  const bed = path(poly(ringAt(P, ringOf(R - 5.5), BED)), "nf lo");
  bed.classList.add("nf");
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 8 + 20 * Math.sqrt(((i * 7) % 26) / 26), q = P(MX + r * Math.cos(a), MY + r * Math.sin(a), BED); mk("circle", { cx: q[0], cy: q[1], r: 1.3, class: "dot off" }, g); }
  const turn = mk("g", {}, g);
  const stones = [0, 1].map(() => { const e = mk("g", {}, turn); return { e, sil: path("", "sil", e), cr: path("", "nf lo", e), hub: path("", "", e), pin: path("", "nf", e) }; });
  const post = mk("g", {}, turn);
  cyl(MX, MY, 5, BED, 40, post, 1); cyl(MX, MY, 6.5, 40, 43, post, 1.2); cyl(MX, MY, 2.5, 43, 48, post, 0.8);

  // the jars: a foot, a belly, a neck and two ears
  const jar = (x, y, h, w) => {
    const [a, b] = P(x, y, 0), f = (s, t) => `${(a + s * w).toFixed(1)} ${(b - t * h).toFixed(1)}`;
    path(`M${f(-0.42, 0.8)}C${f(-0.95, 0.84)} ${f(-0.95, 0.62)} ${f(-0.8, 0.56)}M${f(0.42, 0.8)}C${f(0.95, 0.84)} ${f(0.95, 0.62)} ${f(0.8, 0.56)}`, "nf");
    path(`M${f(-0.42, 0.02)}Q${f(0, -0.07)} ${f(0.42, 0.02)}C${f(0.75, 0.2)} ${f(1.2, 0.5)} ${f(0.7, 0.66)}Q${f(0.4, 0.74)} ${f(0.42, 0.9)}L${f(-0.42, 0.9)}Q${f(-0.4, 0.74)} ${f(-0.7, 0.66)}C${f(-1.2, 0.5)} ${f(-0.75, 0.2)} ${f(-0.42, 0.02)}Z`, "sil");
    mk("ellipse", { cx: a, cy: b - h * 0.92, rx: w * 0.56, ry: w * 0.24 }, g);
    mk("ellipse", { cx: a, cy: b - h * 0.92, rx: w * 0.34, ry: w * 0.12, class: "nf lo" }, g);
    path(`M${f(-0.9, 0.48)}Q${f(0, 0.36)} ${f(0.9, 0.48)}`, "nf lo");
  };
  jar(108, 96, 34, 12); jar(126, 98, 27, 10); jar(106, 113, 29, 11);
  // a shallow basket of olives
  cyl(137, 82, 8.5, 0, 6, g, 1.2);
  for (const [dx, dy] of [[-4, -2], [0, -4], [4, -1], [-2, 2], [2, 3], [0, 0]]) { const q = P(137 + dx, 82 + dy, 6.6); mk("ellipse", { cx: q[0], cy: q[1], rx: 2.6, ry: 2.1 }, g); }

  const th = spring(REST, { eps: 0.002 });
  let last = NaN, lastQ = NaN;
  const circleAt = (a, off, r, n, spin = 0) => { const c = Math.cos(a), s = Math.sin(a); return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + spin; return P(MX + c * off - s * r * Math.cos(t), MY + s * off + c * r * Math.cos(t), BED + SR + r * Math.sin(t)); }); };
  function draw() {
    const v = th.x;
    if (v === last && squeeze === lastQ) return;
    last = v; lastQ = squeeze;
    stones.forEach((st, k) => {
      const a = v + k * Math.PI, out = Math.cos(a) + Math.sin(a) >= 0, i0 = ORB - SH / 2, i1 = ORB + SH / 2, f = out ? i1 : i0, spin = (v * ORB) / SR;
      st.sil.setAttribute("d", poly(hull(circleAt(a, i0, SR, 48).concat(circleAt(a, i1, SR, 48)))));
      const rim = circleAt(a, f, SR - 1.6, 48), p = circleAt(a, f, SR - 3.5, 6, spin), q = circleAt(a, f, 6, 6, spin);
      st.cr.setAttribute("d", poly(rim) + p.map((z, i) => open([z, q[i]])).join(""));
      st.hub.setAttribute("d", poly(hull(circleAt(a, f, 3, 20).concat(circleAt(a, out ? f + 6 : f, 3, 20)))));
      st.pin.setAttribute("d", out ? poly(circleAt(a, f + 6, 3, 20)) : open([circleAt(a, f, 0, 1)[0], P(MX, MY, BED + SR)]));
      st.back = !out;
    });
    const [near, far] = stones[0].back ? [stones[1], stones[0]] : [stones[0], stones[1]];
    if (turn.lastChild !== near.e) { far.e.after(post); post.after(near.e); }
    // the press goes down as the stones go round
    const t = (1 - Math.cos(v - REST)) / 2, top = 36 - squeeze * t, step = (top - 8.5) / 5;
    mats.forEach((m, i) => put(m, prism(P, front, disc(px, py, 9.5), disc(px, py, 8.3), 8.5 + i * step, 8.5 + (i + 1) * step)));
    put(plate, prism(P, front, disc(px, py, 8), disc(px, py, 7), top, top + 3));
    const rod = (z0, z1, w) => { const a = P(px, py, z0), b = P(px, py, z1); return poly([[a[0] - w, a[1]], [b[0] - w, b[1]], [b[0] + w, b[1]], [a[0] + w, a[1]]]); };
    const lines2 = (z0, z1) => { let d = ""; for (let z = z0; z < z1; z += 2.4) { const a = P(px, py, z); d += open([[a[0] - 3, a[1]], [a[0] + 3, a[1] - 1.8]]); } return d; };
    screw.setAttribute("d", top < 43 ? rod(top + 3, 46, 3) : "");
    const head = top + 26;
    thread.setAttribute("d", lines2(top + 4, 44));
    shaft.setAttribute("d", rod(52, Math.max(54, head), 3));
    const ba = v * 1.5, h = (s) => P(px + s * 13 * Math.cos(ba), py + s * 13 * Math.sin(ba), Math.max(54, head) - 1);
    bar.setAttribute("d", open([h(-1), h(1)]));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  const near = (to) => to + Math.round((th.t - to) / (Math.PI * 2)) * Math.PI * 2;
  function aim(p) {
    if (p) { const [x, y] = unproj(C, p[0], p[1], BED); if (Math.hypot(x - MX, y - MY) > 5) th.t = near(Math.atan2(y - MY, x - MX)); } else th.t = near(REST);
    stones[0].sil.classList.add("hi");
    read.textContent = p ? ((Math.round((th.t * 180) / Math.PI) % 360) + 360) % 360 + "°" : "rest";
    B.wake();
  }
  aim(null); draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { squeeze = v; B.wake(); draw(); }, destroy: bag.dispose };
}

hairline({
  name: "olivemill",
  means: "An olive oil mill: the two millstones roll round their trough after the pointer, and the screw press squeezes its mats as they go.",
  rules: [3, 5, 6, 8],
  range: [6, 17, 20],
  tour: [[116, 172], [234, 175], [180, 215], null],
  mount,
});
