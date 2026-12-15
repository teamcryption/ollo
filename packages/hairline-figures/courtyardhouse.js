/**
 * Courtyard house: a square ring of rooms under a ridged roof, round a paved
 * court with one tree. Double doors stand in the arcade on the court, and
 * shuttered windows and a gate look out to the street. The doors near the
 * pointer swing open, each on its own spring, fading with distance. At rest
 * a few stand ajar and one pair is bright. The slider is the reach.
 *
 * The pattern: a field that falls off (terrain), on door angles; the hit is
 * a fixed plane at door height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const O = 52, I = 34, M = 43, H = 15.5, RZ = 20.5, EV = 1.5, T = 5, FAV = 1;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[O + 5, O + 5, -2], [-O - 5, O + 5, 0], [O + 5, -O - 5, 0], [-O, -O, H], [0, 0, 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const put4 = (pts, cls) => mk("path", { d: poly(pts.map((p) => P(...p))), class: cls }, g);
  const line = (pts, cls) => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, g);
  put(solid(g), prism(P, front, ...rings(-O - 5, -O - 5, O + 5, O + 5, 4, 1.6), -2, 0));

  // doors: hinge, closed direction, outward normal, leaf width and height
  const doors = [];
  function pair(wall, c, w, z0, z1, rest) {
    const n = wall.n, at = (a, z) => (n[0] ? [wall.p, a, z] : [a, wall.p, z]);
    mk("path", { class: "lo", d: poly([at(c - w, z0), at(c - w, z1), at(c + w, z1), at(c + w, z0)].map((p) => P(...p))) }, g);
    const d = { c: at(c, 0), court: wall.court, rest, sp: spring(rest), last: NaN, leaves: [] };
    for (const s of [-1, 1]) d.leaves.push({ s, el: mk("path", { class: "sil" }, g), pan: mk("path", { class: "nf lo" }, g) });
    d.draw = () => {
      const o = d.sp.x;
      if (o === d.last) return;
      d.last = o;
      const t = o * 1.75;
      for (const l of d.leaves) {
        const q = (f, z) => { const a = c + l.s * (w - f * w * Math.cos(t)), m = f * w * Math.sin(t) + 0.2; const b = at(a, z); return P(b[0] + n[0] * m, b[1] + n[1] * m, z); };
        l.el.setAttribute("d", poly([q(0, z0), q(0, z1), q(1, z1), q(1, z0)]));
        l.pan.setAttribute("d", poly([q(0.25, z0 + 1.6), q(0.25, z1 - 1.6), q(0.75, z1 - 1.6), q(0.75, z0 + 1.6)]));
      }
    };
    doors.push(d);
  }
  // one L of roof: outer slope, ridge, inner slope, with its hips
  const sgn = (s) => {
    const e = O + EV, i = I - EV + 0.5, z = H, out = [[-s * e, s * e, z], [s * e, s * e, z], [s * e, -s * e, z]], ins = [[s * i, -s * i, z], [s * i, s * i, z], [-s * i, s * i, z]];
    const rid = [[-s * M, s * M, RZ], [s * M, s * M, RZ], [s * M, -s * M, RZ]];
    put4([...out, rid[2], ...ins, rid[0]], "fo");
    if (s > 0) { put4([out[0], out[1], rid[1], rid[0]], "fo"); put4([out[1], out[2], rid[2], rid[1]], "fo"); }
    else { put4([rid[0], rid[1], ins[1], ins[2]], "fo"); put4([rid[1], rid[2], ins[0], ins[1]], "fo"); }
    line(rid, "nf");
    line(ins, "nf sil");
    if (s > 0) line(out, "nf sil");
    line([ins[1], rid[1]], "nf lo");
    if (s > 0) { line([rid[1], out[1]], "nf lo"); line([out[0], rid[0], ins[2]], "nf lo"); line([out[2], rid[2], ins[0]], "nf lo"); }
    else { line([out[0], rid[0]], "nf sil"); line([out[2], rid[2]], "nf sil"); line(rid, "nf sil"); }
  };

  // the court: paving, the two far walls and their doors
  put4([[-I, -I, 0], [I, -I, 0], [I, I, 0], [-I, I, 0]], "fo");
  put4([[-I, -I, 0], [-I, I, 0], [-I, I, H], [-I, -I, H]], "fo");
  put4([[-I, -I, 0], [I, -I, 0], [I, -I, H], [-I, -I, H]], "fo");
  line([[-I, I, 0], [-I, -I, 0], [I, -I, 0]], "nf");
  line([[-I, -I, 0], [-I, -I, H]], "nf lo");
  sgn(-1);
  for (const [k, c] of [-21, -2, 17].entries()) {
    pair({ n: [1, 0], p: -I, court: true }, c, 8.5, 0, 14, [0.2, 0, 0][k]);
    pair({ n: [0, 1], p: -I, court: true }, c, 8.5, 0, 14, [0.4, 0.1, 0][k]);
  }
  // the tree in its round bed
  put(solid(g), prism(P, front, disc(T, T, 8, 40), disc(T, T, 6.6, 40), 0, 2));
  put(solid(g), prism(P, front, disc(T, T, 1.2, 16), null, 2, 14));
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; pts.push(...ringAt(P, disc(T, T, 7.5 * Math.sin(t) + 0.01), 20 - 8 * Math.cos(t))); }
  mk("path", { class: "sil", d: poly(hull(pts)) }, g);

  // the two near wings: street walls, roof, gate and shutters
  for (const b of [[O - 4, -O, O, O], [-O, O - 4, O, O]]) mk("path", { class: "fo", d: poly(hull(ringAt(P, rings(...b, 0.5, 0.2)[0], 0).concat(ringAt(P, rings(...b, 0.5, 0.2)[0], H)))) }, g);
  line([[-O, O, H], [-O, O, 0], [O, O, 0], [O, -O, 0], [O, -O, H]], "nf sil");
  sgn(1);
  for (const c of [-37, 0, 37]) {
    pair({ n: [1, 0], p: O }, c, c ? 8.5 : 9.5, c ? 2.5 : 0, 13.5, c < 0 ? 0.2 : 0.03);
    pair({ n: [0, 1], p: O }, c, c ? 8.5 : 9.5, c ? 2.5 : 0, 13.5, c < 0 ? 0.2 : 0.03);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const d of doors) { if (stepS(d.sp, dt)) m = true; d.draw(); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV, bd = Infinity, n = 0;
    doors.forEach((d, k) => {
      if (!over) { d.sp.t = d.rest; return; }
      const r = Math.hypot(over[0] - d.c[0], over[1] - d.c[1]);
      if (r < bd) { bd = r; near = k; }
      d.sp.t = clamp(1.9 - r / reach, 0.05, 1);
      if (d.sp.t > 0.4) n++;
    });
    doors.forEach((d, k) => { for (const l of d.leaves) l.el.classList.toggle("hi", k === near); });
    read.textContent = over ? n + " doors" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 6); over = Math.max(Math.abs(q[0]), Math.abs(q[1])) < O + 16 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "courtyardhouse",
  means: "A square house round a tree court: the arcade doors and street shutters near the pointer swing open.",
  rules: [1, 3, 5, 6],
  range: [40, 75, 110],
  tour: [[150, 130], [245, 130], [200, 250], null],
  mount,
});
