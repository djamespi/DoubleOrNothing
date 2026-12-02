import { audio } from '../engine/audio.js';
import { OVERLAY_FONT_SIZE, OVERLAY_LINE_HEIGHT, measure, wrap } from '../engine/font.js';
import { H, W, clamp } from '../engine/gfx.js';
import { Input } from '../engine/input.js';
import { P } from '../engine/palette.js';
import { icon } from './art.js';
import { money } from './game-catalog.js';
import { Tutorial, seenTutorial } from './overlays.js';
const TONES = {
    gold: {
        body: P.amber2,
        hi: P.amber3,
        lo: P.amber0,
        text: P.ink0
    },
    red: {
        body: P.red2,
        hi: P.red3,
        lo: P.red0,
        text: P.bone
    },
    green: {
        body: P.green2,
        hi: P.green3,
        lo: P.green0,
        text: P.bone
    },
    dark: {
        body: P.ink2,
        hi: P.ink3,
        lo: P.ink0,
        text: P.pale
    }
};
export class Game {
    g;
    input = new Input();
    rules;
    timers = new Set();
    get run() {
        return this.rules.run;
    }
    scene;
    t = 0;
    pending = null;
    trans = 0;
    transDir = 0;
    shakeT = 0;
    shakeAmp = 0;
    flashT = 0;
    flashC = P.bone;
    particles = [];
    floaters = [];
    toast = null;
    hoverId = null;
    hoverSeen = false;
    cursor = 'default';
    shownCash = 250;
    tipCand = null;
    tipId = null;
    tipT = 0;
    tipMx = 0;
    tipMy = 0;
    tut = null;
    constructor(g, rules, first){
        this.g = g;
        this.rules = rules;
        this.scene = first(this);
        this.scene.enter?.();
    }
    go(factory) {
        if (this.transDir !== 0) return;
        this.pending = factory;
        this.transDir = 1;
        audio.whoosh();
    }
    shake(amp = 3, t = 0.3) {
        this.shakeAmp = amp;
        this.shakeT = t;
    }
    flash(c = P.bone, t = 0.15) {
        this.flashC = c;
        this.flashT = t;
    }
    say(text) {
        this.toast = {
            text,
            t: 2.6
        };
    }
    float(text, x, y, c) {
        this.floaters.push({
            text,
            x,
            y,
            c,
            t: 0
        });
    }
    burst(x, y, n, colors, speed = 2.2, grav = 0.12) {
        for(let i = 0; i < n; i++){
            const a = Math.random() * Math.PI * 2;
            const s = speed * (0.4 + Math.random());
            this.particles.push({
                x,
                y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s - speed * 0.8,
                life: 0,
                max: 40 + Math.random() * 40,
                c: colors[Math.floor(Math.random() * colors.length)],
                size: Math.random() < 0.3 ? 2 : 1,
                grav
            });
        }
    }
    coinBurst(x, y, n = 30) {
        this.burst(x, y, n, [
            P.amber3,
            P.amber4,
            P.amber2,
            P.bone
        ], 2.6);
    }
    frame(dt) {
        this.t += dt;
        this.cursor = 'default';
        this.shownCash += (this.run.cash - this.shownCash) * Math.min(1, dt * 6);
        if (Math.abs(this.run.cash - this.shownCash) < 1) this.shownCash = this.run.cash;
        if (this.tut && this.transDir === 0) {
            this.tut.update(dt, this);
            if (this.tut.done) this.tut = null;
            this.input.consume();
        }
        if (this.transDir === 0) this.scene.update(dt);
        if (this.transDir !== 0) {
            this.trans = clamp(this.trans + this.transDir * dt * 3.2, 0, 1);
            if (this.transDir === 1 && this.trans >= 1) {
                this.scene = this.pending();
                this.pending = null;
                this.particles = [];
                this.floaters = [];
                this.scene.enter?.();
                this.transDir = -1;
            } else if (this.transDir === -1 && this.trans <= 0) this.transDir = 0;
        }
        this.input.setCursor(this.cursor);
        if (!this.hoverSeen) this.hoverId = null;
        this.hoverSeen = false;
        if (this.input.key('m')) {
            audio.toggleMusic();
            this.say(audio.musicOn ? 'Music on' : 'Music off');
        }
        this.shakeT = Math.max(0, this.shakeT - dt);
        this.flashT = Math.max(0, this.flashT - dt);
        const g = this.g;
        const ctx = g.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const sx = this.shakeT > 0 ? Math.round((Math.random() - 0.5) * 2 * this.shakeAmp) : 0;
        const sy = this.shakeT > 0 ? Math.round((Math.random() - 0.5) * 2 * this.shakeAmp) : 0;
        ctx.setTransform(1, 0, 0, 1, sx, sy);
        g.rect(-8, -8, W + 16, H + 16, P.ink0);
        this.scene.draw(g);
        for(let i = this.particles.length - 1; i >= 0; i--){
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.grav;
            p.vx *= 0.98;
            p.life++;
            if (p.life > p.max) {
                this.particles.splice(i, 1);
                continue;
            }
            const blink = p.max - p.life < 10 && p.life % 2 === 0;
            if (!blink) g.rect(p.x, p.y, p.size, p.size, p.c);
        }
        for(let i = this.floaters.length - 1; i >= 0; i--){
            const f = this.floaters[i];
            f.t += dt;
            if (f.t > 1.4) {
                this.floaters.splice(i, 1);
                continue;
            }
            const y = f.y - Math.min(1, f.t * 3) * 10 - f.t * 6;
            g.text(f.text, f.x, y, f.c, {
                align: 'center',
                outline: P.ink0
            });
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (this.scene.hud) this.drawHud(g);
        if (this.tut && this.transDir === 0) this.tut.draw(g, this);
        this.drawTip(g, dt);
        if (this.toast) {
            this.toast.t -= dt;
            const a = clamp(this.toast.t * 3, 0, 1);
            const w = measure(this.toast.text) + 14;
            const y = H - 22 + Math.round((1 - a) * 8);
            g.alpha(a, ()=>{
                g.panel(W / 2 - w / 2, y, w, 13, P.ink0, P.amber2, P.amber1);
                g.text(this.toast.text, W / 2, y + 3, P.amber4, {
                    align: 'center'
                });
            });
            if (this.toast.t <= 0) this.toast = null;
        }
        if (this.flashT > 0) g.alpha(this.flashT / 0.15 * 0.6, ()=>g.rect(0, 0, W, H, this.flashC));
        if (this.trans > 0) {
            const lv = this.trans * 17;
            g.dither(0, 0, W, H, P.ink0, lv);
            if (this.trans > 0.95) g.rect(0, 0, W, H, P.ink0);
        }
        this.input.endFrame();
    }
    tip(id, x, y, w, h, text) {
        if (this.tut) return false;
        const over = this.input.over(x, y, w, h);
        if (over) this.tipCand = {
            id,
            text
        };
        return over;
    }
    drawTip(g, dt) {
        const c = this.tipCand;
        this.tipCand = null;
        const moved = Math.hypot(this.input.mx - this.tipMx, this.input.my - this.tipMy) > 6;
        if (!c || c.id !== this.tipId || this.input.down) {
            this.tipId = c?.id ?? null;
            this.tipT = 0;
            this.tipMx = this.input.mx;
            this.tipMy = this.input.my;
            return;
        }
        if (moved) {
            this.tipMx = this.input.mx;
            this.tipMy = this.input.my;
        }
        this.tipT += dt;
        if (this.tipT < 0.9) return;
        const lines = wrap(c.text, 176, OVERLAY_FONT_SIZE);
        const w = Math.max(...lines.map((line)=>measure(line, 1, OVERLAY_FONT_SIZE))) + 10;
        const h = lines.length * OVERLAY_LINE_HEIGHT + 7;
        let x = Math.round(this.input.mx + 8);
        let y = Math.round(this.input.my + 10);
        if (x + w > W - 2) x = Math.round(this.input.mx - w - 4);
        if (y + h > H - 2) y = Math.round(this.input.my - h - 6);
        x = clamp(x, 2, W - w - 2);
        y = clamp(y, 2, H - h - 2);
        const a = clamp((this.tipT - 0.9) * 6, 0, 1);
        g.alpha(a, ()=>{
            g.rect(x + 2, y + 2, w, h, P.ink0);
            g.panel(x, y, w, h, P.ink0, P.amber2, P.amber1);
            lines.forEach((line, i)=>g.text(line, x + 5, y + 4 + i * OVERLAY_LINE_HEIGHT, i === 0 ? P.amber4 : P.bone, {
                size: OVERLAY_FONT_SIZE
            }));
        });
    }
    tutorial(id, who, steps) {
        if (seenTutorial(id)) return;
        this.tut = new Tutorial(id, who, steps);
    }
    drawHud(g) {
        const r = this.run;
        g.rect(0, 0, W, 14, P.ink0);
        g.rect(0, 14, W, 1, P.ink2);
        g.sprite(icon('moon'), 5, 3);
        g.text(`Night ${r.night}/${r.maxNights}`, 17, 4, P.pale);
        for(let i = 0; i < r.handsPerNight; i++){
            const x = 70 + i * 6;
            const lit = i < r.hands;
            g.rect(x, 6, 3, 5, lit ? P.bone : P.ink3);
            if (lit) {
                const fl = Math.sin(this.t * 9 + i) > 0 ? P.amber3 : P.amber4;
                g.px(x + 1, 4, fl);
                g.px(x + 1, 5, P.red3);
            }
        }
        g.sprite(icon('coin'), 116, 3);
        g.text(money(this.shownCash), 128, 4, P.amber4);
        if (r.streak >= 2) {
            const x = 128 + measure(money(r.cash)) + 6;
            g.sprite(icon('flame'), x, 2 + Math.round(Math.sin(this.t * 10)));
            g.text(`X${r.streakMultiplier}`, x + 11, 4, P.red4);
        }
        if (r.markerArmed) g.sprite(icon('marker'), 196, 3);
        g.sprite(icon('ledger'), 210, 3);
        g.text(money(r.debt), 222, 4, P.red3);
        const paid = 1 - r.debt / r.startDebt;
        g.rect(264, 6, 44, 3, P.red0);
        g.rect(264, 6, Math.round(44 * paid), 3, P.amber3);
        g.frame(263, 5, 46, 5, P.ink3);
        const vig = r.vigDue;
        g.text(r.night >= r.maxNights ? 'Due' : 'Vig', 314, 4, P.fog);
        g.text(money(vig), 332, 4, r.cash >= vig ? P.green4 : P.red4);
        const musicHot = this.hot(W - 14, 0, 14, 14, 'music');
        g.alpha(audio.musicOn ? 1 : 0.3, ()=>g.sprite(icon('note'), W - 11, 3 - (musicHot ? 1 : 0)));
        if (musicHot && this.input.pressed && !this.tut) {
            this.input.consume();
            audio.toggleMusic();
            this.say(audio.musicOn ? 'Music on' : 'Music off');
        }
        this.tip('hud-night', 0, 0, 66, 14, `Night ${r.night} of ${r.maxNights}. Every dawn Mr. Vane collects his vig. A new table opens each night.`);
        this.tip('hud-hands', 66, 0, 44, 14, `Hands left tonight: ${r.hands}. Every round burns a candle. When they are out, the tables close.`);
        this.tip('hud-cash', 112, 0, 84, 14, 'Cash in your pocket. This is what you bet with. Win streaks boost your profit up to 1.5x.');
        this.tip('hud-debt', 206, 0, 104, 14, 'What you owe the syndicate. The bar fills as you pay it down. Pay it all to go free.');
        this.tip('hud-vig', 312, 0, 56, 14, r.night >= r.maxNights ? 'Final night. At dawn the whole debt is due.' : 'Dawn vig: the interest Vane takes at sunrise. Paying debt early shrinks it.');
        this.tip('hud-music', W - 14, 0, 14, 14, 'Toggle the music. You can also press M.');
    }
    button(id, x, y, w, h, label, o = {}) {
        const g = this.g;
        const inp = this.input;
        const tone = TONES[o.tone ?? 'dark'];
        if (o.tip) this.tip(id, x, y, w, h, o.tip);
        const hover = !o.disabled && !this.tut && inp.over(x, y, w, h);
        if (hover) {
            this.cursor = 'pointer';
            this.hoverSeen = true;
            if (this.hoverId !== id) {
                this.hoverId = id;
                audio.hover();
            }
        }
        const press = hover && inp.down;
        const oy = press ? 1 : 0;
        const body = o.disabled ? P.ink2 : hover ? tone.hi : tone.body;
        const text = o.disabled ? P.slate : tone.text;
        g.rect(x + 1, y + h - 1, w - 2, 2, o.disabled ? P.ink1 : tone.lo);
        g.rect(x + 1, y + oy, w - 2, h - 1, body);
        g.rect(x, y + 1 + oy, w, h - 3, body);
        g.rect(x + 1, y + oy, w - 2, 1, o.disabled ? P.ink3 : hover ? P.bone : tone.hi);
        if (o.pulse && !o.disabled) {
            const a = 0.35 + Math.sin(this.t * 6) * 0.25;
            g.alpha(a, ()=>g.frame(x - 2, y - 2 + oy, w + 4, h + 3, tone.hi));
        }
        const lw = measure(label) + (o.key ? 11 : 0);
        let lx = Math.round(x + w / 2 - lw / 2);
        const ly = Math.round(y + (h - 1) / 2 - 3) + oy;
        if (o.key) {
            const kc = (o.cap ?? (o.key.length > 1 ? o.key.slice(0, 3) : o.key)).toUpperCase();
            const kw = Math.max(7, measure(kc) + 4);
            lx += kw - 7;
            g.rect(lx - (kw - 7), ly - 1, kw, 9, o.disabled ? P.ink1 : P.ink0);
            g.text(kc, lx - (kw - 7) + Math.floor(kw / 2), ly, o.disabled ? P.slate : P.bone, {
                align: 'center'
            });
            lx += 11;
        }
        g.text(label, lx, ly, text);
        if (o.disabled || this.transDir !== 0) return false;
        const clicked = hover && inp.pressed || !!o.key && inp.key(o.key.toLowerCase());
        if (clicked) inp.consume();
        return clicked;
    }
    hot(x, y, w, h, id, tip) {
        if (tip) this.tip(id, x, y, w, h, tip);
        const hover = !this.tut && this.input.over(x, y, w, h);
        if (hover) {
            this.cursor = 'pointer';
            this.hoverSeen = true;
            if (this.hoverId !== id) {
                this.hoverId = id;
                audio.hover();
            }
        }
        return hover;
    }
    change(action, id = null, amount = 0, note = null) {
        return this.rules.change(action, id, amount, note);
    }
    settle(id, profit, note) {
        return this.change('settle', id, profit, note);
    }
    after(delay, action) {
        const timer = window.setTimeout(()=>{
            this.timers.delete(timer);
            action();
        }, delay);
        this.timers.add(timer);
    }
    dispose() {
        this.timers.forEach((timer)=>clearTimeout(timer));
        this.timers.clear();
    }
    newRun() {
        this.change('start');
        this.shownCash = this.run.cash;
    }
}
