// A pressure-aware writing surface for Apple Pencil and Android styluses.
// Works in fixed logical units (w × h) and scales to whatever size the canvas is shown at.
export class WritingPad {
  constructor(canvas, w, h, opts = {}) {
    this.cv = canvas; this.w = w; this.h = h;
    this.opts = opts;               // { stylusOnly: () => bool, color: () => css, width: () => px, onStart: fn }
    this.strokes = []; this.cur = null;
    this.ctx = canvas.getContext('2d');
    this.resize = this.resize.bind(this);
    this.ro = new ResizeObserver(this.resize); this.ro.observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => canvas.addEventListener(t, () => { this.cur = null; }));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.resize();
  }
  destroy() { this.ro.disconnect(); }
  resize() {
    const r = this.cv.getBoundingClientRect();
    if (!r.width) return;
    const d = window.devicePixelRatio || 1;
    this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
    this.ctx.setTransform(this.cv.width / this.w, 0, 0, this.cv.height / this.h, 0, 0);
    this.redraw();
  }
  pt(e) {
    const r = this.cv.getBoundingClientRect();
    const p = e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
    return { x: (e.clientX - r.left) * this.w / r.width, y: (e.clientY - r.top) * this.h / r.height, p };
  }
  down(e) {
    if (this.opts.stylusOnly && this.opts.stylusOnly() && e.pointerType === 'touch') return; // palm rejection
    e.preventDefault();
    try { this.cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    const p = this.pt(e);
    this.cur = { color: this.opts.color ? this.opts.color() : '#1B2A5C', w: this.opts.width ? this.opts.width() : 9, pts: [p] };
    this.strokes.push(this.cur);
    this.seg(this.ctx, this.cur, p, p);
    if (this.opts.onStart) this.opts.onStart();
  }
  move(e) {
    if (!this.cur) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (evs.length ? evs : [e]).forEach((ev) => {
      const p = this.pt(ev), pts = this.cur.pts;
      this.seg(this.ctx, this.cur, pts[pts.length - 1], p); pts.push(p);
    });
  }
  seg(c, s, a, b, fixedWidth) {
    c.strokeStyle = fixedWidth ? '#000' : s.color;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = fixedWidth || s.w * (0.55 + 0.9 * b.p);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
  paint(c, fixedWidth) {
    this.strokes.forEach((s) => s.pts.forEach((b, i) => this.seg(c, s, s.pts[Math.max(0, i - 1)], b, fixedWidth)));
  }
  redraw() {
    const c = this.ctx;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); c.restore();
    this.paint(c);
  }
  undo() { this.strokes.pop(); this.redraw(); }
  clear() { this.strokes = []; this.redraw(); }
  isEmpty() { return this.strokes.length === 0; }
}
