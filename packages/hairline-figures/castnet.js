/**
 * Cast net: a throwing net hanging from its swivel on the hand line, a cone
 * of mesh whose rim is weighted with a ring of leads that pull it into
 * scallops. The pointer is where the throw lands: the net spreads open into
 * a wide circle reaching toward it, rim and leads bright, on springs. At rest
 * it hangs half closed, leaning a little, the swivel bright. The slider is
 * the net's widest spread.
 *
 * The pattern: a continuous spread (terrain's spring, on a radius and an
 * offset); the hit is on the ground plane, which never moves.
 */
const { Cam, clamp, facing, fit, hull, open, poly, proj, run, unproj, spring, stepS, disposer, flatDot, mk, pointer, register } = HL;

const H = 78, SL = 72, NW = 16, NS = 64, REST = [36, -5, 5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxR = value;
  const C = Cam(45, 0.5, 2.45);
  const ext = [[0, 0, H + 20], [0, 0, 0]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([66 * Math.cos(a), 66 * Math.sin(a), 44]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the hand line, then the net's cone, its mesh, its rim and leads, then the swivel on top
  mk("path", { class: "nf lo", d: open([P(0, 0, H + 6), P(-3, -4, H + 12), P(-4, -12, H + 17), P(-2, -20, H + 20)]) }, g);
  const cone = mk("path", { class: "sil" }, g), mesh = mk("path", { class: "nf lo" }, g), rim = mk("path", { class: "nf" }, g);
  const leadG = mk("g", {}, g);
  const leads = Array.from({ length: NW }, () => flatDot(leadG, C, 1.6, "dot m"));
  const swivel = mk("path", { class: "sil" }, g);
  const sw = (z, r) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return P(r * Math.cos(a), r * Math.sin(a), z); });
  swivel.setAttribute("d", poly(hull(sw(H - 1, 2.6).concat(sw(H + 6, 2)))));

  const R = spring(REST[0]), OX = spring(REST[1]), OY = spring(REST[2]);
  let last = "";

  function draw() {
    const key = R.x.toFixed(2) + OX.x.toFixed(2) + OY.x.toFixed(2);
    if (key === last) return;
    last = key;
    const r = R.x, zr = H - Math.sqrt(SL * SL - r * r);
    const at = (a, t) => {
      const w = (1 + Math.cos(NW * a)) / 2, z = zr - 2.2 * w * t;
      return [t * (OX.x + r * Math.cos(a)), t * (OY.x + r * Math.sin(a)), H + (z - H) * t];
    };
    const ring = Array.from({ length: NS }, (_, i) => { const a = (i / NS) * Math.PI * 2; return { a, u: Math.cos(a), v: Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }; });
    const rimPts = ring.map((q) => P(...at(q.a, 1)));
    cone.setAttribute("d", poly(hull(rimPts.concat([P(0, 0, H)]))));
    const fr = run(ring, front);
    rim.setAttribute("d", open(fr.map((q) => P(...at(q.a, 1)))));
    let m = [0.4, 0.7].map((t) => open(fr.map((q) => P(...at(q.a, t))))).join("");
    for (let k = 0; k < NW; k++) {
      const a = (k / NW) * Math.PI * 2, q = { u: Math.cos(a), v: Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) };
      const vis = front(q) && Math.cos(a - Math.PI / 4) > 0.15;
      if (vis) m += open([P(...at(a, 0.12)), P(...at(a, 1))]);
      if (vis) { leadG.appendChild(leads[k]); leads[k].setAttribute("transform", ""); const [sx, sy] = P(...at(a, 1)); leads[k].setAttribute("cx", sx); leads[k].setAttribute("cy", sy); }
      else leads[k].remove();
    }
    mesh.setAttribute("d", m);
  }
  const B = register(stage, (dt) => { const a = stepS(R, dt), b = stepS(OX, dt), c = stepS(OY, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function set(p) {
    const on = !!p;
    if (on) {
      const [x, y] = p, d = Math.hypot(x, y) || 1, r = clamp(d, 16, maxR), o = Math.min(7, r * 0.12);
      R.t = r; OX.t = (x / d) * o; OY.t = (y / d) * o;
    } else [R.t, OX.t, OY.t] = REST;
    rim.classList.toggle("hi", on);
    swivel.classList.toggle("hi", !on);
    leads.forEach((l) => l.setAttribute("class", on ? "dot" : "dot m"));
    read.textContent = on ? ((2 * R.t) / 20).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 0); set(Math.hypot(x, y) > 95 ? null : [x, y]); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { maxR = v; }, destroy: bag.dispose };
}

hairline({
  name: "castnet",
  means: "A cast net on its hand line: the weighted net spreads open into a wide circle reaching toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [40, 52, 60],
  tour: [[120, 240], [280, 250], [200, 290], null],
  mount,
});
