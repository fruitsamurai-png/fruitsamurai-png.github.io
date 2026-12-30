// Draws the wires, keeps the navbar on the current section and shows the email or resume on click.
const pen = document.querySelector('canvas').getContext('2d');
const tabs = [...document.querySelectorAll('.nav a')], sections = [...document.querySelectorAll('section[id]')];
const logo = document.querySelector('.logo'), pause = document.querySelector('.pause'), ask = document.querySelector('.ask-mail');
let still = matchMedia('(prefers-reduced-motion: reduce)').matches, t = 8, last = performance.now();

const curve = (a, b, c, d, u) => a * (1 - u) ** 3 + 3 * b * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + d * u ** 3;
// 40 thin wires fray out of the words into 5 glossy cables, 2 yellow then 3 silver, in the same order so they never tangle.
// rank runs from the lowest wire of "Chng" to the highest of "Keith". Loose wires snap off early.
const WIRES = Array.from({ length: 40 }, (_, rank) => ({ rank, slot: Math.floor(rank / 8), r: (rank * 0.618) % 1, loose: [5, 11, 20, 27, 34].includes(rank) }));
const SKIN = {
  gold: { edge: '#6f7b00', body: '#d9ee00', wire: '230,250,0' },
  steel: { edge: '#4b5660', body: '#b3bfc9', wire: '205,220,234' }
};
const MOUTH = 0.5; // how far along the first bend the bare wires enter their cable

// Marks the section on screen in the navbar.
// One wire runs from the name to each tab. The top wire takes the first tab, so none cross.
function track() {
  const at = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.45);
  const top = document.querySelector('.top').getBoundingClientRect(), name = logo.getBoundingClientRect();
  const x = name.right + 3, y = name.top - top.top + name.height / 2;
  logo.classList.toggle('away', at < 0);
  document.querySelectorAll('.links-up g').forEach((g, i) => {
    const b = tabs[i].getBoundingClientRect(), end = b.left + b.width / 2, row = 46 + i * 4, from = y - 6 + i * 4;
    tabs[i].classList.toggle('on', i === at);
    g.classList.toggle('on', i === at);
    for (const path of g.children) path.setAttribute('d', `M${x} ${from}C${x + 50} ${from} ${x + 50} ${row} ${x + 110} ${row}H${end - 6}Q${end} ${row} ${end} ${row - 6}V${b.bottom - top.top - 2}`);
  });
}

// Middle line of the cable: down one margin, then a round turn across the gap to the other margin at each stop.
// Every point has a normal (nx, ny), so the slots can sit at an even distance from it.
function cable(right, left, from, to, stops, R) {
  const pts = [], tilt = 0.06, bend = Math.PI / 2 - tilt;
  let len = 0;
  const add = (x, y, turn, side) => {
    const was = pts[pts.length - 1];
    if (was) len += Math.hypot(x - was.x, y - was.y);
    pts.push({ x, y, nx: Math.cos(turn), ny: -side * Math.sin(turn), len });
  };
  const down = (x, a, b) => { for (let y = a; y < b; y += 16) add(x, y, 0, 1); };
  let x = right, y = from;
  stops.forEach((stop) => {
    const side = x === right ? -1 : 1, end = x === right ? left : right;
    const flat = right - left - 2 * R * (1 - Math.cos(bend)), tall = 2 * R * Math.sin(bend) + flat * Math.tan(tilt), top = stop - tall - 10;
    down(x, y, top);
    for (let i = 0; i <= 16; i++) add(x + side * R * (1 - Math.cos(bend * i / 16)), top + R * Math.sin(bend * i / 16), bend * i / 16, side);
    const a = pts[pts.length - 1];
    for (let i = 1; i < 60; i++) add(a.x + side * flat * i / 60, a.y + flat * Math.tan(tilt) * i / 60, bend, side);
    for (let i = 16; i >= 0; i--) add(end - side * R * (1 - Math.cos(bend * i / 16)), top + tall - R * Math.sin(bend * i / 16), bend * i / 16, side);
    x = end; y = top + tall + 16;
  });
  down(x, y, to);
  add(x, to, 0, 1);
  return pts;
}
// Wires leave the name, gather into the cable, swap sides between sections and fan out again into "Say hi".
// They shine on the dark panels and run under the light pages as pale ridges that never move.
function draw() {
  const c = pen.canvas, view = c.getBoundingClientRect(), W = c.clientWidth, H = c.clientHeight;
  const q = Math.min(devicePixelRatio, 2), w = Math.round(W * q), h = Math.round(H * q);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const lift = document.body.getBoundingClientRect().top - view.top;
  const box = (e) => { const b = e.getBoundingClientRect(); return { x: b.left - view.left, y: b.bottom - view.top - lift, top: b.top - view.top - lift }; };
  const dark = [...document.querySelectorAll('.hero, .last')].map(box), hero = dark[0], stops = sections.map((e) => box(e).top);
  const ends = [...document.querySelectorAll('h1 i, h2 i')].map((e) => ({ ...box(e), em: parseFloat(getComputedStyle(e).fontSize) }));
  const tall = hero.y - hero.top, last = stops[3], small = W < 900, margin = Math.max(24, (W - 1120) / 2);
  const gap = Math.min(margin / 7.5, 12), mid = Math.min(margin / 2, 90), right = W - mid, start = hero.y - tall * 0.12;
  const route = cable(right, mid, start, last, stops.slice(1, 3), small ? 26 : 55), full = route[route.length - 1].len;
  const seen = route.filter((p) => p.y + lift > -80 && p.y + lift < H + 80);
  const place = (slot) => (slot - 2) * gap, lines = [];

  // Middle of a cable on its way from the word to the margin.
  const lead = (slot, u) => {
    const gold = slot < 2, from = ends[gold ? 1 : 0], x = from.x - from.em * 0.1, y = from.y - from.em * 0.26, k = gold ? slot : slot - 2;
    const rise = tall * (small ? 0.14 : 0.02) + tall * (gold ? -0.08 + k * 0.12 : 0.04 + k * 0.11) * (small ? 0.6 : 1), run = right - x;
    return [curve(x, x + run * 0.5, right + place(slot), right + place(slot), u), curve(y, y - rise, y - rise * 1.1, start, u), 0];
  };
  pen.setTransform(q, 0, 0, q, 0, 0);
  pen.clearRect(0, 0, W, H);
  pen.translate(0, lift);
  pen.lineJoin = 'round';
  const inHero = lift + hero.y > 0;
  if (inHero) WIRES.forEach((o) => {
    const gold = o.slot < 2, em = ends[0].em, count = gold ? 15 : 23, k = (gold ? o.rank : o.rank - 16) / count, m = (o.rank % 8 - 3.5) / 3.5, pts = [];
    for (let i = 0; i <= (o.loose ? 9 + o.r * 9 : 26); i++) {
      const u = i / 26 * MOUTH, v = i / 26, [x, y] = lead(o.slot, u);
      const still = (1 - v) ** 2 * (0.22 - 0.44 * k) * em, puff = Math.sin(v * Math.PI) * (-m * tall * 0.035 + Math.sin(v * 6 - t * 0.8 + o.rank) * 4);
      pts.push([x, y + still + puff * (small ? 0.6 : 1), i * 14]);
    }
    wire(pts, SKIN[gold ? 'gold' : 'steel'].wire, o);
  });

  const to = ends[2], wide = gap * 0.78;
  for (let slot = 0; slot < 5; slot++) {
    const off = place(slot), pts = [];
    if (inHero) for (let i = 0; i <= 26; i++) pts.push(lead(slot, MOUTH + (1 - MOUTH) * i / 26));
    seen.forEach((p) => pts.push([p.x + p.nx * off, p.y + p.ny * off, p.len]));
    if (H - lift > last) {
      const x = to.x + wide * 3.4, y = to.y - to.em * (0.47 - 0.105 * slot), run = right - x, rise = tall * (0.26 + (small ? 0.1 : 0) - slot * (small ? 0.05 : 0.07));
      for (let i = 1; i <= 50; i++) pts.push([curve(right + off, right + off, x + run * 0.5, x, i / 50), curve(last, y - rise * 0.9, y - (small ? rise * 0.4 : 0), y, i / 50), full + i / 50 * run]);
    }
    if (pts.length > 2) lines.push(pts);
  }
  const within = (top, bottom, paint) => { pen.save(); pen.beginPath(); pen.rect(0, top, W, bottom - top); pen.clip(); lines.forEach(paint); pen.restore(); };
  const shine = (pts, slot) => tube(pts, SKIN[slot < 2 ? 'gold' : 'steel'], wide, slot, inHero);
  dark.forEach((d, i) => {
    if (i) within(dark[i - 1].y, d.top, (pts) => ridge(pts, wide));
    within(d.top, d.y, shine);
  });
}
function line(pts, width, colour, dx = 0, dy = dx) {
  pen.beginPath(); pts.forEach(([x, y]) => pen.lineTo(x + dx, y + dy));
  pen.lineWidth = width; pen.strokeStyle = colour; pen.stroke();
}
// One bare wire: a thin line with a slow pulse of light, and a bright tip if it snapped off.
function wire(pts, ink, { r, loose }) {
  line(pts, 1.5, `rgba(${ink},.55)`);
  const at = Math.floor(((t * 0.22 + r) % 1.6) * pts.length);
  line(pts.slice(at, at + 5), 2, `rgba(${ink},1)`);
  if (loose) line(pts.slice(-2), 2.4, `rgba(${ink},1)`);
}
// One cable under the light page: a pale ridge, close to the page colour.
function ridge(pts, w) {
  line(pts, w, '#dce2e7');
  line(pts, w * 0.75, '#f3f6f8', -w * 0.12);
}
// One glossy cable with a shadow, a highlight, a travelling glint, a metal sleeve where it starts and a jack where it ends.
function tube(pts, { edge, body }, w, slot, sleeve) {
  line(pts, w + 1, '#0000003d', w * 0.45, w * 0.7);
  line(pts, w, edge);
  line(pts, w * 0.7, body, -w * 0.05);
  line(pts, w * 0.24, '#ffffffd0', -w * 0.18);
  const lit = ([, , far]) => far > 0 && ((far + slot * 370 - t * 150) % 1100 + 1100) % 1100 < 110;
  for (let i = 1; i < pts.length; i++) if (lit(pts[i])) {
    const from = i - 1;
    while (i < pts.length - 1 && lit(pts[i + 1])) i++;
    line(pts.slice(from, i + 1), w * 0.45, '#fff', -w * 0.1);
  }
  const [a, b] = pts.slice(-2);
  if (sleeve) metal(pts[0], pts[1], w, [[0, 2.2, 1.35]]);
  metal(b, [2 * b[0] - a[0], 2 * b[1] - a[1]], w, [[0, 0.5, 1.15], [0.5, 1.7, 1.45], [2.2, 0.8, 0.7], [3, 0.5, 0.5]]);
}
// Steel parts lined up from point a towards b, each [start, length, thickness] in cable widths.
function metal(a, b, w, parts) {
  pen.save();
  pen.translate(a[0], a[1]); pen.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
  parts.forEach(([from, long, thick]) => {
    const h = w * thick, shine = pen.createLinearGradient(0, -h / 2, 0, h / 2);
    [[0, '#59646e'], [0.25, '#fff'], [0.5, '#a9b5bf'], [0.55, '#5f6b75'], [0.85, '#dfe6eb'], [1, '#3a434b']].forEach(([at, c]) => shine.addColorStop(at, c));
    pen.fillStyle = shine; pen.fillRect(from * w, -h / 2, long * w, h);
  });
  pen.restore();
}

function frame(now) {
  if (!still) t += Math.min(now - last, 50) / 1000;
  last = now;
  track();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function showPause() {
  pause.textContent = still ? '\u25BA' : '\u275A\u275A';
  pause.ariaLabel = pause.title = still ? 'Play motion' : 'Pause motion';
}
pause.onclick = () => { still = !still; showPause(); };
showPause();

// The address is put together on click so bots can't read it in the page.
ask.onclick = () => {
  const mail = ['gmail.com', 'keithchng17'].reverse().join('@'), link = document.createElement('a');
  link.className = 'mail';
  link.href = 'mailto:' + mail;
  link.textContent = mail;
  ask.replaceWith(link);
  link.focus();
};

// The resume is stored as scrambled text and becomes a PDF on click, so there is no PDF for bots to find.
async function getResume() {
  const text = await (await fetch('/assets/resume.txt')).text(), link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(text), (c) => c.charCodeAt(0))], { type: 'application/pdf' }));
  link.download = 'Keith_Chng_Resume.pdf';
  link.click();
}
document.querySelectorAll('.resume').forEach((button) => { button.onclick = getResume; });
