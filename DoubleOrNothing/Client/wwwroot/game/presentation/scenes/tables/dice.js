import { audio } from '../../../engine/audio.js';
import { W, clamp } from '../../../engine/gfx.js';
import { P } from '../../../engine/palette.js';
import { dieSprite, drawChipStack } from '../../art.js';
import { BAR_Y, barBase, betRail, clampBet } from '../../bet-controls.js';
import { banner, bubble } from '../../overlays.js';
import { config, money } from '../../game-catalog.js';
import { FloorScene } from '../floor.js';
const LADDER = config.diceLadder;
const BOX = {
    x0: 78,
    y0: 30,
    x1: 356,
    y1: 150
};
export class DiceScene {
    game;
    hud = true;
    t = 0;
    phase = 'bet';
    bet;
    wager = 0;
    rung = -1;
    fever = false;
    dice = [];
    quip = {
        text: 'STEP UP. ROLL THE BONES. DODGE THE EYE.',
        t: 4
    };
    result = null;
    rungFlash = 0;
    rolls = 0;
    constructor(game){
        this.game = game;
        this.bet = clampBet(game, 25);
        this.dice = [
            0,
            1,
            2
        ].map((i)=>this.idleDie(i));
    }
    enter() {
        audio.music('parlor');
        audio.rain(0.15, true);
        this.game.tutorial('dice', 'lucky', [
            {
                title: 'CLIMB THE LADDER',
                text: 'EVERY CLEAN ROLL CLIMBS ONE RUNG. THE HIGHER YOU CLIMB, THE MORE YOUR POT IS WORTH.',
                rect: [
                    4,
                    18,
                    62,
                    158
                ]
            },
            {
                title: "THE DEVIL'S EYE",
                text: 'ANY DIE THAT LANDS ON A RED SKULL BURNS THE WHOLE POT. KNOW WHEN TO WALK AWAY.'
            },
            {
                title: 'BONUSES',
                text: 'A PAIR JUMPS AN EXTRA RUNG. TRIPLES PAY THE TOP RUNG, 13X, ON THE SPOT.'
            },
            {
                title: 'FEVER MODE',
                text: 'FEVER THROWS FOUR DICE: TWO RUNGS PER ROLL, BUT MORE CHANCES FOR THE EYE.',
                rect: [
                    290,
                    152,
                    82,
                    13
                ]
            },
            {
                title: 'CASH OUT',
                text: 'AFTER EVERY SAFE ROLL YOU CAN CASH OUT, OR ROLL AGAIN FOR THE NEXT RUNG.'
            }
        ]);
    }
    idleDie(i) {
        return {
            x: 180 + i * 24,
            y: 84,
            vx: 0,
            vy: 0,
            z: 0,
            vz: 0,
            face: [
                6,
                4,
                5,
                3
            ][i],
            final: 6,
            flick: 0,
            settled: true,
            gold: false,
            age: 9
        };
    }
    say(text) {
        this.quip = {
            text,
            t: 3.2
        };
    }
    get mult() {
        return this.rung >= 0 ? LADDER[this.rung] : 1;
    }
    get pot() {
        return Math.round(this.wager * this.mult);
    }
    nextRung() {
        return Math.min(LADDER.length - 1, this.rung + (this.fever ? 2 : 1));
    }
    roll() {
        const r = this.game.run;
        if (this.phase === 'bet') {
            if (this.bet <= 0 || this.bet > r.cash) return;
            this.wager = this.bet;
            this.rung = -1;
            this.rolls = 0;
            this.result = null;
            audio.chip(1);
        }
        this.phase = 'roll';
        this.rolls++;
        audio.shake();
        const faces = this.game.rules.call('RollDice', this.fever);
        const n = faces.length;
        this.dice = [];
        for(let i = 0; i < n; i++){
            this.dice.push({
                x: 330 + Math.random() * 20,
                y: 40 + i * 24 + Math.random() * 16,
                vx: -(260 + Math.random() * 160),
                vy: (Math.random() - 0.5) * 220,
                z: 14 + Math.random() * 8,
                vz: 60 + Math.random() * 60,
                face: 1 + Math.floor(Math.random() * 6),
                final: faces[i],
                flick: 0,
                settled: false,
                gold: false,
                age: 0
            });
        }
    }
    evaluate() {
        const game = this.game;
        const outcome = game.rules.json('EvaluateDice', this.dice.map((die)=>die.final), this.rung, this.fever);
        if (outcome.changedDie >= 0) {
            const d = this.dice[outcome.changedDie];
            d.final = 6;
            d.face = 6;
            d.gold = true;
            game.change('useCharm', 'die');
            audio.sparkle();
            game.burst(d.x + 8, d.y + 8, 20, [
                P.amber3,
                P.amber4
            ]);
            this.say('THAT DIE LANDED FUNNY... NEVER MIND.');
        }
        if (outcome.skulls > 0) {
            const net = game.settle('dice', -this.wager, 'SKULL');
            this.phase = 'done';
            audio.lose();
            game.shake(5, 0.4);
            game.flash(P.red2, 0.15);
            this.dice.filter((d)=>d.final === 1).forEach((d)=>game.burst(d.x + 8, d.y + 8, 24, [
                    P.red3,
                    P.red2,
                    P.red4
                ], 2));
            game.float(money(net), 36, 150, P.red3);
            this.say(outcome.skulls > 1 ? 'TWO EYES. THE DEVIL LIKES YOU.' : 'THE EYE SEES ALL. POT BURNED.');
            this.result = {
                title: "DEVIL'S EYE",
                sub: `POT BURNED · ${money(net)}`,
                c: P.red3,
                t: 0
            };
            return;
        }
        this.rung = outcome.rung;
        if (outcome.best >= 3) {
            this.say('TRIPLES! THE CROWN OF BONES!');
            this.cashOut('TRIPLES!');
            return;
        }
        this.rungFlash = 0.6;
        audio.rungUp(this.rung);
        if (this.rung === LADDER.length - 1) {
            this.say('TOP OF THE LADDER! RING THE BELL!');
            this.cashOut('TOP RUNG!');
            return;
        }
        this.say(outcome.best === 2 ? `A PAIR! JUMP ${outcome.climb} RUNGS.` : `CLEAN BONES. ${this.mult}X. WALK OR ROLL?`);
        this.phase = 'decide';
    }
    cashOut(title = 'CASHED OUT') {
        const game = this.game;
        const profit = game.rules.call('DiceProfit', this.wager, this.rung);
        const net = game.settle('dice', profit, `${this.mult}X`);
        this.phase = 'done';
        const big = this.mult >= 4.5;
        if (big) audio.jackpot();
        else audio.win(false);
        game.coinBurst(36, 150 - this.rung * 19, big ? 70 : 30);
        if (big) game.flash(P.amber4, 0.12);
        game.float(`+${money(net)}`, 36, 140 - this.rung * 19, P.amber4);
        this.result = {
            title,
            sub: `${this.mult}X · +${money(net)}`,
            c: P.amber4,
            t: 0
        };
    }
    update(dt) {
        this.t += dt;
        this.quip.t -= dt;
        this.rungFlash = Math.max(0, this.rungFlash - dt);
        if (this.result) this.result.t += dt;
        if (this.phase === 'roll') {
            for (const d of this.dice){
                if (d.settled) continue;
                d.age += dt;
                d.x += d.vx * dt;
                d.y += d.vy * dt;
                const fr = 1 - 2.4 * dt;
                d.vx *= fr;
                d.vy *= fr;
                d.vz -= 520 * dt;
                d.z += d.vz * dt;
                if (d.z < 0) {
                    d.z = 0;
                    if (Math.abs(d.vz) > 40) audio.diceHit(Math.min(1, Math.abs(d.vz) / 120));
                    d.vz = -d.vz * 0.42;
                }
                const bounce = (v)=>{
                    if (Math.abs(v) > 50) audio.diceHit(0.7);
                    return -v * 0.6;
                };
                if (d.x < BOX.x0) d.x = BOX.x0, d.vx = bounce(d.vx);
                if (d.x > BOX.x1) d.x = BOX.x1, d.vx = bounce(d.vx);
                if (d.y < BOX.y0) d.y = BOX.y0, d.vy = bounce(d.vy);
                if (d.y > BOX.y1) d.y = BOX.y1, d.vy = bounce(d.vy);
                d.flick -= dt;
                const sp = Math.hypot(d.vx, d.vy);
                if (d.flick <= 0 && (sp > 30 || d.z > 1)) {
                    d.flick = 0.06;
                    d.face = 1 + Math.floor(Math.random() * 6);
                }
                if (sp < 22 && d.z <= 0 && Math.abs(d.vz) < 25 || d.age > 2) {
                    d.settled = true;
                    d.face = d.final;
                    d.z = 0;
                    audio.diceHit(0.5);
                }
            }
            for(let i = 0; i < this.dice.length; i++)for(let j = i + 1; j < this.dice.length; j++){
                const a = this.dice[i];
                const b = this.dice[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy) || 1;
                if (dist < 19) {
                    const push = (19 - dist) / 2;
                    a.x -= dx / dist * push;
                    a.y -= dy / dist * push;
                    b.x += dx / dist * push;
                    b.y += dy / dist * push;
                }
            }
            if (this.dice.every((d)=>d.settled)) {
                this.phase = 'decide';
                this.evaluate();
            }
        }
        if (this.game.input.key('escape') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
    }
    leave() {
        audio.back();
        this.game.go(()=>new FloorScene(this.game, false, 'dice'));
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        g.rect(0, 15, W, BAR_Y - 15, P.ink1);
        g.rect(70, 20, 310, 154, P.wood0);
        g.rect(72, 22, 306, 150, P.wood2);
        g.rect(72, 22, 306, 1, P.amber2);
        g.rect(76, 26, 298, 142, P.red1);
        g.ctx.save();
        g.ctx.beginPath();
        g.ctx.rect(76, 26, 298, 142);
        g.ctx.clip();
        g.alpha(0.5, ()=>g.disc(225, 96, 110, P.red2));
        g.ctx.restore();
        g.dither(76, 26, 298, 14, P.red0, 8);
        g.dither(76, 154, 298, 14, P.red0, 8);
        g.text("DEVIL'S BONES", 225, 90, P.red2, {
            scale: 2,
            align: 'center'
        });
        g.text('ANY SKULL BURNS THE POT', 225, 108, P.red2, {
            align: 'center'
        });
        g.text('PAIR +1 RUNG · TRIPLES PAY 13X', 225, 117, P.red2, {
            align: 'center'
        });
        g.rect(4, 18, 62, 158, P.ink0);
        LADDER.forEach((m, i)=>{
            const y = 156 - i * 19;
            const on = i === this.rung;
            const past = i < this.rung;
            const top = i === LADDER.length - 1;
            const body = on ? this.rungFlash > 0 && Math.floor(t * 20) % 2 ? P.amber4 : P.amber3 : past ? P.amber1 : top ? P.red1 : P.ink2;
            g.rect(8, y, 54, 16, body);
            g.rect(8, y, 54, 1, on ? P.amber4 : past ? P.amber2 : P.ink3);
            const tc = on ? P.ink0 : past ? P.amber4 : top ? P.red4 : P.fog;
            g.text(`${m}X`, 12, y + 5, tc);
            const base = this.phase === 'bet' ? Math.max(this.bet, 10) : this.wager;
            g.text(money(Math.round(base * m)), 59, y + 5, tc, {
                align: 'right'
            });
            this.game.tip(`rung${i}`, 8, y, 54, 16, top ? `TOP RUNG: 13X. TRIPLES LAND YOU HERE INSTANTLY.` : `RUNG ${i + 1}: CASHING OUT HERE PAYS ${m}X YOUR STAKE.`);
        });
        g.rect(34, 18, 2, 4, P.ink3);
        if (this.phase !== 'bet' || this.bet > 0) drawChipStack(g, 225, 146, this.phase === 'bet' ? this.bet : this.pot);
        for (const d of this.dice){
            const shadowA = 0.5 - Math.min(0.3, d.z / 60);
            g.alpha(shadowA, ()=>g.rect(d.x + 2, d.y + 4, 16, 14, P.ink0));
            g.sprite(dieSprite(d.face, d.gold), d.x, d.y - Math.round(d.z));
            if (d.settled && d.final === 1 && this.phase === 'done') g.alpha(0.3 + Math.sin(t * 8) * 0.2, ()=>g.frame(d.x - 2, d.y - 2, 20, 21, P.red3));
        }
        if (this.phase === 'decide' || this.phase === 'roll') {
            g.text(`POT ${money(this.pot)}`, 225, 136, P.amber4, {
                align: 'center',
                outline: P.ink0
            });
        }
        if (this.quip.t > 0) g.alpha(clamp(this.quip.t * 3, 0, 1), ()=>bubble(g, 225, 44, `LUCKY: ${this.quip.text}`, 200));
        if (this.phase === 'bet' || this.phase === 'decide') {
            if (game.button('fever', 290, 152, 82, 13, this.fever ? 'FEVER ON' : 'FEVER OFF', {
                key: 'f',
                tone: this.fever ? 'red' : 'dark',
                pulse: this.fever,
                tip: 'FEVER: FOUR DICE, TWO RUNGS PER SAFE ROLL. MORE SKULLS TOO.'
            })) {
                this.fever = !this.fever;
                audio.select();
                this.say(this.fever ? 'FOUR DICE. TWO RUNGS A ROLL. MORE EYES TOO.' : 'BACK TO THREE. SENSIBLE.');
                if (this.phase === 'bet') this.dice = [
                    0,
                    1,
                    2,
                    3
                ].slice(0, this.fever ? 4 : 3).map((i)=>this.idleDie(i));
            }
        }
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            if (game.button('roll', 302, BAR_Y + 5, 76, 28, 'ROLL', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: this.bet <= 0 || r.hands <= 0
            })) this.roll();
            if (game.button('leave', 6, 20, 54, 13, 'LEAVE', {
                key: 'escape',
                cap: 'ESC'
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'decide') {
                const nx = this.nextRung();
                if (game.button('cash', 8, BAR_Y + 6, 176, 26, `CASH OUT ${money(this.pot)}`, {
                    key: 'c',
                    tone: 'green',
                    tip: 'TAKE THE POT NOW. SAFE MONEY.'
                })) this.cashOut();
                if (game.button('again', 190, BAR_Y + 6, 186, 26, `ROLL FOR ${LADDER[nx]}X`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'red',
                    pulse: true,
                    tip: 'ROLL AGAIN FOR THE NEXT RUNG. ONE SKULL AND IT IS ALL GONE.'
                })) this.roll();
            } else if (this.phase === 'roll') {
                g.text('THE BONES ARE TUMBLING...', W / 2, BAR_Y + 15, P.fog, {
                    align: 'center'
                });
            } else {
                const more = r.hands > 0 && r.cash > 0;
                if (more && game.button('re', 8, BAR_Y + 6, 150, 26, `AGAIN · ${r.hands} LEFT`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'gold'
                })) {
                    this.phase = 'bet';
                    this.bet = clampBet(game, this.bet);
                    this.rung = -1;
                    this.result = null;
                    this.dice = [
                        0,
                        1,
                        2,
                        3
                    ].slice(0, this.fever ? 4 : 3).map((i)=>this.idleDie(i));
                    audio.select();
                }
                if (game.button('back', more ? 164 : 8, BAR_Y + 6, more ? 110 : 200, 26, more ? 'BACK TO FLOOR' : r.hands <= 0 ? 'DAWN · LEAVE TABLE' : 'BROKE · LEAVE', {
                    key: 'escape',
                    cap: 'ESC'
                })) this.leave();
            }
        }
        if (this.result) banner(g, this.result.t, this.result.title, this.result.sub, this.result.c);
    }
}
