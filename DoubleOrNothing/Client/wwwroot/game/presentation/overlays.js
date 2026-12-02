import { audio } from '../engine/audio.js';
import { BODY_LINE_HEIGHT, measure, wrap } from '../engine/font.js';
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
        const textInset = this.who ? 58 : 8;
        const lines = wrap(s.text, 304 - textInset - 8);
        const count = `${this.i + 1}/${this.steps.length}`;
        const hint = this.i + 1 < this.steps.length ? 'Click · Next    ESC · Skip' : 'Click · Got it';
        const textW = Math.max(measure(s.title) + measure(count, 1, 'sm') + 12, measure(hint), ...lines.map(line=>measure(line)));
        const pw = textInset + textW + 8;
        const ph = Math.max(this.who ? 56 : 0, 29 + lines.length * BODY_LINE_HEIGHT);
        const px = Math.round(W / 2 - pw / 2);
        const py = low && s.rect ? 22 : H - ph - 8;
        g.alpha(k, ()=>{
            g.rect(px + 2, py + 2, pw, ph, P.ink0);
            g.panel(px, py, pw, ph, P.ink1, P.amber2, P.ink3);
            const tx = px + textInset;
            if (this.who) {
                g.sprite(portrait(this.who, game.t), px + 4, py + 4);
            }
            g.text(s.title, tx, py + 6, P.amber3);
            lines.forEach((line, i)=>g.text(line, tx, py + 17 + i * BODY_LINE_HEIGHT, P.bone));
            g.text(count, px + pw - 6, py + 6, P.slate, {
                align: 'right',
                size: 'sm'
            });
            if (Math.sin(game.t * 5) > -0.4) g.text(hint, px + pw - 6, py + ph - 11, P.amber4, {
                align: 'right'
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
    draw(g, t, y) {
        if (this.done) return;
        const l = this.line;
        const hasP = !!l.who && l.who !== 'you';
        const textInset = hasP ? 58 : 10;
        const textTop = l.who ? 16 : 9;
        const speaker = l.who ? NAMES[l.who] : '';
        const lines = wrap(l.text, 330 - textInset - 14);
        const textW = Math.max(measure(speaker), ...lines.map(line=>measure(line)));
        const w = Math.max(116, textInset + textW + 14);
        const x = Math.floor((W - w) / 2);
        const tx = x + textInset;
        const h = Math.max(hasP ? 46 : 0, textTop + lines.length * BODY_LINE_HEIGHT + 5);
        const py = y ?? H - h - 6;
        g.panel(x, py, w, h, P.ink0, P.ink3, P.ink2);
        if (hasP) {
            g.ctx.save();
            g.ctx.beginPath();
            g.ctx.rect(x + 3, py + 2, 48, 42);
            g.ctx.clip();
            g.sprite(portrait(l.who, t), x + 3, py + 1);
            g.ctx.restore();
        }
        if (l.who) {
            g.text(speaker, tx, py + 5, l.who === 'you' ? P.pale : P.amber3);
        }
        let remaining = this.shown;
        for (const [i, line] of lines.entries()) {
            if (remaining <= 0) break;
            g.text(line.slice(0, remaining), tx, py + textTop + i * BODY_LINE_HEIGHT, P.bone);
            remaining -= line.length + 1;
        }
        if (!this.typing && Math.sin(t * 8) > -0.3) {
            g.text('↓', x + w - 10, py + h - 9, P.amber3, {
                size: 'sm'
            });
        }
    }
}
export function bubble(g, x, y, text, maxW = 140, c = P.bone) {
    const lines = wrap(text, maxW);
    const w = Math.max(...lines.map((line)=>measure(line))) + 10;
    const h = lines.length * BODY_LINE_HEIGHT + 6;
    const bx = Math.round(clamp(x - w / 2, 4, W - w - 4));
    const by = Math.round(Math.max(16, y - h - 4));
    g.panel(bx, by, w, h, P.bone, P.bone, P.bone);
    g.rect(Math.round(clamp(x, bx + 4, bx + w - 6)), by + h, 3, 2, P.bone);
    g.px(Math.round(clamp(x, bx + 4, bx + w - 6)) + 1, by + h + 2, P.bone);
    lines.forEach((line, i)=>g.text(line, bx + 5, by + 4 + i * BODY_LINE_HEIGHT, c === P.bone ? P.ink1 : c));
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
