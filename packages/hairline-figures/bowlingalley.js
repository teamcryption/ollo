/**
 * Bowling alley: three lanes with their gutters, ten pins on each deck under
 * the pinsetter's hood, a ball waiting on every lane and a ball return on the
 * approach. The pointer picks a lane: its ball rolls down and the pins tip,
 * the head pin first and the rest by distance from it; on the lanes beside it
 * the ball rolls wide and takes a few. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the lane
 * boards, which never move.
 */
const {
  Cam, clamp, facing, fit, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const L = 150, W = 26, PITCH = 36, Y0 = 5, YN = Y0 * 2 + PITCH * 3 - 10, FOUL = 114, H = 22, FAV = 1;
const REST = [102, 92, 104], R = 6.4, HEAD = 49;
const PROFILE = [[0, 1.7], [3, 2.6], [7, 3.3], [11, 2.5], [14.5, 1.3], [17, 1.5], [19.5, 2], [21.4, 1.4], [22, 0.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[0, 0, 62], [0, YN, 62], [L, 0, 0], [0, YN, -5], [L, YN, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };

  // the floor, the back wall, then each lane: gutters, boards, foul line and aiming dots
  box(0, 0, L, YN, -5, 0, 3, 1.4);
  box(0, 0, 5, YN, 0, 40, 1.4, 0.8);
  const lanes = [];
  for (let k = 0; k < 3; k++) {
    const y = Y0 + k * PITCH;
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(6, y - 4, FOUL, y + W + 4, 3, 4), 0)) }, g);
    const bed = mk("path", { class: "sil", d: poly(ringAt(P, rrect(6, y, FOUL, y + W, 1, 4), 0)) }, g);
    for (let i = -2; i <= 2; i++) place(mk("circle", { class: "dot off", r: 1.5 }, g), P(74 + Math.abs(i) * 5, y + W / 2 + i * 4.4, 0));
    lanes.push({ k, yc: y + W / 2, bed, ball: tween(REST[k]), last: "", pins: [] });
  }
  // the pins, far row first; each falls back and away from the head pin's line
  for (const lane of lanes) {
    const grp = mk("g", {}, g);
    for (let row = 3; row >= 0; row--) for (let i = 0; i <= row; i++) {
      const dy = (i - row / 2) * 6.8, pg = mk("g", {}, grp);
      lane.pins.push({
        x: HEAD - row * 6.6, y: lane.yc + dy, d: row + Math.abs(dy) / 7, turn: dy * 0.085 + (row % 2 ? 0.12 : -0.12), a: tween(0), last: NaN,
        sil: mk("path", { class: "sil" }, pg), cr: mk("path", { class: "nf lo" }, pg),
      });
    }
    lane.bg = mk("g", {}, g);
    lane.orb = mk("ellipse", { class: "sil", rx: R * 1.66, ry: R * 1.66 }, lane.bg);
    lane.holes = [0, 1, 2].map(() => mk("circle", { class: "dot m", r: 1.3 }, lane.bg));
  }
  // the hood over the decks, on a pier at each end
  box(0, YN - 3, 9, YN, 0, 40, 1.2, 0.6);
  box(0, 0, 24, YN, 38, 62, 3, 1.4);
  const panel = [];
  for (let k = 0; k < 3; k++) {
    const y = Y0 + k * PITCH;
    panel.push(poly([[y, 43], [y + W, 43], [y + W, 56], [y, 56]].map(([v, z]) => P(24, v, z))));
  }
  mk("path", { class: "nf lo", d: panel.join("") }, g);

  // the ball return, on the approach between two lanes
  const RY = Y0 + PITCH * 2 - 5;
  box(116, RY - 7, 146, RY + 7, 0, 8, 7, 1.6);
  for (const x of [122, 131, 140]) {
    const [sx, sy] = P(x, RY, 8 + 4);
    mk("ellipse", { rx: 7.6, ry: 7.6, cx: sx, cy: sy }, g);
    for (const [u, v] of [[-1.6, -3], [1.6, -3.4]]) mk("circle", { class: "dot off", r: 1, cx: sx + u, cy: sy + v }, g);
  }

  function drawPin(p, a) {
    if (a === p.last) return;
    p.last = a;
    const out = Math.sin(a), b = P(p.x, p.y, 2.6 * out);
    const e = P(p.x - H * out * Math.cos(p.turn), p.y + H * out * Math.sin(p.turn), 2.6 * out + H * Math.cos(a));
    const dx = e[0] - b[0], dy = e[1] - b[1], n = Math.hypot(dx, dy) || 1, nx = (-dy / n) * 1.66, ny = (dx / n) * 1.66;
    const at = (t, w) => [lerp(b[0], e[0], t / H) + nx * w, lerp(b[1], e[1], t / H) + ny * w];
    p.sil.setAttribute("d", poly(PROFILE.map(([t, w]) => at(t, w)).concat(PROFILE.slice().reverse().map(([t, w]) => at(t, -w)))));
    p.cr.setAttribute("d", seg(at(14.5, 1.3), at(14.5, -1.3)));
  }
  function drawBall(lane, x) {
    if (x === lane.last) return;
    lane.last = x;
    const c = P(x, lane.yc, R), roll = (x - REST[lane.k]) / R;
    place(lane.orb, c);
    lane.holes.forEach((h, i) => {
      const a = roll + 0.9 + (i === 2 ? 0.42 : 0), s = (i === 2 ? 0 : i ? 1 : -1) * 2.2, rr = Math.sqrt(R * R - s * s) * 0.92;
      place(h, P(x + rr * Math.cos(a), lane.yc + s, R + rr * Math.sin(a)));
      h.setAttribute("visibility", Math.cos(a) * 0.61 + Math.sin(a) * 0.5 + s * 0.1 > 0.12 ? "visible" : "hidden");
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of lanes) {
      drawBall(l, tval(l.ball, now));
      if (!tdone(l.ball, now)) moving = true;
      for (const p of l.pins) { drawPin(p, tval(p.a, now)); if (!tdone(p.a, now)) moving = true; }
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -30 || x > L || y < -6 || y > YN + 6) return -1;
    return clamp(Math.round((y - Y0 - W / 2) / PITCH), 0, 2);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    for (const l of lanes) {
      const d = a < 0 ? 9 : Math.abs(l.k - a), wait = d === 9 ? 0 : d * stag;
      tset(l.ball, d === 0 ? HEAD - 3 : d < 3 ? HEAD - 3 + d * 2 : REST[l.k], now, wait);
      for (const p of l.pins) tset(p.a, d === 0 || (d < 3 && (p.y - l.yc) * (a - l.k) >= 0) ? 1.42 - p.d * 0.03 : 0, now, a < 0 ? 0 : 160 + (p.d + d * 2) * stag);
      const on = l.k === (a < 0 ? FAV : a);
      l.orb.classList.toggle("hi", on);
      for (const p of l.pins) p.sil.classList.toggle("hi", on && a >= 0);
    }
    read.textContent = a < 0 ? "rest" : "10 pins";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bowlingalley",
  means: "Three bowling lanes: the ball on the lane under the pointer rolls down and its ten pins tip, the head pin first.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[248, 189], [194, 204], [158, 234], null],
  mount,
});
