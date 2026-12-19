/**
 * Release hook: a quayside quick-release mooring hook, a bolted base plate
 * with a turntable, a latch housing and a thick curved hook on its pivot.
 * The pointer is where the line pulls: the hook swivels on its turntable to
 * face it, and tips open further the nearer it comes. At rest the hook is
 * closed and the latch is bright.
 * The slider is how quickly the hook follows.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PU = 7, PW = 18, YAW0 = 2.25, Y0 = 1.75, Y1 = 2.9, A0 = 4, A1 = 40;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
// the hook's profile in its own plane (u forward, w up): a thick arc tapering to the tip
const PROFILE = (() => {
  const out = [], inn = [], cu = PU + 10.7, cw = PW + 9, R = 14;
  for (let k = 0; k <= 18; k++) {
    const t = k / 18, a = (220 + 180 * t) * Math.PI / 180, h = 3.4 - 1.8 * t;
    out.push([cu + (R + h) * Math.cos(a), cw + (R + h) * Math.sin(a)]);
    inn.push([cu + (R - h) * Math.cos(a), cw + (R - h) * Math.sin(a)]);
  }
  const pts = [...out, ...inn.reverse()];
  return fillet(pts, pts.map(() => 1.2));
})();

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([36 * Math.cos(a), 36 * Math.sin(a), 6], [22 * Math.cos(a), 22 * Math.sin(a), 0]); }
  for (let y = Y0; y <= Y1; y += 0.25) ext.push([30 * Math.cos(y), 30 * Math.sin(y), 34]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-24, -24, 24, 24, 6, 1.2), 0, 3));
  for (const [x, y] of [[-19, -19], [19, -19], [-19, 19], [19, 19]]) place(flatDot(g, C, 1.3, "dot off"), P(x, y, 3));
  put(solid(g), prism(P, front, circ(15, 48), circ(13.8, 48), 3, 6));
  const parts = mk("g", {}, g);
  const housing = solid(parts), latch = flatDot(parts, C, 1.4, "dot");
  const hook = mk("g", {}, parts), back = mk("path", { class: "sil" }, hook), face = mk("path", { class: "sil" }, hook);
  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const yaw = spring(YAW0, opt), ang = spring(A0, opt);
  let last = "", over = null;

  function draw() {
    const key = yaw.x.toFixed(3) + ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const c = Math.cos(yaw.x), s = Math.sin(yaw.x), oa = (ang.x * Math.PI) / 180, ca = Math.cos(oa), sa = Math.sin(oa);
    put(housing, prism(P, front, turn(rrect(-13, -7, PU + 1, 7, 3), yaw.x), turn(rrect(-12, -6, PU, 6, 2), yaw.x), 6, PW + 12));
    place(latch, P(-6 * c, -6 * s, PW + 12));
    const flat = PROFILE.map(([u, w]) => { const du = u - PU, dw = w - PW; return [PU + du * ca + dw * sa, PW - du * sa + dw * ca]; });
    const side = (o) => poly(flat.map(([u, w]) => P(u * c - o * s, u * s + o * c, w)));
    const near = -s + c > 0 ? 2.2 : -2.2;
    back.setAttribute("d", side(-near));
    face.setAttribute("d", side(near));
    if (Math.cos(yaw.x - Math.PI / 4) > 0) parts.appendChild(hook); else parts.insertBefore(hook, housing.g);
  }
  const B = register(stage, (dt) => { const a = stepS(yaw, dt), b = stepS(ang, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [y, a] = over ?? [YAW0, A0];
    yaw.t = y;
    ang.t = a;
    back.classList.toggle("hi", over != null); face.classList.toggle("hi", over != null);
    latch.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? `${Math.round(a)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 16), d = Math.hypot(x, y);
      over = d > 80 || d < 3 ? null : [clamp(Math.atan2(y, x) < -1.5 ? Math.atan2(y, x) + 2 * Math.PI : Math.atan2(y, x), Y0, Y1), A0 + (A1 - A0) * clamp(1.25 - d / 50, 0.15, 1)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { for (const sp of [yaw, ang]) { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "releasehook",
  means: "A quick-release mooring hook: it swivels to face the pointer and its hook tips open further the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[107, 134], [118, 175], [153, 204], null],
  mount,
});
