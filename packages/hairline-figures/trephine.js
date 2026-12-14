/**
 * Trephine: a hand trephine standing on its crown, a saw-toothed cylinder with
 * two side slots, a shoulder, a shaft and a T-handle with knobbed ends. The
 * pointer is where the cut is turned toward: handle and crown turn on one
 * spring until the bar points at it, the teeth walking round the rim, and the
 * crown is bright. The read-out is the turning speed that sweep would ask
 * for. At rest the bar sits askew, one knob bright. The slider is the stiffness.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RC = 19, HC = 30, TOOTH = 3.6, NT = 56, BAR = 40, ZB = 76, REST = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let over = null;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-BAR - 6, 0, ZB + 6], [BAR + 6, 0, ZB + 6], [0, -BAR - 6, ZB + 6], [0, BAR + 6, ZB + 6], [RC, RC, 0], [-RC, -RC, 0], [RC, -RC, 0], [-RC, RC, 0]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const crown = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf lo" }, g);
  const slots = [0, 1].map(() => mk("path", { class: "nf" }, g));
  put(solid(g), prism(P, front, circ(11.5, 40), circ(10.2, 40), HC, HC + 4));
  put(solid(g), prism(P, front, circ(3.4, 24), circ(2.6, 24), HC + 4, ZB - 5));
  const far = mk("g", {}, g), hub = solid(g), near = mk("g", {}, g);
  put(hub, prism(P, front, circ(6.5, 32), circ(5.2, 32), ZB - 7, ZB + 5));
  const arms = [0, 1].map(() => ({ bar: mk("path", { class: "sil" }), knob: mk("path", { class: "sil" }) }));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "";

  /** A horizontal cylinder along angle a from radius s0 to s1, radius r, at height z. */
  function rod(a, s0, s1, r) {
    const ca = Math.cos(a), sa = Math.sin(a), out = [];
    for (const s of [s0, s1]) for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2, w = r * Math.cos(t), h = r * Math.sin(t);
      out.push(P(s * ca - w * sa, s * sa + w * ca, ZB + h));
    }
    return poly(hull(out));
  }

  function draw() {
    const th = sp.x, key = th.toFixed(4);
    if (key === lastKey) return;
    lastKey = key;
    const ring = Array.from({ length: NT }, (_, i) => {
      const t = (i / NT) * Math.PI * 2 + th;
      return { u: RC * Math.cos(t), v: RC * Math.sin(t), nu: Math.cos(t), nv: Math.sin(t), z: i % 2 ? TOOTH : 0 };
    });
    const lowFront = run(ring, front).map((q) => P(q.u, q.v, q.z));
    const topBack = run(ring, (q) => !front(q)).map((q) => P(q.u, q.v, HC));
    crown.setAttribute("d", poly(lowFront.concat(topBack)));
    crease.setAttribute("d", open(run(ring, front).map((q) => P(q.u * 0.92, q.v * 0.92, HC))));
    [0, Math.PI].forEach((o, k) => {
      const a = th + o + 0.5, n = { nu: Math.cos(a), nv: Math.sin(a) };
      if (!front(n)) { slots[k].setAttribute("d", ""); return; }
      const pts = [[-0.1, 9], [0.1, 9], [0.1, 22], [-0.1, 22]].map(([da, z]) => P(RC * Math.cos(a + da), RC * Math.sin(a + da), z));
      slots[k].setAttribute("d", poly(pts));
    });
    // the bar: the far arm behind the hub, the near arm in front of it
    const ends = [th, th + Math.PI];
    const dn = ends.map((a) => Math.cos(a) + Math.sin(a));
    const order = dn[0] > dn[1] ? [1, 0] : [0, 1];
    order.forEach((e, j) => {
      const a = ends[e], arm = arms[e], parent = j === 0 ? far : near;
      arm.bar.setAttribute("d", rod(a, 4, BAR, 3.6));
      arm.knob.setAttribute("d", rod(a, BAR - 2, BAR + 6, 5.6));
      parent.append(arm.bar, arm.knob);
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      let a = Math.atan2(over[1], over[0]);
      while (a - sp.t > Math.PI) a -= 2 * Math.PI;
      while (a - sp.t < -Math.PI) a += 2 * Math.PI;
      // the bar has two ends: turn whichever is nearer the pointer
      if (Math.abs(a - sp.t) > Math.PI / 2) a += a > sp.t ? -Math.PI : Math.PI;
      sp.t = a;
    } else sp.t = REST + Math.round((sp.t - REST) / Math.PI) * Math.PI;
    crown.classList.toggle("hi", !!over);
    arms[0].knob.classList.toggle("hi", !over);
    const rpm = over ? Math.round(20 + 40 * clamp(Math.hypot(...over) / 90, 0, 1)) : 0;
    read.textContent = over ? rpm + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      over = d > 6 && d < 110 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "trephine",
  means: "A hand trephine on its toothed crown: handle and crown turn until the bar points at the pointer, the teeth walking round.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[74, 299], [320, 290], [200, 250], null],
  mount,
});
