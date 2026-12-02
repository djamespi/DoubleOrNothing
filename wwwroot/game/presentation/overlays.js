import { audio } from '../engine/audio.js';
import { measure, wrap } from '../engine/font.js';
import { H, W, clamp } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { portrait } from './art.js';

export function seenTutorial(id) {
    try {
        return localStorage.getItem(`redledger.tut.${id}`) === '1';
    } catch  {
        return false;
    }
}
function markTutorial(id) {
    try {
        localStorage.setItem(`redledger.tut.${id}`, '1');
    } catch  {}
}
export class Tutorial {
    id;
    who;
    steps;
    i = 0;
    t = 0;
    done = false;
    constructor(id, who, steps){
        this.id = id;
        this.who = who;
        this.steps = steps;
    }
    update(dt, game) {
        this.t += dt;
        const inp = game.input;
        if (this.t < 0.35) return;
        if (inp.key('escape')) {
            this.finish();
            audio.back();
            return;
        }
        if (inp.pressed || inp.key(' ', 'enter', 'e')) {
            audio.select();
            if (this.i + 1 < this.steps.length) {
                this.i++;
                this.t = 0.35;
            } else this.finish();
        }
    }
    finish() {
        this.done = true;
        markTutorial(this.id);
    }
    draw(g, game) {
        const s = this.steps[this.i];
        const k = clamp(this.t * 5, 0, 1);
        g.alpha(0.72 * k, ()=>{
            if (s.rect) {
                const [x, y, w, h] = s.rect;
                g.rect(0, 0, W, y, P.ink0);
                g.rect(0, y + h, W, H - y - h, P.ink0);
                g.rect(0, y, x, h, P.ink0);
                g.rect(x + w, y, W - x - w, h, P.ink0);
            } else g.rect(0, 0, W, H, P.ink0);
        });
        if (s.rect) {
            const [x, y, w, h] = s.rect;
            const pulse = Math.sin(game.t * 6) > 0 ? P.amber4 : P.amber2;
            g.frame(x - 2, y - 2, w + 4, h + 4, pulse);
        }
        const low = s.rect ? s.rect[1] + s.rect[3] / 2 > H / 2 : true;
        const pw = 300;
        const ph = 56;
        const px = Math.round(W / 2 - pw / 2);
        const py = low && s.rect ? 22 : H - ph - 8;
        g.alpha(k, ()=>{
            g.rect(px + 2, py + 2, pw, ph, P.ink0);
            g.panel(px, py, pw, ph, P.ink1, P.amber2, P.ink3);
            let tx = px + 8;
            if (this.who) {
                g.sprite(portrait(this.who, game.t), px + 4, py + 4);
                tx = px + 58;
            }
            g.text(s.title, tx, py + 6, P.amber3);
            wrap(s.text, pw - (tx - px) - 8, 'sm').slice(0, 5).forEach((l, i)=>g.text(l, tx, py + 17 + i * 7, P.bone, {
                    size: 'sm'
                }));
            g.text(`${this.i + 1}/${this.steps.length}`, px + pw - 6, py + 6, P.slate, {
                align: 'right',
                size: 'sm'
            });
            const hint = this.i + 1 < this.steps.length ? 'CLICK · NEXT    ESC · SKIP' : 'CLICK · GOT IT';
            if (Math.sin(game.t * 5) > -0.4) g.text(hint, px + pw - 6, py + ph - 9, P.amber4, {
                align: 'right',
                size: 'sm'
            });
        });
    }
}
const NAMES = {
    vane: 'MR. VANE',
    you: 'YOU',
    solange: 'MADAME SOLANGE',
    lucky: 'LUCKY',
    sal: 'SAL',
    isaac: 'ISAAC',
    pearl: 'PEARL',
    otto: 'OTTO',
    roux: 'ROUX'
};
const VOICE = {
    vane: 150,
    you: 260,
    solange: 520,
    lucky: 330,
    sal: 210,
    isaac: 400,
    pearl: 600,
    otto: 280,
    roux: 360
};
export class Dialogue {
    lines;
    i = 0;
    shown = 0;
    acc = 0;
    done = false;
    constructor(lines){
        this.lines = lines;
    }
    get line() {
        return this.lines[this.i];
    }
    get typing() {
        return this.shown < this.line.text.length;
    }
    update(dt, game) {
        if (this.done) return;
        const l = this.line;
        if (this.shown < l.text.length) {
            this.acc += dt * 46;
            while(this.acc >= 1 && this.shown < l.text.length){
                this.acc--;
                this.shown++;
                const ch = l.text[this.shown - 1];
                if (this.shown % 2 === 0 && ch !== ' ') audio.voice(VOICE[l.who ?? 'you'] ?? 300);
                if (ch === '.' || ch === ',' || ch === '?' || ch === '!') this.acc -= 5;
            }
        }
        const adv = game.input.pressed || game.input.key(' ', 'enter', 'e');
        if (adv) {
            game.input.consume();
            if (this.typing) this.shown = l.text.length;
            else if (this.i + 1 < this.lines.length) {
                this.i++;
                this.shown = 0;
                audio.select();
            } else {
                this.done = true;
                audio.select();
            }
        }
    }
    draw(g, t, y = H - 52) {
        if (this.done) return;
        const l = this.line;
        const hasP = !!l.who && l.who !== 'you';
        const x = 8;
        const w = W - 16;
        g.panel(x, y, w, 46, P.ink0, P.ink3, P.ink2);
        let tx = x + 10;
        if (hasP) {
            g.ctx.save();
            g.ctx.beginPath();
            g.ctx.rect(x + 3, y + 2, 48, 42);
            g.ctx.clip();
            g.sprite(portrait(l.who, t), x + 3, y + 1);
            g.ctx.restore();
            tx = x + 58;
        }
        if (l.who) {
            g.text(NAMES[l.who], tx, y + 5, l.who === 'you' ? P.pale : P.amber3);
        }
        const lines = wrap(l.text.slice(0, this.shown), w - (tx - x) - 14, 'sm');
        lines.slice(0, 4).forEach((ln, i)=>g.text(ln, tx, y + (l.who ? 16 : 9) + i * 7, P.bone, {
                size: 'sm'
            }));
        if (!this.typing && Math.sin(t * 8) > -0.3) {
            g.text('↓', x + w - 10, y + 37, P.amber3, {
                size: 'sm'
            });
        }
    }
}
export function bubble(g, x, y, text, maxW = 140, c = P.bone) {
    const lines = wrap(text, maxW, 'sm');
    const w = Math.max(...lines.map((l)=>measure(l, 1, 'sm'))) + 10;
    const h = lines.length * 7 + 6;
    const bx = Math.round(clamp(x - w / 2, 4, W - w - 4));
    const by = Math.round(y - h - 4);
    g.panel(bx, by, w, h, P.bone, P.bone, P.bone);
    g.rect(Math.round(clamp(x, bx + 4, bx + w - 6)), by + h, 3, 2, P.bone);
    g.px(Math.round(clamp(x, bx + 4, bx + w - 6)) + 1, by + h + 2, P.bone);
    lines.forEach((l, i)=>g.text(l, bx + 5, by + 4 + i * 7, c === P.bone ? P.ink1 : c, {
            size: 'sm'
        }));
}
export function banner(g, t, title, sub, color) {
    const k = clamp(t * 5, 0, 1);
    const w = Math.max(measure(title, 2), measure(sub)) + 30;
    const h = 34;
    const x = W / 2 - w / 2;
    const y = 78 + Math.round((1 - k) * -10);
    g.alpha(k, ()=>{
        g.rect(0, y - 2, W, h + 4, P.ink0);
        g.dither(0, y - 6, W, 4, P.ink0, 8);
        g.dither(0, y + h + 2, W, 4, P.ink0, 8);
        g.rect(x, y, w, 1, color);
        g.rect(x, y + h - 1, w, 1, color);
        g.text(title, W / 2, y + 6, color, {
            scale: 2,
            align: 'center',
            shadow: P.ink2
        });
        g.text(sub, W / 2, y + 23, P.bone, {
            align: 'center'
        });
    });
}
