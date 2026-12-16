/**
 * Navigation sidelight: a ship's lantern, a ribbed drum lens between a base
 * and a cap, a chimney with its rain hat on top and a carry ring over it.
 * Round the lens runs a pair of curved shutter leaves. The pointer is where
 * the light should show: the leaves part on a spring, their gap turning to
 * face the pointer and widening the nearer it is. At rest a narrow gap faces
 * the viewer, the leaves bright. The slider is the stiffness.
 *
 * The pattern: a continuous aim (spotlights) plus a falloff (terrain); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RL = 16, RS = 18, Z0 = 12, Z1 = 42, VIEW = Math.PI / 4, REST = [VIEW, 0.5], MINW = 0.5, MAXW = 2.9;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [0, 0, 80]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(24, 48), disc(22.5, 48), 0, 4));
  put(solid(g), prism(P, front, disc(20, 48), disc(18.6, 48), 4, Z0));
  put(solid(g), prism(P, front, disc(RL, 48), null, Z0, Z1));
  // the lens's fresnel ribs: the near half of a ring at each step
  const ribs = [];
  for (let z = Z0 + 4; z < Z1 - 1; z += 4) ribs.push(open(Array.from({ length: 19 }, (_, i) => { const t = VIEW - Math.PI / 2 + (Math.PI * i) / 18; return P(RL * Math.cos(t), RL * Math.sin(t), z); })));
  mk("path", { class: "nf", d: ribs.join("") }, g);
  const leaves = mk("path", { class: "sil hi" }, g);
  put(solid(g), prism(P, front, disc(21, 48), disc(19.6, 48), Z1, Z1 + 6));
  put(solid(g), prism(P, front, disc(6, 32), disc(5, 32), Z1 + 6, Z1 + 22));
  put(solid(g), prism(P, front, disc(11, 40), disc(9.8, 40), Z1 + 22, Z1 + 25));
  const ring = [];
  for (const o of [-1.2, 1.2]) ring.push(open(Array.from({ length: 21 }, (_, i) => { const f = (Math.PI * i) / 20; return P(o * 0.707 + 9 * Math.cos(f) * 0.707, o * 0.707 - 9 * Math.cos(f) * 0.707, Z1 + 25 + 10 * Math.sin(f)); })));
  mk("path", { class: "nf sil", d: ring.join("") }, g);

  const opt = () => ({ k: 100 * value, c: 18 * Math.sqrt(value) });
  const dir = spring(REST[0], opt()), wid = spring(REST[1], opt());
  let last = "";
  function draw() {
    const key = dir.x.toFixed(3) + wid.x.toFixed(3);
    if (key === last) return;
    last = key;
    // the leaves cover everything but the gap; draw only their near side
    const a0 = dir.x + wid.x / 2, a1 = dir.x + Math.PI * 2 - wid.x / 2, runs = [];
    let cur = null;
    for (let i = 0; i <= 90; i++) {
      const t = a0 + ((a1 - a0) * i) / 90, near = Math.cos(t - VIEW) > -0.02;
      if (near) { (cur ??= []).push(t); } else if (cur) { runs.push(cur); cur = null; }
    }
    if (cur) runs.push(cur);
    leaves.setAttribute("d", runs.filter((r) => r.length > 1).map((r) => {
      const top = r.map((t) => P(RS * Math.cos(t), RS * Math.sin(t), Z1 - 1)), bot = r.map((t) => P(RS * Math.cos(t), RS * Math.sin(t), Z0 + 1)).reverse();
      return poly(top.concat(bot));
    }).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(dir, dt), b = stepS(wid, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 150) {
        let a = Math.atan2(y, x);
        a = dir.t + (a - dir.t) - Math.PI * 2 * Math.round((a - dir.t) / (Math.PI * 2));
        const f = clamp((130 - r) / 100, 0, 1);
        dir.t = a; wid.t = MINW + (MAXW - MINW) * f; on = true;
        read.textContent = Math.round((wid.t / (Math.PI * 2)) * 100) + "%";
      }
    }
    if (!on) {
      dir.t = REST[0] + Math.PI * 2 * Math.round((dir.t - REST[0]) / (Math.PI * 2));
      wid.t = REST[1];
      read.textContent = "rest";
    }
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { dir.k = wid.k = 100 * v; dir.c = wid.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sidelight",
  means: "A ship's sidelight lantern: its shutter leaves part round the ribbed lens, the gap turning toward the pointer and widening as it nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[261, 291], [140, 260], [200, 230], null],
  mount,
});
