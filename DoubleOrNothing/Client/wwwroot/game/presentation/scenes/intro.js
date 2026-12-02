import { audio } from '../../engine/audio.js';
import { H, W, clamp, ease, lerp } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
import { drawPerson } from '../art.js';
import { Office, Rain, Street, drawWalker } from '../backdrops.js';
import { Dialogue } from '../overlays.js';
import { money } from '../game-catalog.js';
import { FloorBackdrop, WORLD_W } from '../floor-backdrop.js';
import { FloorScene } from './floor.js';
const SHOTS = [
    {
        shot: 'apartment',
        card: 'ONE YEAR AGO',
        lines: [
            {
                who: null,
                text: 'It started with one loan. Just enough to cover the rent and keep the lights on.'
            },
            {
                who: null,
                text: 'Then one more, to pay back the first. Then the interest started eating the interest.'
            }
        ]
    },
    {
        shot: 'drown',
        lines: [
            {
                who: null,
                text: 'Every month the number grew. Five hundred. Twelve hundred. Three thousand.'
            },
            {
                who: null,
                text: 'By winter I owed the syndicate five thousand dollars. I was drowning. Nobody throws a rope in this town.'
            }
        ]
    },
    {
        shot: 'grab',
        card: 'TONIGHT · 11:42 PM',
        top: true,
        lines: [
            {
                who: null,
                text: "Tonight, Vane's boys found me on 4th Street. The rain had not stopped in nine days."
            },
            {
                who: null,
                text: 'They did not ask. They just walked me down the stairs.'
            }
        ]
    },
    {
        shot: 'office',
        lines: [
            {
                who: 'vane',
                text: 'Sit down. Relax. Dead men do not pay interest, so tonight you are safe.'
            },
            {
                who: 'vane',
                text: 'Five thousand dollars. I am a reasonable man, so I am going to give you a chance.'
            },
            {
                who: 'vane',
                text: "Here's two hundred fifty. Six hands a night at my tables. My vig comes due every dawn."
            },
            {
                who: 'vane',
                text: 'Clear the whole debt by the fifth sunrise... or you deal cards for me until you die.'
            }
        ]
    },
    {
        shot: 'note',
        lines: [
            {
                who: 'you',
                text: 'The ink was still wet. So was my collar.'
            }
        ]
    },
    {
        shot: 'locked',
        top: true,
        lines: [
            {
                who: null,
                text: 'The door at the top of the stairs locks from the outside. The only key is a clean ledger.'
            },
            {
                who: 'vane',
                text: 'Nobody leaves my casino owing me money. Nobody.'
            }
        ]
    },
    {
        shot: 'floor',
        lines: [
            {
                who: null,
                text: 'Six tables. Two open tonight, one more each night after. A bar, a pawn cage, and a door you do not knock on empty-handed.'
            },
            {
                who: null,
                text: 'Five nights to gamble my life back. Good luck, pal. You will need it.'
            }
        ]
    }
];
export class IntroScene {
    game;
    t = 0;
    shotT = 0;
    idx = 0;
    dlg;
    street = new Street(false);
    office = new Office(false);
    floor = new FloorBackdrop();
    windowRain = new Rain(30, 30, 100, P.slate);
    bills = [];
    billAcc = 0;
    stack = 0;
    bubbles = [];
    fx = new Set();
    constructor(game){
        this.game = game;
        this.dlg = new Dialogue(SHOTS[0].lines);
    }
    enter() {
        audio.music('street');
        audio.rain(0.5, true);
    }
    once(key, at, fn) {
        if (this.shotT >= at && !this.fx.has(key)) {
            this.fx.add(key);
            fn();
        }
    }
    leaving = false;
    next() {
        if (this.idx + 1 >= SHOTS.length) {
            if (!this.leaving) this.game.go(()=>new FloorScene(this.game, true));
            this.leaving = true;
            return;
        }
        this.idx++;
        this.shotT = 0;
        this.fx.clear();
        this.bills = [];
        this.dlg = new Dialogue(SHOTS[this.idx].lines);
        const s = SHOTS[this.idx].shot;
        audio.whoosh();
        if (s === 'drown') audio.rain(0, true);
        if (s === 'grab') audio.rain(1, false);
        if (s === 'office') {
            audio.music('office');
            audio.rain(0.6, true);
            audio.door();
        }
        if (s === 'locked') audio.rain(0.3, true);
        if (s === 'floor') {
            audio.music('parlor');
            audio.rain(0.3, true);
        }
    }
    update(dt) {
        this.t += dt;
        this.shotT += dt;
        const s = SHOTS[this.idx].shot;
        if (s === 'apartment') {
            this.windowRain.update(dt);
            this.once('ring1', 0.3, ()=>audio.phone());
            this.once('ring2', 4.5, ()=>audio.phone());
            this.billAcc += dt;
            if (this.billAcc > 0.32) {
                this.billAcc = 0;
                this.bills.push({
                    x: 150 + Math.random() * 60,
                    y: -10,
                    vy: 30 + Math.random() * 20,
                    sway: Math.random() * 6,
                    landed: false
                });
            }
            for (const b of this.bills){
                if (b.landed) continue;
                b.y += b.vy * dt;
                const top = 138 - Math.min(30, this.stack * 0.6);
                if (b.y >= top) {
                    b.landed = true;
                    this.stack++;
                    audio.paper();
                }
            }
            this.bills = this.bills.filter((b)=>!b.landed);
        }
        if (s === 'drown') {
            this.billAcc += dt;
            if (this.billAcc > 0.12) {
                this.billAcc = 0;
                this.bills.push({
                    x: Math.random() * W,
                    y: -10,
                    vy: 14 + Math.random() * 16,
                    sway: Math.random() * 6,
                    landed: false
                });
            }
            for (const b of this.bills)b.y += b.vy * dt;
            this.bills = this.bills.filter((b)=>b.y < H + 10);
            if (Math.random() < dt * 5) this.bubbles.push({
                x: 192 + (Math.random() - 0.5) * 6,
                y: 70 + this.shotT * 7,
                s: Math.random() * 6
            });
            for (const b of this.bubbles)b.y -= dt * 22;
            this.bubbles = this.bubbles.filter((b)=>b.y > 20);
            this.once('in', 0.05, ()=>audio.whoosh());
        }
        if (s === 'grab') {
            this.street.update(dt, this.game);
            this.once('grab', 1.6, ()=>audio.deny());
            this.once('door', 5.2, ()=>audio.door());
        }
        if (s === 'office') this.office.update(dt);
        if (s === 'note') this.once('stamp', 0.7, ()=>{
            audio.stamp();
            this.game.shake(4, 0.25);
        });
        if (s === 'locked') {
            this.once('slam', 0.3, ()=>{
                audio.slam();
                this.game.shake(5, 0.35);
                this.game.flash(P.ink0, 0.1);
            });
            this.once('chain', 1.0, ()=>audio.chain());
            this.once('lock', 1.8, ()=>{
                audio.lock();
                this.game.shake(2, 0.1);
            });
        }
        if (this.game.input.key('escape')) {
            this.game.go(()=>new FloorScene(this.game, true));
            return;
        }
        if (this.leaving) return;
        if (this.shotT > 0.5) this.dlg.update(dt, this.game);
        if (this.dlg.done) this.next();
    }
    draw(g) {
        const shot = SHOTS[this.idx];
        const t = this.t;
        const st = this.shotT;
        g.closeup(artwork=>{
            switch(shot.shot){
                case 'apartment':
                    this.drawApartment(artwork);
                    break;
                case 'drown':
                    this.drawDrown(artwork);
                    break;
                case 'grab':
                    this.drawGrab(artwork);
                    break;
                case 'office':
                    this.office.draw(artwork, t);
                    break;
                case 'note':
                    this.drawNote(artwork);
                    break;
                case 'locked':
                    this.drawLocked(artwork);
                    break;
                case 'floor':
                    this.floor.draw(artwork, t, clamp(st * 70, 0, WORLD_W - W), this.game);
                    break;
            }
        });
        g.rect(0, 0, W, 16, P.ink0);
        g.text('ESC  Skip', W - 8, 5, P.slate, {
            align: 'right',
            size: 'sm'
        });
        g.text(`${this.idx + 1} / ${SHOTS.length}`, 8, 5, P.slate, {
            size: 'sm'
        });
        if (shot.card) {
            const a = clamp(st * 2, 0, 1) * clamp((4 - st) * 1.5, 0, 1);
            if (a > 0) g.alpha(a, ()=>{
                const cy = shot.top ? 72 : 24;
                g.rect(0, cy, 140, 18, P.ink0);
                g.rect(140, cy, 1, 18, P.amber2);
                g.text(shot.card, 10, cy + 6, P.amber3);
            });
        }
        if (st > 0.5) this.dlg.draw(g, t, shot.top ? 20 : undefined);
    }
    drawPaper(g, x, y, tilt) {
        g.rect(x, y, 10, 7, P.paper);
        g.rect(x, y, 10, 1, P.bone);
        g.rect(x + 1 + tilt, y + 2, 6, 1, P.paperDim);
        g.rect(x + 1, y + 4, 4, 1, P.red2);
    }
    drawApartment(g) {
        const t = this.t;
        const st = this.shotT;
        g.rect(0, 16, W, H, P.ink1);
        for(let x = 0; x < W; x += 10)g.dither(x, 16, 4, 140, P.ink2, 6);
        g.rect(244, 28, 92, 76, P.wood1);
        g.gradient(248, 32, 84, 68, [
            P.ink0,
            P.ink2,
            P.ink3
        ], 4);
        for(let i = 0; i < 9; i++)g.rect(250 + i * 9, 70 + i % 3 * 6, 7, 30, P.ink1);
        for(let i = 0; i < 14; i++)g.px(252 + i * 37 % 78, 74 + i * 13 % 22, P.amber2);
        g.ctx.save();
        g.ctx.beginPath();
        g.ctx.rect(248, 32, 84, 68);
        g.ctx.clip();
        this.windowRain.draw(g, 0.5);
        g.ctx.restore();
        g.rect(289, 32, 2, 68, P.wood1);
        g.rect(248, 65, 84, 2, P.wood1);
        const months = [
            'JAN',
            'FEB',
            'MAR',
            'APR',
            'MAY',
            'JUN',
            'JUL',
            'AUG',
            'SEP',
            'OCT',
            'NOV',
            'DEC'
        ];
        const m = Math.min(11, Math.floor(st * 1.6));
        g.rect(60, 40, 34, 40, P.bone);
        g.rect(60, 40, 34, 9, P.red2);
        g.text(months[m], 77, 42, P.bone, {
            align: 'center',
            size: 'sm'
        });
        for(let i = 0; i < 4; i++)for(let j = 0; j < 5; j++)g.rect(63 + j * 6, 53 + i * 6, 4, 4, i * 5 + j < m * 2 ? P.red3 : P.paperDim);
        g.rect(0, 160, W, H - 160, P.wood0);
        for(let x = 0; x < W; x += 30)g.rect(x, 160, 1, 56, P.wood1);
        g.glow(146, 128, 46, P.amber3, 0.05, 3);
        g.cone(146, 126, 12, 40, 12, P.amber3, 0.16);
        g.rect(200, 118, 3, 34, P.wood1);
        g.rect(184, 146, 20, 3, P.wood1);
        drawPerson(g, 192, 150, {
            facing: -1,
            t,
            hair: 'slick',
            rim: P.amber3,
            arm: 'table',
            body: P.ink0
        });
        g.rect(110, 138, 140, 5, P.wood2);
        g.rect(110, 138, 140, 1, P.amber1);
        g.rect(116, 143, 4, 22, P.wood1);
        g.rect(240, 143, 4, 22, P.wood1);
        g.rect(140, 120, 12, 6, P.green2);
        g.rect(145, 126, 2, 12, P.amber2);
        g.rect(141, 136, 10, 2, P.amber2);
        const ringing = st > 0.3 && st < 1.4 || st > 4.5 && st < 5.6;
        const jx = ringing ? Math.round(Math.sin(t * 60)) : 0;
        g.rect(222 + jx, 130, 18, 8, P.ink0);
        g.rect(220 + jx, 127, 22, 3, P.ink0);
        if (ringing) g.text('RING!', 231, 118 + Math.round(Math.sin(t * 30)), P.red3, {
            align: 'center',
            size: 'sm'
        });
        const h = Math.min(30, Math.floor(this.stack * 0.6));
        for(let i = 0; i < h; i++)g.rect(160 + i * 3 % 5 - 2, 137 - i, 30, 1, i % 3 === 0 ? P.paperDim : P.paper);
        for(let i = 0; i < h; i += 4)g.rect(164 + i * 7 % 9, 137 - i, 6, 1, P.red2);
        for (const b of this.bills)this.drawPaper(g, b.x + Math.sin(t * 3 + b.sway) * 6, b.y, Math.round(Math.sin(t * 5 + b.sway)));
        if (h > 10) g.text('PAST DUE', 175, 120 - h, P.red3, {
            align: 'center',
            size: 'sm'
        });
    }
    drawDrown(g) {
        const t = this.t;
        const st = this.shotT;
        g.gradient(0, 16, W, H - 16, [
            P.dusk,
            P.ink3,
            P.ink2,
            P.ink1,
            P.ink0
        ], 8);
        for(let i = 0; i < 4; i++)g.cone(60 + i * 90 + Math.sin(t * 0.5 + i) * 10, 20, 8, 40, 160, P.teal, 0.04);
        for(let x = 0; x < W; x += 2)g.rect(x, 20 + Math.round(Math.sin(x * 0.08 + t * 2) * 2), 2, 2, P.fog);
        for (const b of this.bills)g.alpha(0.8, ()=>this.drawPaper(g, b.x + Math.sin(t * 1.5 + b.sway) * 10, b.y, Math.round(Math.sin(t * 2 + b.sway))));
        const y = 70 + st * 7;
        drawPerson(g, 192, y + 24, {
            facing: 1,
            t,
            hair: 'slick',
            rim: P.teal,
            body: P.ink0,
            arm: 'down'
        });
        g.rect(196 + st * 4, 66 - st * 6, 9, 2, P.ink0);
        g.rect(197 + st * 4, 63 - st * 6, 7, 3, P.ink0);
        for (const b of this.bubbles){
            g.alpha(0.7, ()=>g.frame(b.x + Math.sin(t * 3 + b.s) * 2, b.y, 2 + (b.s > 3 ? 1 : 0), 2 + (b.s > 3 ? 1 : 0), P.pale));
        }
        g.dither(0, 16, W, 30, P.ink0, 3);
        g.dither(0, H - 60, W, 60, P.ink0, 6);
        const k = ease.inOut(clamp(st / 11, 0, 1));
        const debt = Math.round(lerp(500, 5000, k) / 50) * 50;
        g.rect(W / 2 - 70, 28, 140, 30, P.ink0);
        g.frame(W / 2 - 70, 28, 140, 30, P.red2);
        g.text('YOU OWE', W / 2, 31, P.fog, {
            align: 'center',
            size: 'sm'
        });
        g.text(money(debt), W / 2, 39, debt >= 5000 ? P.red4 : P.red3, {
            align: 'center',
            scale: 2,
            shadow: P.red0
        });
        const n = Math.floor(st * 0.8);
        for(let i = Math.max(0, n - 5); i < n; i++){
            const sx = 30 + i * 97 % 290;
            const sy = 74 + i * 53 % 70;
            g.alpha(0.75 * clamp((st * 0.8 - i) * 3, 0, 1) * (i === n - 5 ? 0.4 : 1), ()=>{
                g.frame(sx - 2, sy - 2, 50, 11, P.red2);
                g.text('+INTEREST', sx + 2, sy, P.red3, {
                    size: 'sm'
                });
            });
        }
    }
    drawGrab(g) {
        const t = this.t;
        const st = this.shotT;
        this.street.draw(g, t);
        const walkTo = (from, to, t0, t1)=>lerp(from, to, ease.inOut(clamp((st - t0) / (t1 - t0), 0, 1)));
        let px = walkTo(40, 150, 0, 2.2);
        let lx = walkTo(-30, 136, 1.0, 2.6);
        let rx = walkTo(420, 166, 1.2, 2.8);
        const toDoor = clamp((st - 3.6) / 1.8, 0, 1);
        px = lerp(px, 192, ease.inOut(toDoor));
        lx = lerp(lx, 178, ease.inOut(toDoor));
        rx = lerp(rx, 206, ease.inOut(toDoor));
        const a = 1 - clamp((st - 5) * 2, 0, 1);
        g.alpha(a, ()=>{
            drawPerson(g, lx, 166, {
                facing: 1,
                t,
                wide: true,
                hat: true,
                rim: P.red3,
                body: P.ink0,
                walk: st > 1 && st < 2.6 || toDoor > 0 && toDoor < 1 ? t * 9 : undefined,
                tall: 2
            });
            drawWalker(g, px, 166, t, st < 2.2 || toDoor > 0 && toDoor < 1, st > 1.8 && st < 3.6 ? -1 : 1, P.amber3);
            drawPerson(g, rx, 166, {
                facing: -1,
                t,
                wide: true,
                hat: true,
                rim: P.red3,
                body: P.ink0,
                walk: st > 1.2 && st < 2.8 || toDoor > 0 && toDoor < 1 ? t * 9 : undefined,
                tall: 2
            });
        });
        if (st > 1.8 && st < 3.4) g.text('!', px, 136 + Math.round(Math.sin(t * 20)), P.amber4, {
            align: 'center',
            scale: 2
        });
    }
    drawLocked(g) {
        const t = this.t;
        const st = this.shotT;
        g.rect(0, 16, W, H, P.ink0);
        for(let y = 16; y < H; y += 6){
            g.rect(0, y, W, 1, P.ink1);
            for(let x = y / 6 % 2 ? 0 : 8; x < W; x += 16)g.rect(x, y, 1, 6, P.ink1);
        }
        g.dither(0, 16, W, H, P.red0, 6);
        for(let i = 0; i < 8; i++){
            const x = 40 + i * 26;
            const y = 202 - i * 10;
            g.rect(x, y, W - x, 3, P.ink3);
            g.rect(x, y + 3, W - x, 7, P.ink2);
        }
        g.line(40, 188, 250, 106, P.amber1);
        const dx = 270;
        const dy = 76;
        const open = st < 0.3;
        if (open) {
            g.rect(dx, dy, 44, 56, P.slate);
            g.cone(dx + 22, dy + 10, 30, 90, 100, P.pale, 0.08);
        } else {
            g.rect(dx, dy, 44, 56, P.ink3);
            g.frame(dx, dy, 44, 56, P.fog);
            for(let i = 0; i < 4; i++){
                g.px(dx + 3, dy + 6 + i * 14, P.pale);
                g.px(dx + 40, dy + 6 + i * 14, P.pale);
            }
            g.rect(dx + 34, dy + 28, 4, 4, P.fog);
        }
        const ck = clamp((st - 1) / 0.7, 0, 1);
        const links = Math.floor(ck * 12);
        for(let i = 0; i < links; i++){
            const lx = dx - 4 + i * 4.4;
            g.frame(lx, dy + 10 + i * 3.6, 4, 3, P.pale);
            g.frame(dx + 48 - i * 4.4, dy + 10 + i * 3.6, 4, 3, P.fog);
        }
        if (st > 1.8) {
            const pop = ease.outBack(clamp((st - 1.8) * 5, 0, 1));
            const s = Math.round(pop * 10);
            g.rect(dx + 22 - s / 2, dy + 30, s, s, P.amber3);
            g.rect(dx + 20, dy + 26, 4, 5, P.amber2);
            g.px(dx + 22, dy + 33, P.ink0);
        }
        const fl = Math.sin(t * 23) > 0.9 ? 0.03 : 0.1;
        g.rect(150, 66, 1, 20, P.ink2);
        g.disc(150, 88, 2, P.amber4);
        g.cone(150, 90, 6, 110, 116, P.amber3, fl * 0.6);
        drawPerson(g, 110, 204, {
            facing: 1,
            t,
            wide: true,
            hat: true,
            rim: P.red3,
            body: P.ink1,
            smoke: true,
            tall: 3
        });
        drawWalker(g, 60, 208, t, false, 1, P.amber3);
    }
    drawNote(g) {
        const st = this.shotT;
        g.rect(0, 0, W, H, P.wood0);
        for(let y = 0; y < H; y += 6)g.dither(0, y, W, 2, P.wood1, 6);
        g.alpha(0.2, ()=>g.disc(192, 80, 120, P.amber3));
        const k = ease.outCubic(clamp(st * 2, 0, 1));
        const y = 28 + (1 - k) * 30;
        g.rect(112 + 3, y + 3, 160, 110, P.ink0);
        g.rect(112, y, 160, 110, P.paper);
        g.rect(112, y, 160, 2, P.bone);
        for(let ly = y + 30; ly < y + 104; ly += 9)g.rect(120, ly, 144, 1, P.paperDim);
        g.text('PROMISSORY NOTE', 192, y + 8, P.red1, {
            align: 'center'
        });
        g.text('THE SYNDICATE · 4TH ST.', 192, y + 18, P.wood2, {
            align: 'center',
            size: 'sm'
        });
        g.text('Principal', 122, y + 33, P.ink1);
        g.text('$5,000', 262, y + 33, P.red2, {
            align: 'right'
        });
        g.text('Stake advanced', 122, y + 42, P.ink1);
        g.text('$250', 262, y + 42, P.green2, {
            align: 'right'
        });
        g.text('Term', 122, y + 51, P.ink1);
        g.text('5 nights', 262, y + 51, P.ink1, {
            align: 'right'
        });
        g.text('Vig due each dawn', 122, y + 60, P.ink1);
        g.text('X ______________', 122, y + 86, P.ink2);
        if (st > 0.7) {
            const sk = ease.outBack(clamp((st - 0.7) * 6, 0, 1));
            const sc = 3 - sk * 2;
            const sx = 230;
            const sy = y + 82;
            g.alpha(clamp(sk * 2, 0, 1), ()=>{
                g.disc(sx, sy, 15 * sc, P.red2);
                g.disc(sx, sy, 12 * sc, P.red1);
                g.text('V', sx, sy - 6 * sc, P.red3, {
                    align: 'center',
                    scale: Math.max(1, Math.round(2 * sc))
                });
            });
        }
    }
}
