/**
 * Soil blocker: a four-cell soil block maker held over a seed tray, a
 * rounded frame with its cell walls across the top, a plunger rod and a
 * T-handle above. The pointer on the tray is where the blocks should go: the
 * handle pushes down and the four soil cubes eject from under the frame and
 * slide toward the pointer, the one nearest it bright. At rest the handle is
 * up and bright, the cubes just out. The slider is how quickly they follow.
 *
 * The pattern: a continuous aim; the hit is on the tray's plane, which never
 * moves; cubes and frame are re-ordered by depth as they move.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 56, TY = 46, FR = 15, FZ0 = 14, FZ1 = 32, HUP = 58, HDN = 40, CS = 5.5, CH = 11, REACH = 30;
const CELLS = [[-7, -7], [7, -7], [-7, 7], [7, 7]], REST = [6, 8];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-TX, -TY, -4], [TX, TY, -4], [TX, -TY, -4], [-TX, TY, -4], [-18, 0, HUP + 4], [18, 0, HUP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-TX, -TY, TX, TY, 10, 1.6), -4, 0));
  const og = mk("g", {}, g);
  const frame = solid(og);
  put(frame, prism(P, front, ...rings(-FR, -FR, FR, FR, 4, 1.2), FZ0, FZ1));
  mk("path", { class: "nf lo", d: seg(P(0, -FR + 2, FZ1), P(0, FR - 2, FZ1)) + seg(P(-FR + 2, 0, FZ1), P(FR - 2, 0, FZ1)) }, frame.g);
  const cubes = CELLS.map(([cx, cy]) => ({ cx, cy, s: solid(og), key: 0 }));
  const rod = mk("path", { class: "nf sil" }, g), handle = solid(g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const ex = spring(REST[0], opts), ey = spring(REST[1], opts), push = spring(0, opts);
  let lastKey = "", near = -1;

  function draw() {
    const key = [ex.x, ey.x, push.x].map((v) => v.toFixed(2)).join();
    if (key === lastKey) return;
    lastKey = key;
    const spread = 1 + Math.hypot(ex.x, ey.x) / 40;
    cubes.forEach((c) => {
      const x = c.cx * spread + ex.x, y = c.cy * spread + ey.x;
      c.key = x + y;
      put(c.s, prism(P, front, ...rings(x - CS, y - CS, x + CS, y + CS, 2, 0.8), 0, CH));
    });
    frame.key = 0;
    [frame, ...cubes.map((c) => c.s)].sort((a, b) => (a === frame ? 0 : cubes.find((c) => c.s === a).key) - (b === frame ? 0 : cubes.find((c) => c.s === b).key)).forEach((s) => og.appendChild(s.g));
    const hz = HUP - (HUP - HDN) * push.x;
    rod.setAttribute("d", seg(P(0, 0, FZ1), P(0, 0, hz)));
    put(handle, prism(P, front, ...rings(-18, -2.5, 18, 2.5, 1.5, 0.6), hz, hz + 4));
  }

  const B = register(stage, (dt) => { const a = stepS(ex, dt), b = stepS(ey, dt), c = stepS(push, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function set(t) {
    const on = t !== null;
    [ex.t, ey.t] = on ? t : REST;
    push.t = on ? 1 : 0;
    near = -1;
    if (on) { let bd = Infinity; cubes.forEach((c, i) => { const d = Math.hypot(c.cx - t[0], c.cy - t[1]); if (d < bd) { bd = d; near = i; } }); }
    cubes.forEach((c, i) => c.s.sil.classList.toggle("hi", i === near));
    handle.sil.classList.toggle("hi", !on);
    const sp = on ? 1 + Math.hypot(...t) / 40 : 1;
    const out = on ? cubes.filter((c) => Math.max(Math.abs(c.cx * sp + t[0]), Math.abs(c.cy * sp + t[1])) - CS > FR - 2).length : 0;
    read.textContent = on ? out + " blk" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (Math.abs(x) > TX + 14 || Math.abs(y) > TY + 14) { set(null); return; }
      const k = r < 1 ? 0 : clamp(r, 0, REACH) / r;
      set([x * k, y * k]);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { ex.k = ey.k = push.k = 100 * v; ex.c = ey.c = push.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "soilblocker",
  means: "A soil blocker over a seed tray: the handle pushes down and four soil cubes slide out toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[208, 230], [120, 200], [290, 210], null],
  mount,
});
