/**
 * Hotel booking: a phone lying flat with a made bed, a bedside lamp and a
 * reception bell standing on its screen, and a row of seven dots, one per
 * night, along its edge. The pointer, moving along the phone, picks how many
 * nights: the dots fill, the duvet turns down further and the bell's button
 * presses. At rest two nights and a short turndown, the fold bright. The
 * slider is how far the turndown may reach.
 *
 * The pattern: one value in steps, read off the phone's glass, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, place, poly, prism, proj, ringAt, rings, rrect, run, seg, tdone, tset, tval, tween, unproj,
  disposer, flatDot, mk, pointer, put, register, solid,
} = HL;

const PX = 118, PY = 74, H = 6, N = 7, REST_N = 2, BX = 94, BY = 34, DX0 = 15, DSTEP = 14.5, DY = 65;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, PY, 0], [PX, 0, 0], [PX, PY, 0], [0, 0, 0], [5, 12, H + 33], [14, 6, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const set = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const box = (...a) => set(solid(g), ...a);
  const disc = (x, y, r, n) => circ(r, n || 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const turned = (x, y, prof) => poly(hull(prof.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z))));
  const rim = (x, y, r, z) => open(ringAt(P, run(disc(x, y, r), front), z));

  // the phone and its glass
  put(solid(g), prism(P, front, rrect(0, 0, PX, PY, 12, 10), rrect(1.4, 1.4, PX - 1.4, PY - 1.4, 10.6, 10), 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(4, 4, PX - 4, PY - 4, 8, 8), H)) }, g);

  // the lamp: a foot, a stem, a tapered shade
  mk("path", { class: "sil", d: turned(17, 10, [[5, H], [5, H + 2]]) }, g);
  mk("path", { d: turned(17, 10, [[1, H + 2], [1, H + 24]]) }, g);
  mk("path", { class: "sil", d: turned(17, 10, [[9, H + 22], [5.5, H + 37]]) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(17, 10, 4.5), H + 37)) + rim(17, 10, 8.2, H + 24) }, g);

  // the bed: headboard, frame, mattress, two pillows
  const b0 = 18, b1 = 56, foot = 70;
  box(5, b0 - 2, 10, b1 + 2, H, H + 27, 2.4, 1);
  box(9, b0, foot, b1, H, H + 5, 3, 1.1);
  box(10, b0 + 0.6, foot - 1, b1 - 0.6, H + 5, H + 12, 4, 1.2);
  box(13, b0 + 3, 24, 35.5, H + 12, H + 17, 3.6, 1.4);
  box(13, 38.5, 24, b1 - 3, H + 12, H + 17, 3.6, 1.4);
  const duvet = solid(g), fold = solid(g), seams = mk("path", { class: "nf lo" }, g);

  // the bell: a base, a dome, a button on a short stem
  mk("path", { class: "sil", d: turned(BX, BY, [[17, H], [17, H + 4]]) }, g);
  mk("path", { class: "nf lo", d: rim(BX, BY, 15.8, H + 4) }, g);
  const stem = mk("path", {}, g), button = mk("path", { class: "sil" }, g);
  const prof = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); prof.push([14 * Math.cos(t), H + 5 + 13 * Math.sin(t)]); }
  mk("path", { class: "sil", d: turned(BX, BY, prof) }, g);
  mk("path", { class: "nf lo", d: rim(BX, BY, 13.4, H + 7) }, g);
  g.append(stem, button);
  const dots = [];
  for (let k = 0; k < N; k++) {
    const d = flatDot(g, C, 2.6, "dot off");
    place(d, P(DX0 + k * DSTEP, DY, H));
    dots.push(d);
  }

  const td = tween(0), press = tween(0);
  let tl = NaN, pl = NaN;
  function drawBed(t) {
    if (t === tl) return;
    tl = t;
    const x = lerp(27, 27 + 30 * reach, t), w = lerp(8, 8 + 9 * reach, t), end = Math.min(x + w, foot - 1);
    set(duvet, x, b0 - 1.6, foot + 1.6, b1 + 1.6, H + 3, H + 15, 4, 1.4);
    set(fold, x - 0.6, b0 - 2.2, end, b1 + 2.2, H + 14.4, H + 18.4, 3.4, 1.4);
    seams.setAttribute("d", end < foot - 9 ? seg(P((end + foot) / 2, b0 + 4, H + 15), P((end + foot) / 2, b1 - 4, H + 15)) : "");
  }
  function drawButton(z) {
    if (z === pl) return;
    pl = z;
    const top = H + 26 - z;
    button.setAttribute("d", turned(BX, BY, [[4.4, top - 2.4], [4.4, top - 0.6], [3.4, top]]));
    stem.setAttribute("d", turned(BX, BY, [[1.6, H + 17.4], [1.6, top - 2.4]]));
  }

  const B = register(stage, (_dt, now) => {
    drawBed(tval(td, now));
    drawButton(tval(press, now));
    return !tdone(td, now) || !tdone(press, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    if (x < -14 || x > PX + 14 || y < -30 || y > PY + 14) return -1;
    return clamp(Math.round((x - DX0) / DSTEP) + 1, 1, N);
  }

  let act = -2;
  function setActive(n) {
    if (n === act) return;
    act = n;
    const now = performance.now(), m = n < 0 ? REST_N : n;
    dots.forEach((d, k) => d.setAttribute("class", k < m ? "dot m" : "dot off"));
    tset(td, n < 0 ? 0 : 0.3 + (0.7 * (n - 1)) / (N - 1), now, 0);
    tset(press, n < 0 ? 0 : 5, now, 0);
    read.textContent = n < 0 ? "rest" : n + (n === 1 ? " night" : " nights");
    B.wake();
  }
  fold.sil.classList.add("hi");
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; tl = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "hotelbooking",
  means: "A hotel bed, lamp and bell on a phone: moving along it picks the nights, the duvet turns down further and the bell presses.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[101, 177], [160, 207], [232, 242], null],
  mount,
});
