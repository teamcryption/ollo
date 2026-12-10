/**
 * Quadricycle: a pedal car of the 1890s, a flat frame on four spoked wheels,
 * a seat on a post, a pedal crank axle ahead of it, and a steering tiller
 * standing at the front. The pointer is the road: the tiller swings and the
 * front wheels turn toward it, and the cranks spin as the pointer travels
 * along the frame, each on its own spring. At rest the wheels run straight
 * and the seat is bright. The read-out is the top cadence the cranks reached.
 * The slider is how far the tiller may swing.
 *
 * The pattern: two continuous aims (a spring each); the hit is on the ground
 * plane, which never moves.
 */
const { Cam, fit, facing, hull, poly, prism, proj, rings, seg, unproj, clamp, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const R = 15, WX = 34, WY = 25, TW = 1.3, TX = 30, TZ = 48, CX = 4, CZ = 27, CR = 7;
const ring = (P, c, r, yaw, off, n = 32) => {
  const dx = Math.cos(yaw), dy = Math.sin(yaw), o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI; o.push(P(c[0] + r * Math.cos(t) * dx - off * dy, c[1] + r * Math.cos(t) * dy + off * dx, c[2] + r * Math.sin(t))); }
  return o;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-WX - R, -WY - 3, 0], [WX + R, WY + 3, 0], [-WX - R, -WY, 2 * R], [WX + R, WY, 2 * R], [TX - 16, -16, TZ], [TX, 0, TZ + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const mkW = () => ({ t: mk("path", { class: "sil" }, g), r: mk("path", { class: "nf lo" }, g), s: mk("path", { class: "nf lo" }, g) });
  const wheel = (w, x, y, yaw, a) => {
    const c = [x, y, R], off = y < 0 ? -TW : TW;
    w.t.setAttribute("d", poly(hull(ring(P, c, R, yaw, -TW).concat(ring(P, c, R, yaw, TW)))));
    w.r.setAttribute("d", poly(ring(P, c, R - 2, yaw, off)));
    const hub = P(x - off * Math.sin(yaw), y + off * Math.cos(yaw), R);
    let d = "";
    for (let k = 0; k < 8; k++) { const t = a + (k / 8) * Math.PI * 2; d += seg(hub, P(x + (R - 2) * Math.cos(t) * Math.cos(yaw) - off * Math.sin(yaw), y + (R - 2) * Math.cos(t) * Math.sin(yaw) + off * Math.cos(yaw), R + (R - 2) * Math.sin(t))); }
    w.s.setAttribute("d", d);
  };
  const fr = mkW(), ff = mkW();
  wheel(fr, -WX, -WY, 0, 0.3);
  const [pr, pi] = rings(-WX - 6, -WY + 3, WX + 6, WY - 3, 6, 1.6);
  put(solid(g), prism(P, front, pr, pi, R + 1, R + 3));
  mk("path", { class: "nf sil", d: seg(P(-14, 0, R + 3), P(-14, 0, 32)) + seg(P(CX, -10, R + 3), P(CX, -10, CZ)) + seg(P(CX, 10, R + 3), P(CX, 10, CZ)) + seg(P(CX, -10, CZ), P(CX, 10, CZ)) }, g);
  const [sr, si] = rings(-24, -11, -4, 11, 5, 1.4);
  const seat = solid(g);
  put(seat, prism(P, front, sr, si, 32, 36));
  const farCrank = mk("path", { class: "nf lo" }, g);
  const tiller = mk("path", { class: "nf sil" }, g);
  const crank = mk("path", { class: "nf sil" }, g);
  const nr = mkW(), nf = mkW();
  const steer = spring(0), spin = spring(0.6);
  let drawn = "", over = false, peak = 0;
  const crankD = (a, y) => {
    const p = [CX + CR * Math.cos(a), y, CZ + CR * Math.sin(a)];
    return seg(P(CX, y, CZ), P(...p)) + seg(P(...p), P(p[0], y + Math.sign(y) * 4, p[2]));
  };

  function draw() {
    const s = steer.x, a = spin.x, key = s.toFixed(4) + a.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    const roll = -a * (CR / R) * 1.6;
    wheel(fr, -WX, -WY, 0, roll);
    wheel(ff, WX, -WY, s, roll);
    wheel(nr, -WX, WY, 0, roll);
    wheel(nf, WX, WY, s, roll);
    farCrank.setAttribute("d", crankD(a + Math.PI, -10));
    crank.setAttribute("d", crankD(a, 10));
    const ex = TX - 16 * Math.cos(s), ey = -16 * Math.sin(s), nx = -Math.sin(s) * 5, ny = Math.cos(s) * 5;
    tiller.setAttribute("d", seg(P(TX, 0, R + 3), P(TX, 0, TZ)) + seg(P(TX, 0, TZ), P(ex, ey, TZ)) + seg(P(ex - nx, ey - ny, TZ), P(ex + nx, ey + ny, TZ)));
  }

  const B = register(stage, (dt) => {
    const m = stepS(steer, dt) | stepS(spin, dt);
    draw();
    if (over) {
      const rpm = Math.round((Math.abs(spin.v) * 60) / (2 * Math.PI));
      if (rpm > peak) { peak = rpm; read.textContent = peak + " rpm"; }
    }
    return !!m;
  });
  bag.add(B.unregister);

  function aim(x, y) {
    const t = over ? clamp(Math.atan2(y, Math.max(x - WX, 0) + 40), -0.55 * swing, 0.55 * swing) : 0, c = over ? 0.6 + x / 7 : 0.6;
    if (c !== spin.t) peak = 0;
    steer.t = t; spin.t = c;
    seat.sil.classList.toggle("hi", !over);
    tiller.classList.toggle("hi", over);
    crank.classList.toggle("hi", over);
    if (!over) read.textContent = "rest";
    else if (!peak) read.textContent = "0 rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < 100 && Math.abs(y) < 80;
      aim(clamp(x, -WX - 10, WX + 30), y);
    },
    leave: () => { over = false; aim(0, 0); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim(0, 0);
  return { set: (v) => { swing = v; }, destroy: bag.dispose };
}

hairline({
  name: "quadricycle",
  means: "A pedal quadricycle: its tiller swings and front wheels turn toward the pointer, and the cranks spin as it moves along.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[210, 187], [245, 280], [150, 140], null],
  mount,
});
