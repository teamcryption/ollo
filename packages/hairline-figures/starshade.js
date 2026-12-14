/**
 * Starshade: a flat round hub with twelve long pointed petals hinged round
 * its rim, like a flower. The pointer, on the ground, is how far it opens:
 * near the hub the petals fold up into a closed bud, farther out they unfold
 * flat on a spring, and the petal on the pointer's side is bright. At rest the
 * flower is half open with a slight ripple, one petal bright. The slider is
 * how stiffly the petals follow.
 *
 * The pattern: a continuous unfold (terrain's spring) with dynamic paint
 * order; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 12, HR = 15, L = 50, REST = 36, FAV = 10, ZH = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const box = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; box.push([(HR + L) * Math.cos(a), (HR + L) * Math.sin(a), 0], [HR * Math.cos(a), HR * Math.sin(a), ZH + L]); }
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const hub = solid(g);
  put(hub, prism(P, front, circ(HR + 1, 48), circ(HR - 0.6, 48), 0, ZH + 1.5));
  mk("path", { class: "nf lo", d: poly(circ(5, 24).map((q) => P(q.u, q.v, ZH + 1.5))) }, hub.g);
  const petals = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g);
    return { k, a: (k / N) * Math.PI * 2 + 0.2, grp, sil: mk("path", { class: "sil" }, grp), rib: mk("path", { class: "nf lo" }, grp), key: 0 };
  });
  const half = (r) => 4 * Math.pow(1 - r / L, 0.8) + 3 * Math.sin((Math.PI * r) / L) * (1 - r / L);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, act = FAV, lastOrder = "";

  function pt(p, r, w, phi) {
    const rr = HR + r * Math.cos(phi), z = ZH + r * Math.sin(phi), ca = Math.cos(p.a), sa = Math.sin(p.a);
    return [ca * rr - sa * w, sa * rr + ca * w, z];
  }
  function draw() {
    const f = Math.round(sp.x * 100) / 100;
    if (f === last) return;
    last = f;
    for (const p of petals) {
      const phi = ((f + 5 * Math.sin(p.k * 1.7)) * Math.PI) / 180, a = [], b = [];
      for (let i = 0; i <= 12; i++) { const r = (i / 12) * L, h = half(r); a.push(pt(p, r, h, phi)); b.unshift(pt(p, r, -h, phi)); }
      p.sil.setAttribute("d", poly(a.concat(b).map((q) => P(...q))));
      p.rib.setAttribute("d", open([pt(p, 1, 0, phi), pt(p, L * 0.75, 0, phi)].map((q) => P(...q))));
      const m = pt(p, L * 0.4, 0, phi);
      p.key = m[0] + m[1];
    }
    // paint order by depth: far petals, the hub, near petals; moved only when it changes
    const items = petals.map((p) => ({ el: p.grp, key: p.key, id: p.k })).concat([{ el: hub.g, key: 0, id: "h" }]);
    items.sort((u, v) => u.key - v.key);
    const order = items.map((i) => i.id).join(",");
    if (order !== lastOrder) { lastOrder = order; for (const i of items) g.append(i.el); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(on, target, k) {
    sp.t = on ? target : REST;
    act = on ? k : FAV;
    petals.forEach((p) => p.sil.classList.toggle("hi", p.k === act));
    read.textContent = on ? Math.round(90 - target) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y);
      if (r > HR + L + 25) return set(false);
      const t = Math.round(80 * (1 - clamp((r - HR) / L, 0, 1)));
      const ang = (Math.atan2(y, x) - 0.2 + Math.PI * 4) % (Math.PI * 2);
      set(true, t, Math.round((ang / (Math.PI * 2)) * N) % N);
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "starshade",
  means: "A starshade: its twelve pointed petals fold up into a bud near the hub and unfold flat as the pointer moves out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[321, 193], [200, 193], [100, 140], null],
  mount,
});
