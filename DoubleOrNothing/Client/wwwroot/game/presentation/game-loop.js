import { audio } from '../engine/audio.js';
import { BODY_LINE_HEIGHT, measure, wrap } from '../engine/font.js';
import { H, W, clamp } from '../engine/gfx.js';
import { Input } from '../engine/input.js';
import { P } from '../engine/palette.js';
import { icon } from './art.js';
import { drawButton } from './button-view.js';
import { money } from './game-catalog.js';
import { Tutorial, seenTutorial } from './overlays.js';
import { MENU_BUTTON, PauseMenu } from './pause-menu.js';
import { EndingScene } from './scenes/ending.js';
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
    pause = new PauseMenu();
    checkpoint = null;
    constructor(g, rules, first, saves){
        this.g = g;
        this.rules = rules;
        this.saves = saves;
        this.scene = first(this);
        this.scene.enter?.();
    }
    go(factory) {
        if (this.transDir !== 0) return;
        this.pause.close();
        this.tut = null;
        this.timers.clear();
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
        this.cursor = 'default';
        const input = this.input;
        if (this.scene.hud && this.transDir === 0 && !this.pause.busy &&
            (input.key('escape') || (input.pressed && input.over(...MENU_BUTTON)))) {
            input.consume();
            if (this.pause.open) {
                audio.back();
                this.pause.close();
            } else {
                this.pause.show(this);
            }
        }
        if (this.pause.open) {
            this.pause.draw(this);
            input.setCursor(this.cursor);
            input.endFrame();
            return;
        }
        this.t += dt;
        this.shownCash += (this.run.cash - this.shownCash) * Math.min(1, dt * 6);
        if (Math.abs(this.run.cash - this.shownCash) < 1) this.shownCash = this.run.cash;
        if (this.tut && this.transDir === 0) {
            this.tut.update(dt, this);
            if (this.tut.done) this.tut = null;
            this.input.consume();
        }
        if (this.transDir === 0) {
            for (const timer of [...this.timers]) {
                timer.remaining -= dt;
                if (timer.remaining <= 0) {
                    this.timers.delete(timer);
                    timer.action();
                }
                if (this.transDir !== 0) break;
            }
            if (this.transDir === 0) this.scene.update(dt);
        }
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
        this.input.setCursor(this.cursor);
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
        const lines = wrap(c.text, 176);
        const w = Math.max(...lines.map((line)=>measure(line))) + 10;
        const h = lines.length * BODY_LINE_HEIGHT + 7;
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
            lines.forEach((line, i)=>g.text(line, x + 5, y + 4 + i * BODY_LINE_HEIGHT, i === 0 ? P.amber4 : P.bone));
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
        const candlesPerRow = 6;
        for (let i = 0; i < r.handsPerNight; i++) {
            const x = 70 + (i % candlesPerRow) * 6;
            const y = 1 + Math.floor(i / candlesPerRow) * 7;
            const lit = i < r.hands;
            g.rect(x, y + 2, 3, 4, lit ? P.bone : P.ink3);
            if (lit) {
                const fl = Math.sin(this.t * 9 + i) > 0 ? P.amber3 : P.amber4;
                g.px(x + 1, y, fl);
                g.px(x + 1, y + 1, P.red3);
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
        g.text(r.night >= r.maxNights ? 'Due' : 'Vig', 311, 4, P.fog);
        g.text(money(vig), 327, 4, r.cash >= vig ? P.green4 : P.red4);
        const musicHot = this.hot(W - 28, 0, 14, 14, 'music');
        g.alpha(audio.musicOn ? 1 : 0.3, ()=>g.sprite(icon('note'), W - 25, 3 - (musicHot ? 1 : 0)));
        if (musicHot && this.input.pressed && !this.tut) {
            this.input.consume();
            audio.toggleMusic();
            this.say(audio.musicOn ? 'Music on' : 'Music off');
        }
        this.tip('hud-night', 0, 0, 66, 14, `Night ${r.night} of ${r.maxNights}. Every dawn Mr. Vane collects his vig. A new table opens each night.`);
        this.tip('hud-hands', 66, 0, 44, 14, `Hands left tonight: ${r.hands}. Every round burns a candle. When they are out, the tables close.`);
        this.tip('hud-cash', 112, 0, 84, 14, 'Cash in your pocket. This is what you bet with. Win streaks boost your profit up to 1.5x.');
        this.tip('hud-debt', 206, 0, 104, 14, 'What you owe the syndicate. Your first profit at each table each night earns a credit toward the debt.');
        this.tip('hud-vig', 311, 0, W - 28 - 311, 14, r.night >= r.maxNights ? 'Final night. At dawn the whole debt is due.' : 'Dawn vig: the interest Vane takes at sunrise. Paying debt early shrinks it.');
        this.tip('hud-music', W - 28, 0, 14, 14, 'Toggle the music. You can also press M.');
        const menuHot = this.hot(...MENU_BUTTON, 'menu', 'Pause menu. You can also press Esc.');
        for (const y of [4, 7, 10]) g.rect(W - 11, y, 8, 1, menuHot ? P.amber4 : P.pale);
    }
    button(id, x, y, w, h, label, o = {}) {
        const inp = this.input;
        const hover = !o.disabled && (!this.tut || this.pause.open) && inp.over(x, y, w, h);
        if (hover) {
            this.cursor = 'pointer';
            this.hoverSeen = true;
            if (this.hoverId !== id) {
                this.hoverId = id;
                audio.hover();
            }
        }
        const shortened = drawButton(this.g, x, y, w, h, label, { ...o, hover, pressed: hover && inp.down, t: this.t });
        if (o.tip || shortened) this.tip(id, x, y, w, h, shortened ? label : o.tip);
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
        const night = this.run.night;
        const value = this.rules.change(action, id, amount, note);
        if (action === 'nextNight' && this.run.night > night) this.captureCheckpoint();
        return value;
    }
    settle(id, profit, note) {
        const previousDebt = this.run.debt;
        const net = this.change('settle', id, profit, note);
        const credit = previousDebt - this.run.debt;
        if (credit > 0) {
            this.say(`${money(credit)} off your debt`);
            if (this.run.ending === 'free') this.go(()=>new EndingScene(this));
        }
        return net;
    }
    after(delay, action) {
        this.timers.add({ remaining: delay / 1000, action });
    }
    dispose() {
        this.timers.clear();
        this.pause.close();
    }
    newRun() {
        this.change('start');
        this.shownCash = this.run.cash;
        this.captureCheckpoint();
    }
    captureCheckpoint() {
        this.checkpoint = this.rules.captureCheckpoint();
        void this.saves.save(this.checkpoint);
    }
    restoreCheckpoint(snapshot) {
        if (!snapshot || !this.rules.restoreCheckpoint(snapshot)) {
            this.say('Checkpoint could not be loaded.');
            return false;
        }
        this.checkpoint = snapshot;
        this.shownCash = this.run.cash;
        return true;
    }
}
