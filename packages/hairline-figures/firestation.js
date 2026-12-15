/**
 * Fire station: an engine house with two bays, tall windows over them and a
 * hose tower at its end. The pointer picks a bay by where it is along the
 * front: that bay's door rises and its engine rolls out to the pointer,
 * while the other engine backs in and its door comes down. Only the part of
 * an engine outside the bay is drawn. At rest the near engine stands half
 * out, its door bright. The read-out is how far the picked door is up. The
 * slider is how quickly it all follows.
 *
 * The pattern: a choice of two and a continuous place (a spring per bay); the
 * hit is on the front at rest and on the ground before it.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** Camera and builders: a box, marks on either face or on a top, and a car driving along +y. */
function kit(svg, S, pts) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { C, P, front, g, line, box, fy, fx };
}

const W = 118, D = 108, F = 46, BAYS = [34, 76], BW = 34, BH = 31, LEN = 48, EW = 23, CLEAR = 0.6, REST = [0.42, 0.84];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, fy, fx } = kit(svg, 1.84, [[0, D, -4], [W, 0, -4], [W, D, -4], [4, 12, 94], [28, 12, 94], [4, 40, 94]]);
  box(g, 0, 0, W, D, -4, 0, 3, 1.4);

  // the hose tower: louvred openings under a wide cap
  box(g, 4, 14, 27, 38, 0, 82, 1.2);
  box(g, 2, 12, 29, 40, 82, 86, 1.4, 1.4);
  box(g, 8, 18, 23, 34, 86, 90, 1.2);
  let d = fy(38, 9, 61, 22, 77, 1) + fx(27, 19, 61, 33, 77, 1) + fy(38, 11, 38, 20, 52) + fy(38, 11, 4, 20, 22) + seg(P(4.8, 38, 57), P(26.2, 38, 57)) + seg(P(27, 14.8, 57), P(27, 37.2, 57));
  for (const z of [65, 69, 73]) d += seg(P(9, 38, z), P(22, 38, z)) + seg(P(27, 19, z), P(27, 33, z));
  line(g, d);

  // the engine house, its parapet and the raised panel at the middle of it
  box(g, 27, 8, 115, F, 0, 52, 1.2);
  box(g, 25.6, 6.6, 116.4, F + 1.4, 52, 56, 1.4, 1.6);
  box(g, 86, 16, 104, 30, 56, 62, 1.2);
  d = seg(P(28, F, 35.5), P(114, F, 35.5)) + seg(P(115, 9, 35.5), P(115, F - 1, 35.5));
  for (const x of [34, 48, 62, 76, 90, 102]) d += fy(F, x, 39, x + 8, 49, 1) + seg(P(x + 4, F, 39), P(x + 4, F, 49));
  for (const y of [14, 30]) d += fx(115, y, 39, y + 9, 49, 1) + fx(115, y, 14, y + 9, 28, 1) + seg(P(115, y, 21), P(115, y + 9, 21));
  line(g, d);
  // a lane line on the apron before each bay
  line(g, BAYS.map((x) => seg(P(x, F + 8, 0), P(x, D - 4, 0)) + seg(P(x + BW, F + 8, 0), P(x + BW, D - 4, 0))).join(""));

  // each bay: the doorway, its door, then its engine, cut at the front: no point of it is drawn behind y = F
  const Q = (x, y, z) => P(x, Math.max(F, y), z), r = (a, b, c, e, n = 2) => rrect(a, b, c, e, n, 4);
  const doors = BAYS.map((x) => {
    line(g, fy(F, x, 0, x + BW, BH, 2), "");
    return { x, inside: line(g, ""), leaf: line(g, "", "sil"), slats: line(g, "") };
  });
  const block = (s, a, b, z0, z1, i) => put(s, { sil: poly(hull(ringAt(Q, a, z0).concat(ringAt(Q, b, z1)))), crease: open(ringAt(Q, run(i, front), z1)) });
  const flat = (s, x0, y0, x1, y1, z0, z1, n = 1.6, b = 0.9) => block(s, r(x0, y0, x1, y1, n), r(x0, y0, x1, y1, n), z0, z1, r(x0 + b, y0 + b, x1 - b, y1 - b, n * 0.6));
  const engines = BAYS.map((x) => {
    const e = mk("g", {}, g);
    return { x: x + (BW - EW) / 2, e, body: solid(e), cab: solid(e), marks: line(e, ""), wheels: line(e, "", "sil"), hubs: line(e, ""), bar: solid(e), ladder: line(e, "", "sil"), rungs: line(e, "") };
  });

  function drawEngine(m, y) {
    const n = y + LEN, x = m.x, X = x + EW, on = n > F + 0.5;
    m.e.setAttribute("visibility", on ? "visible" : "hidden");
    if (!on) return;
    const quadX = (a, z0, b, z1) => (y + b > F + 1 ? poly(r(y + a, z0, y + b, z1, 0.7).map((q) => Q(X, q.u, q.v))) : "");
    flat(m.body, x, y, X, n - 15, 3, 20);
    flat(m.cab, x, n - 15, X, n, 3, 22);
    // lockers along the side, the cab's door and its windscreen
    const Y = Math.max(F, n);
    m.marks.setAttribute("d", quadX(2, 9, 11, 18) + quadX(12.5, 9, 21, 18) + quadX(22.5, 9, 31, 18) + quadX(35, 13, 44.5, 20) + (y + 2 < n ? seg(Q(X, y + 1, 7), Q(X, n - 1, 7)) : "")
      + fy(Y, x + 2, 12.5, X - 2, 20) + fy(Y, x + 2, 5, x + 6, 8) + fy(Y, X - 6, 5, X - 2, 8) + fy(Y, x + 8, 5, X - 8, 9));
    let w = "", h = "";
    for (const k of [9, 39]) if (y + k > F + 1) {
      w += poly(circ(4.4, 20).map((q) => Q(X, y + k + q.u, 4.4 + q.v)));
      h += poly(circ(2.1, 14).map((q) => Q(X, y + k + q.u, 4.4 + q.v)));
    }
    m.wheels.setAttribute("d", w); m.hubs.setAttribute("d", h);
    flat(m.bar, x + 3, n - 8, X - 3, n - 4, 22, 24.8, 1, 0.6);
    // the ladder lying along the roof
    const a = x + 6, b = X - 6, y1 = y + 31, z = 23;
    m.ladder.setAttribute("d", y1 > F + 2 ? poly(fillet([Q(a, y + 1, z), Q(b, y + 1, z), Q(b, y1, z), Q(a, y1, z)], [0.5, 0.5, 0.5, 0.5], 2)) : "");
    let s = "";
    for (let k = 4; k < 30; k += 4.5) if (y + k > F + 1) s += seg(P(a, y + k, z), P(b, y + k, z));
    m.rungs.setAttribute("d", s);
  }
  const lift = (t) => clamp(t / CLEAR, 0, 1);
  function draw(i, t) {
    const { x, inside, leaf, slats } = doors[i], zb = 0.8 + lift(t) * (BH - 5);
    let s = "";
    for (let z = BH - 5; z > zb + 1; z -= 5) s += seg(P(x + 0.8, F, z), P(x + BW - 0.8, F, z));
    if (zb < 10) for (const k of [3, 13, 23]) s += fy(F, x + k, 17.2, x + k + 8, 20, 0.5);
    slats.setAttribute("d", s);
    leaf.setAttribute("d", fy(F, x, zb, x + BW, BH, 1.4));
    inside.setAttribute("d", zb > 10 ? open([P(x + 11, F, zb), P(x + 11, F, 9), P(x + BW, F, 9)]) : "");
    drawEngine(engines[i], F - LEN + clamp((t - CLEAR) / (1 - CLEAR), 0, 1) * 58);
  }

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const T = REST.map((t) => spring(t, opt(value))), last = [NaN, NaN];
  const B = register(stage, (dt) => {
    let m = false;
    T.forEach((s, i) => {
      if (stepS(s, dt)) m = true;
      if (s.x !== last[i]) draw(i, last[i] = s.x);
    });
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let a = -1;
    if (p) {
      const [wx, y] = unproj(C, p[0], p[1], 0);
      // over the front, the same screen column on the plane y = F
      a = (y < F ? wx - y + F : wx) < (BAYS[0] + BW + BAYS[1]) / 2 ? 0 : 1;
      T[a].t = y < F ? CLEAR * clamp(0.5 + y / F / 2, 0.5, 1) : CLEAR + clamp((y - F) / 58, 0, 1) * (1 - CLEAR);
      T[1 - a].t = 0;
    } else REST.forEach((t, i) => { T[i].t = t; });
    doors.forEach((m, i) => m.leaf.classList.toggle("hi", i === (a < 0 ? 1 : a)));
    read.textContent = a < 0 ? "rest" : Math.round(lift(T[a].t) * 100) + "%";
    B.wake();
  }
  aim(null);
  REST.forEach((t, i) => draw(i, t));
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => T.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "firestation",
  means: "A fire station with two bays: the door under the pointer rises and its engine rolls out, while the other backs in.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 200], [215, 200], [180, 240], null],
  mount,
});
