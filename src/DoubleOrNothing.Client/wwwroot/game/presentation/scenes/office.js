import { audio } from '../../engine/audio.js';
import { W, clamp, ease } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
import { Office } from '../backdrops.js';
import { BAR_Y, barBase } from '../bet-controls.js';
import { Dialogue } from '../overlays.js';
import { money } from '../game-catalog.js';
import { EndingScene } from './ending.js';
import { FloorScene } from './floor.js';
export class OfficeScene {
    game;
    mode;
    hud = true;
    t = 0;
    office;
    dlg;
    extra = 0;
    stampT = -1;
    stampText = '';
    after = null;
    constructor(game, mode){
        this.game = game;
        this.mode = mode;
        this.office = new Office(mode === 'dawn');
        this.dlg = new Dialogue([
            {
                who: 'vane',
                text: this.opening()
            }
        ]);
    }
    enter() {
        audio.music('office');
        audio.rain(this.mode === 'dawn' ? 0 : 0.5, true);
    }
    opening() {
        const r = this.game.run;
        const vig = r.vigDue;
        if (this.mode === 'visit') {
            if (r.cash >= r.debt) return `WELL, WELL. THAT LOOKS LIKE ${money(r.debt)} IN YOUR POCKET. CARE TO MAKE AN OLD MAN HAPPY?`;
            return `BACK SO SOON? YOU STILL HAVE ${r.hands} HANDS. PAY SOME PRINCIPAL NOW AND MY VIG SHRINKS. OR WALK OUT AND PLAY.`;
        }
        if (r.night >= r.maxNights) {
            return r.cash >= r.debt ? 'FIFTH DAWN. YOU ACTUALLY DID IT. PUT IT ON THE DESK.' : `FIFTH DAWN. I NEED ${money(r.debt)}. YOU HAVE ${money(r.cash)}. DO THE ARITHMETIC.`;
        }
        if (r.cash >= vig) return `SUN'S UP. MY VIG IS ${money(vig)}. ANYTHING EXTRA YOU GIVE ME COMES OFF THE PRINCIPAL.`;
        return `SUN'S UP, AND YOU ARE ${money(vig - r.cash)} SHORT. THAT IS A PROBLEM FOR ONE OF US.`;
    }
    toDawn() {
        this.mode = 'dawn';
        this.office.setDawn(true);
        this.extra = 0;
        audio.rain(0, true);
        audio.whoosh();
        this.game.flash(P.amber3, 0.15);
        this.dlg = new Dialogue([
            {
                who: 'vane',
                text: this.opening()
            }
        ]);
    }
    stamp(text, then) {
        this.stampT = 0;
        this.stampText = text;
        this.after = then;
        this.game.after(120, ()=>{
            audio.stamp();
            this.game.shake(4, 0.25);
        });
    }
    update(dt) {
        this.t += dt;
        this.office.update(dt);
        if (this.stampT >= 0) {
            this.stampT += dt;
            if (this.stampT > 1.4 && this.after) {
                const fn = this.after;
                this.after = null;
                fn();
            }
            return;
        }
        if (!this.dlg.done) this.dlg.update(dt, this.game);
        else if (this.game.input.key('escape') && this.mode === 'visit') this.back();
    }
    back() {
        audio.door();
        this.game.go(()=>new FloorScene(this.game, false, 'door'));
    }
    payPrincipal(n) {
        const pay = this.game.change('payPrincipal', null, n);
        if (pay <= 0) return;
        audio.coins(6);
        this.game.float(`-${money(pay)} DEBT`, 312, 60, P.green4);
        if (this.game.run.ending === 'free') this.win();
    }
    win() {
        this.stamp('PAID IN FULL', ()=>this.game.go(()=>new EndingScene(this.game)));
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        const angry = this.mode === 'dawn' && r.cash < r.vigDue;
        this.office.draw(g, t, angry ? 'angry' : 'calm');
        if (angry) g.alpha(0.12 + Math.sin(t * 3) * 0.04, ()=>g.rect(0, 15, W, 200, P.red1));
        this.drawLedger(g);
        if (!this.dlg.done) {
            this.dlg.draw(g, t);
        } else if (this.stampT < 0) {
            barBase(g);
            if (this.mode === 'visit') this.visitControls();
            else this.dawnControls();
        }
        if (this.stampT >= 0) {
            const k = ease.outBack(clamp(this.stampT * 5, 0, 1));
            const s = 3 - k * 2;
            g.alpha(clamp(this.stampT * 6, 0, 1), ()=>{
                const w = this.stampText.length * 5 * 2 + 20;
                const x = W / 2 - w * s / 2;
                const y = 86 - 20 * s / 2;
                g.rect(x, y, w * s, 20 * s, P.red2);
                g.rect(x + 2 * s, y + 2 * s, w * s - 4 * s, 20 * s - 4 * s, P.paper);
                g.text(this.stampText, W / 2, y + 4 * s, P.red2, {
                    align: 'center',
                    scale: Math.max(2, Math.round(2 * s))
                });
            });
        }
    }
    drawLedger(g) {
        const r = this.game.run;
        const x = 258;
        const y = 22;
        const w = 120;
        g.rect(x + 2, y + 2, w, 108, P.ink0);
        g.rect(x, y, w, 108, P.paper);
        g.rect(x, y, w, 2, P.bone);
        for(let ly = y + 22; ly < y + 104; ly += 10)g.rect(x + 4, ly + 8, w - 8, 1, P.paperDim);
        g.text(this.mode === 'dawn' ? `NIGHT ${r.night} · DAWN` : `NIGHT ${r.night} · ACCOUNT`, x + w / 2, y + 6, P.red1, {
            align: 'center'
        });
        g.rect(x + 6, y + 15, w - 12, 1, P.red2);
        const row = (i, label, val, c = P.ink1)=>{
            g.text(label, x + 6, y + 22 + i * 10, P.wood2);
            g.text(val, x + w - 6, y + 22 + i * 10, c, {
                align: 'right'
            });
        };
        const vig = r.vigDue;
        row(0, 'CASH', money(r.cash), P.green2);
        row(1, 'DEBT', money(r.debt), P.red2);
        if (this.mode === 'dawn') {
            row(2, r.night >= r.maxNights ? 'DUE NOW' : 'VIG DUE', money(vig), P.red2);
            if (r.night < r.maxNights) {
                row(3, 'EXTRA PAID', money(this.extra), P.green2);
                const left = r.cash - vig - this.extra;
                row(4, 'YOU KEEP', left >= 0 ? money(left) : '---', left >= 0 ? P.ink1 : P.red2);
                row(5, 'DEBT AFTER', money(r.debt - this.extra), P.red2);
                row(6, 'NEXT VIG', r.night + 1 >= r.maxNights ? 'ALL OF IT' : money(this.game.rules.vigFor(r.night + 1, r.debt - this.extra)), P.wood2);
            }
        } else {
            row(2, 'TONIGHT VIG', money(vig), P.red2);
            row(3, 'HANDS LEFT', String(r.hands));
            row(4, 'NIGHTS LEFT', String(r.maxNights - r.night));
        }
        const paid = 1 - r.debt / r.startDebt;
        g.rect(x + 6, y + 98, w - 12, 4, P.paperDim);
        g.rect(x + 6, y + 98, Math.round((w - 12) * paid), 4, P.red2);
    }
    visitControls() {
        const game = this.game;
        const r = game.run;
        const y = BAR_Y + 4;
        if (r.cash >= r.debt) {
            if (game.button('payall', 8, y, 200, 30, `PAY IT ALL · ${money(r.debt)}`, {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                pulse: true
            })) {
                this.payPrincipal(r.debt);
            }
        } else {
            if (game.button('pay100', 8, y, 50, 13, '$100', {
                key: '1',
                tone: 'green',
                disabled: r.cash < 100
            })) this.payPrincipal(100);
            if (game.button('pay500', 64, y, 50, 13, '$500', {
                key: '2',
                tone: 'green',
                disabled: r.cash < 500
            })) this.payPrincipal(500);
            if (game.button('payc', 120, y, 74, 13, 'ALL CASH', {
                key: '3',
                tone: 'green',
                disabled: r.cash <= 0
            })) this.payPrincipal(r.cash);
            game.g.text('PAY TOWARD PRINCIPAL', 8, y + 19, P.slate);
        }
        if (game.button('endn', 214, y, 84, 30, 'END NIGHT', {
            key: 'n',
            tone: 'red'
        })) this.toDawn();
        if (game.button('back', 304, y, 74, 30, 'FLOOR', {
            key: 'escape',
            cap: 'ESC'
        })) this.back();
    }
    dawnControls() {
        const game = this.game;
        const r = game.run;
        const y = BAR_Y + 4;
        const vig = r.vigDue;
        const final = r.night >= r.maxNights;
        if (r.cash >= vig) {
            if (!final && r.debt > vig) {
                const room = Math.min(r.cash - vig, r.debt);
                if (game.button('minus', 8, y, 24, 30, '-', {
                    key: 'arrowleft',
                    cap: '←',
                    disabled: this.extra <= 0
                })) {
                    this.extra = Math.max(0, this.extra - 50);
                    audio.chip(0.9);
                }
                game.g.text('EXTRA', 54, y + 6, P.slate, {
                    align: 'center'
                });
                game.g.text(money(this.extra), 54, y + 17, P.green4, {
                    align: 'center'
                });
                if (game.button('plus', 76, y, 24, 30, '+', {
                    key: 'arrowright',
                    cap: '→',
                    disabled: this.extra >= room
                })) {
                    this.extra = Math.min(room, this.extra + 50);
                    audio.chip(1.1);
                }
                if (game.button('max', 106, y, 40, 30, 'MAX', {
                    key: 'x',
                    disabled: this.extra >= room
                })) {
                    this.extra = room;
                    audio.chip(1.2);
                }
            }
            const label = final ? `SETTLE ${money(r.debt)} & WALK FREE` : `PAY ${money(vig + this.extra)} & SLEEP`;
            if (game.button('pay', 152, y, 226, 30, label, {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                pulse: true
            })) {
                if (!game.change('payDawn', null, this.extra)) return;
                if (game.run.ending === 'free') return this.win();
                audio.coins(8);
                this.stamp('VIG RECEIVED', ()=>{
                    game.change('nextNight');
                    game.go(()=>new FloorScene(game, true));
                });
            }
        } else {
            const left = r.heirlooms.filter((h)=>!h.pawned);
            if (left.length && !final) {
                if (game.button('give', 8, y, 220, 30, `HAND OVER ${left[0].name}`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'green'
                })) {
                    const h = left[0];
                    game.change('dawnPawn', h.id);
                    audio.stamp();
                    game.say(`VANE POCKETS THE ${h.name}. +${money(h.value)}`);
                }
            }
            if (game.button('cant', left.length && !final ? 234 : 8, y, left.length && !final ? 144 : 370, 30, "I CAN'T PAY", {
                key: 'escape',
                cap: 'ESC',
                tone: 'red'
            })) {
                game.change('end', final ? 'deadline' : 'missed');
                audio.lose();
                game.go(()=>new EndingScene(game));
            }
        }
    }
}
