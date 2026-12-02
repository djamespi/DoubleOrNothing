import { glyphCanvas, glyphRows, measure } from './font.js';
import { P } from './palette.js';
export const W = 384;
export const H = 216;
export const CLOSEUP_W = 336;
export const CLOSEUP_H = 189;
const BAYER = [
    0,
    8,
    2,
    10,
    12,
    4,
    14,
    6,
    3,
    11,
    1,
    9,
    15,
    7,
    13,
    5
];
export class Gfx {
    ctx;
    patterns = new Map();
    #closeupBuffer;
    constructor(ctx, pixelRatio = 1){
        this.ctx = ctx;
        this.pixelRatio = pixelRatio;
        ctx.imageSmoothingEnabled = false;
    }
    setOrigin(x = 0, y = 0) {
        const ratio = this.pixelRatio;
        this.ctx.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
    }
    closeup(draw, x = (W - CLOSEUP_W) / 2, y = Math.floor((H - CLOSEUP_H) / 2)) {
        if (!this.#closeupBuffer) {
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            this.#closeupBuffer = new Gfx(canvas.getContext('2d'));
        }
        const artwork = this.#closeupBuffer;
        artwork.ctx.clearRect(0, 0, W, H);
        draw(artwork);
        this.ctx.drawImage(artwork.ctx.canvas, x, y, CLOSEUP_W, CLOSEUP_H, 0, 0, W, H);
    }
    rect(x, y, w, h, c) {
        this.ctx.fillStyle = c;
        this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    px(x, y, c) {
        this.ctx.fillStyle = c;
        this.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    frame(x, y, w, h, c) {
        this.rect(x, y, w, 1, c);
        this.rect(x, y + h - 1, w, 1, c);
        this.rect(x, y, 1, h, c);
        this.rect(x + w - 1, y, 1, h, c);
    }
    line(x0, y0, x1, y1, c) {
        x0 = Math.round(x0);
        y0 = Math.round(y0);
        x1 = Math.round(x1);
        y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0);
        const dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        this.ctx.fillStyle = c;
        for(let i = 0; i < 2000; i++){
            this.ctx.fillRect(x0, y0, 1, 1);
            if (x0 === x1 && y0 === y1) break;
            const e2 = 2 * err;
            if (e2 >= dy) {
                err += dy;
                x0 += sx;
            }
            if (e2 <= dx) {
                err += dx;
                y0 += sy;
            }
        }
    }
    dither(x, y, w, h, c, level) {
        const lv = Math.max(0, Math.min(16, Math.round(level)));
        if (lv <= 0) return;
        if (lv >= 16) return this.rect(x, y, w, h, c);
        const key = `${c}|${lv}`;
        let pat = this.patterns.get(key);
        if (!pat) {
            const cv = document.createElement('canvas');
            cv.width = 4;
            cv.height = 4;
            const cx = cv.getContext('2d');
            cx.fillStyle = c;
            for(let i = 0; i < 16; i++)if (BAYER[i] < lv) cx.fillRect(i % 4, Math.floor(i / 4), 1, 1);
            pat = this.ctx.createPattern(cv, 'repeat');
            this.patterns.set(key, pat);
        }
        this.ctx.fillStyle = pat;
        this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    gradient(x, y, w, h, stops, seam = 6) {
        const n = stops.length - 1;
        const band = h / n;
        for(let i = 0; i < n; i++){
            const by = y + i * band;
            this.rect(x, by, w, Math.ceil(band), stops[i]);
        }
        for(let i = 1; i <= n; i++){
            const sy = Math.round(y + i * band - seam);
            const steps = 4;
            for(let s = 0; s < steps; s++){
                this.dither(x, sy + s * seam / steps, w, Math.ceil(seam / steps), stops[i] ?? stops[n], (s + 1) * 16 / (steps + 1));
            }
        }
    }
    alpha(a, fn) {
        const prev = this.ctx.globalAlpha;
        this.ctx.globalAlpha = prev * a;
        fn();
        this.ctx.globalAlpha = prev;
    }
    additive(fn) {
        const prev = this.ctx.globalCompositeOperation;
        this.ctx.globalCompositeOperation = 'lighter';
        fn();
        this.ctx.globalCompositeOperation = prev;
    }
    glow(cx, cy, r, c, a = 0.18, rings = 3) {
        for(let k = 0; k < rings; k++){
            const rr = r * (1 - k / rings);
            this.alpha(a, ()=>this.disc(cx, cy, rr, c));
        }
    }
    disc(cx, cy, r, c) {
        this.ctx.fillStyle = c;
        const ri = Math.ceil(r);
        for(let dy = -ri; dy <= ri; dy++){
            const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
            if (half <= 0 && Math.abs(dy) >= r) continue;
            this.ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
        }
    }
    cone(cx, y, topW, botW, h, c, a = 0.12) {
        this.alpha(a, ()=>{
            this.ctx.fillStyle = c;
            for(let i = 0; i < h; i += 2){
                const w = Math.round(topW + (botW - topW) * i / h);
                this.ctx.fillRect(Math.round(cx - w / 2), Math.round(y + i), w, 2);
            }
        });
    }
    text(str, x, y, c, o = {}) {
        const scale = o.scale ?? 1;
        const size = o.size ?? 'md';
        const w = measure(str, scale, size);
        let sx = x;
        if (o.align === 'center') sx = x - Math.floor(w / 2);
        else if (o.align === 'right') sx = x - w;
        sx = Math.round(sx);
        const sy = Math.round(y);
        if (o.outline) {
            for (const [dx, dy] of [
                [
                    -1,
                    0
                ],
                [
                    1,
                    0
                ],
                [
                    0,
                    -1
                ],
                [
                    0,
                    1
                ],
                [
                    1,
                    1
                ],
                [
                    -1,
                    1
                ],
                [
                    1,
                    -1
                ],
                [
                    -1,
                    -1
                ]
            ])this.rawText(str, sx + dx * scale, sy + dy * scale, o.outline, scale, size);
        }
        if (o.shadow) this.rawText(str, sx + scale, sy + scale, o.shadow, scale, size);
        this.rawText(str, sx, sy, c, scale, size);
        return w;
    }
    rawText(str, x, y, c, scale, size) {
        let cx = x;
        for (const ch of str){
            const g = glyphCanvas(ch, c, size);
            this.ctx.drawImage(g.canvas, cx, y, g.w * scale, g.h * scale);
            cx += (g.w + 1) * scale;
        }
    }
    sprite(img, x, y, flip = false, scale = 1) {
        const w = img.width * scale;
        const h = img.height * scale;
        if (!flip) {
            this.ctx.drawImage(img, Math.round(x), Math.round(y), w, h);
            return;
        }
        this.ctx.save();
        this.ctx.translate(Math.round(x) + w, Math.round(y));
        this.ctx.scale(-1, 1);
        this.ctx.drawImage(img, 0, 0, w, h);
        this.ctx.restore();
    }
    panel(x, y, w, h, body = P.ink1, rim = P.ink3, hi = P.dusk) {
        this.rect(x + 1, y, w - 2, h, body);
        this.rect(x, y + 1, w, h - 2, body);
        this.rect(x + 1, y, w - 2, 1, rim);
        this.rect(x + 1, y + h - 1, w - 2, 1, rim);
        this.rect(x, y + 1, 1, h - 2, rim);
        this.rect(x + w - 1, y + 1, 1, h - 2, rim);
        this.rect(x + 2, y + 1, w - 4, 1, hi);
    }
}
export class PB {
    w;
    h;
    d;
    constructor(w, h){
        this.w = w;
        this.h = h;
        this.d = new Array(w * h).fill(null);
    }
    set(x, y, c) {
        x = Math.round(x);
        y = Math.round(y);
        if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    }
    get(x, y) {
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
        return this.d[y * this.w + x];
    }
    rect(x, y, w, h, c) {
        for(let j = 0; j < h; j++)for(let i = 0; i < w; i++)this.set(x + i, y + j, c);
    }
    circle(cx, cy, r, c) {
        for(let y = 0; y < this.h; y++)for(let x = 0; x < this.w; x++){
            const dx = x + 0.5 - cx;
            const dy = y + 0.5 - cy;
            if (dx * dx + dy * dy <= r * r) this.set(x, y, c);
        }
    }
    rows(fn, c, y0 = 0, y1 = this.h) {
        for(let y = y0; y < y1; y++){
            const span = fn(y);
            if (!span) continue;
            for(let x = Math.round(span[0]); x <= Math.round(span[1]); x++)this.set(x, y, c);
        }
    }
    line(x0, y0, x1, y1, c) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for(let i = 0; i <= n; i++)this.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c);
    }
    glyph(ch, x, y, c, scale = 1) {
        glyphRows(ch).forEach((row, j)=>row.forEach((on, i)=>on && this.rect(x + i * scale, y + j * scale, scale, scale, c)));
    }
    map(fn) {
        for(let y = 0; y < this.h; y++)for(let x = 0; x < this.w; x++){
            const c = this.get(x, y);
            if (c) this.set(x, y, fn(x, y, c));
        }
    }
    outline(c) {
        const add = [];
        for(let y = 0; y < this.h; y++)for(let x = 0; x < this.w; x++){
            if (this.get(x, y)) continue;
            if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([
                x,
                y
            ]);
        }
        add.forEach(([x, y])=>this.set(x, y, c));
        return this;
    }
    canvas() {
        const cv = document.createElement('canvas');
        cv.width = this.w;
        cv.height = this.h;
        const x = cv.getContext('2d');
        for(let i = 0; i < this.d.length; i++){
            const c = this.d[i];
            if (!c) continue;
            x.fillStyle = c;
            x.fillRect(i % this.w, Math.floor(i / this.w), 1, 1);
        }
        return cv;
    }
}
export function offscreen(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(new Gfx(cv.getContext('2d')));
    return cv;
}
export function rng(seed) {
    let s = seed >>> 0;
    return ()=>{
        s = s + 0x6d2b79f5 >>> 0;
        let t = s;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export const ease = {
    outCubic: (t)=>1 - Math.pow(1 - t, 3),
    outBack: (t)=>{
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    inOut: (t)=>t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
};
export const clamp = (v, a, b)=>Math.max(a, Math.min(b, v));
export const lerp = (a, b, t)=>a + (b - a) * t;
