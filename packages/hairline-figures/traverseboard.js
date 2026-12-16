/**
 * Traverse board: a navigator's board, a rounded plank with a compass rose of
 * sixteen rays, four peg holes along each, and a speed panel of holes at its
 * foot. The pointer picks a compass point by its bearing from the rose's
 * middle and a hole by its distance: the rose peg moves out along that ray,
 * the speed peg steps along its row to match, and the ray's holes light.
 * At rest the peg stands on NE, bright.
 *
 * The pattern: a pick on a fixed plane (the board's top), by angle and radius.
 */
const {
  Cam, clamp, facing, fit, flatDot, hull, place, poly, prism, proj, rings, rrect, ringAt, seg, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 5, RAYS = 16, RR = [11, 16, 21, 26], GX0 = 40, GX1 = 64, GY = [-12, -4, 4, 12];
const NAMES = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split(" ");
const REST = { k: 2, i: 1 };

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-38, -36, 0], [72, 36, 0], [72, -36, 0], [-38, 36, 0], [0, 0, T + 20]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [ring, inner] = rings(-38, -36, 72, 36, 12, 1.4);
  put(solid(g), prism(P, front, ring, inner, 0, T));
  const B = (k) => (k * Math.PI * 2) / RAYS;
  const at = (k, r) => [-Math.cos(B(k)) * r, -Math.sin(B(k)) * r];
  const gx = (c) => GX0 + (c * (GX1 - GX0)) / 7;

  // the rose's ring and its eight long rays, and the speed panel's frame
  let d = poly(ringAt(P, rrect(-30, -30, 30, 30, 30, 10), T)) + poly(ringAt(P, rrect(-4, -4, 4, 4, 4, 4), T));
  for (let k = 0; k < RAYS; k += 2) d += seg(P(...at(k, 4), T), P(...at(k, k % 4 ? 24 : 30), T));
  d += poly(ringAt(P, rrect(35, -17, 69, 17, 4, 4), T));
  mk("path", { class: "nf lo", d }, g);
  const holes = [];
  for (let k = 0; k < RAYS; k++) holes.push(RR.map((r) => { const el = flatDot(g, C, 1.1, "dot off"); place(el, P(...at(k, r), T)); return el; }));
  GY.forEach((y) => { for (let c = 0; c < 8; c++) place(flatDot(g, C, 1.1, "dot off"), P(gx(c), y, T)); });

  // a peg: a stem widening to a knob, standing on the board's top
  function peg(x, y) {
    const grp = mk("g", {}, g);
    return { sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), x: tween(x), y: tween(y), last: "" };
  }
  function drawPeg(p, now) {
    const x = tval(p.x, now), y = tval(p.y, now), key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === p.last) return;
    p.last = key;
    const stem = rrect(x - 1.7, y - 1.7, x + 1.7, y + 1.7, 1.7, 4), head = rrect(x - 3, y - 3, x + 3, y + 3, 3, 4);
    const top = rrect(x - 2.2, y - 2.2, x + 2.2, y + 2.2, 2.2, 4);
    p.sil.setAttribute("d", poly(hull(ringAt(P, stem, T).concat(ringAt(P, stem, T + 11), ringAt(P, head, T + 13), ringAt(P, head, T + 18)))));
    p.cr.setAttribute("d", poly(ringAt(P, top, T + 18)));
  }
  const rose = peg(...at(REST.k, RR[REST.i])), speed = peg(gx(2 * REST.i + 1), GY[1]);
  rose.sil.classList.add("hi");

  const L = register(stage, (_dt, now) => {
    drawPeg(rose, now); drawPeg(speed, now);
    return ![rose.x, rose.y, speed.x, speed.y].every((t) => tdone(t, now));
  });
  bag.add(L.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, T), r = Math.hypot(x, y);
    if (r < 6 || r > 33) return null;
    const k = ((Math.round(Math.atan2(-y, -x) / B(1)) % RAYS) + RAYS) % RAYS;
    return { k, i: clamp(Math.round((r - RR[0]) / 5), 0, 3) };
  }

  let key = "";
  function setActive(s) {
    const kk = s ? s.k + "," + s.i : "rest";
    if (kk === key) return;
    key = kk;
    const now = performance.now(), q = s ?? REST, [x, y] = at(q.k, RR[q.i]);
    tset(rose.x, x, now, 0); tset(rose.y, y, now, 0);
    tset(speed.x, gx(2 * q.i + 1), now, 60);
    holes.forEach((row, k) => row.forEach((el, i) => el.setAttribute("class", s && k === s.k && i <= s.i ? "dot m" : "dot off")));
    read.textContent = s ? NAMES[s.k] + " " + (2 * s.i + 2) + "kn" : "rest";
    L.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "traverseboard",
  means: "A traverse board: the peg moves out along the compass point under the pointer, and the speed peg steps to match.",
  rules: [1, 4, 5, 8],
  range: [0, 0.5, 1],
  tour: [[207, 126], [102, 145], [190, 175], null],
  mount,
});
