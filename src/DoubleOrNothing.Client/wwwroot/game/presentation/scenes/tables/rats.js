import { audio } from '../../../engine/audio.js';
import { W, clamp, rng } from '../../../engine/gfx.js';
import { P } from '../../../engine/palette.js';
import { BAR_Y, barBase, betRail, clampBet } from '../../bet-controls.js';
import { measure } from '../../../engine/font.js';
import { banner } from '../../overlays.js';
import { money } from '../../game-catalog.js';
import { FloorScene } from '../floor.js';
const NAMES = [
    'SEWER KING',
    'LITTLE NICKY',
    'BOOTLEG',
    'MADAME FUR',
    'TWO-TOES'
];
const SADDLE = [
    P.red2,
    P.teal,
    P.amber3,
    P.pink,
    P.green3
];
const FUR = [
    P.slate,
    P.fog,
    P.wood2,
    P.pale,
    P.ink3
];
const START = 92;
const FINISH = 350;
const LANE_Y = 44;
const LANE_H = 22;
export class RatsScene {
    game;
    hud = true;
    t = 0;
    raceT = 0;
    phase = 'bet';
    bet;
    wager = 0;
    pick = 0;
    winner = -1;
    rats;
    crowd = [];
    call = '';
    callT = 0;
    leader = -1;
    squeakT = 0;
    quip = {
        text: 'PICK A RAT, ANY RAT! FAVOURITES PAY SMALL, LONG SHOTS PAY BIG.',
        t: 4
    };
    result = null;
    constructor(game){
        this.game = game;
        this.bet = clampBet(game, 25);
        this.rats = this.fresh();
        const R = rng(9);
        for(let x = 0; x < W; x += 5)this.crowd.push({
            x,
            s: R() * 6,
            c: [
                P.ink2,
                P.ink3,
                P.dusk
            ][Math.floor(R() * 3)]
        });
    }
    enter() {
        audio.music('parlor');
        audio.rain(0.15, true);
        this.game.tutorial('rats', 'otto', [
            {
                title: 'PICK A RAT',
                text: 'CLICK A LANE, OR PRESS Q W E R T, TO BACK ONE OF FIVE RATS.',
                rect: [
                    4,
                    LANE_Y - 2,
                    84,
                    LANE_H * 5 + 2
                ]
            },
            {
                title: 'READ THE ODDS',
                text: 'THE NUMBER BY EACH RAT IS WHAT IT PAYS. A 3X FAVOURITE WINS OFTEN. THE 12X LONG SHOT ALMOST NEVER DOES.',
                rect: [
                    60,
                    LANE_Y - 2,
                    28,
                    LANE_H * 5 + 2
                ]
            },
            {
                title: 'RACE!',
                text: 'SET YOUR STAKE AND HIT RACE. IF YOUR RAT CROSSES THE LINE FIRST, YOU WIN YOUR STAKE TIMES ITS ODDS.'
            }
        ]);
    }
    fresh() {
        const o = this.game.rules.call('ShuffleRatOdds');
        return o.map((odds)=>({
                odds,
                T: 0,
                w: 2 + Math.random() * 3,
                ph: Math.random() * 6,
                x: START,
                done: false
            }));
    }
    say(text) {
        this.quip = {
            text,
            t: 3.2
        };
    }
    race() {
        const r = this.game.run;
        if (this.bet <= 0 || this.bet > r.cash) return;
        this.wager = this.bet;
        this.result = null;
        this.winner = this.game.rules.call('PickRaceWinner', this.rats.map((rat)=>rat.odds));
        const base = 5 + Math.random() * 0.6;
        this.rats.forEach((rt, i)=>{
            rt.T = i === this.winner ? base : base + 0.12 + Math.random() * 1.1;
            rt.x = START;
            rt.done = false;
            rt.ph = Math.random() * 6;
        });
        this.raceT = 0;
        this.phase = 'race';
        this.leader = -1;
        audio.chip(1);
        audio.lever();
        this.call = "AND THEY'RE OFF!";
        this.callT = 1.6;
    }
    update(dt) {
        this.t += dt;
        this.quip.t -= dt;
        this.callT -= dt;
        if (this.result) this.result.t += dt;
        const inp = this.game.input;
        if (this.phase === 'bet' && !this.game.tut) {
            ;
            [
                'q',
                'w',
                'e',
                'r',
                't'
            ].forEach((k, i)=>{
                if (inp.key(k)) {
                    this.pick = i;
                    audio.select();
                }
            });
        }
        if (this.phase === 'race') {
            this.raceT += dt;
            this.squeakT -= dt;
            if (this.squeakT <= 0) {
                this.squeakT = 0.2 + Math.random() * 0.4;
                audio.squeak();
            }
            let lead = 0;
            this.rats.forEach((rt, i)=>{
                const u = clamp(this.raceT / rt.T, 0, 1);
                const wob = 0.07 * Math.sin(Math.PI * u) * Math.sin(this.raceT * rt.w + rt.ph);
                rt.x = START + (FINISH - START) * clamp(u + wob, 0, 1);
                if (u >= 1 && !rt.done) rt.done = true;
                if (rt.x > this.rats[lead].x) lead = i;
            });
            if (lead !== this.leader && this.raceT > 0.8 && this.raceT < this.rats[this.winner].T - 0.2) {
                this.leader = lead;
                this.call = [
                    `${NAMES[lead]} TAKES THE LEAD!`,
                    `${NAMES[lead]} SURGES AHEAD!`,
                    `LOOK AT ${NAMES[lead]} GO!`
                ][Math.floor(Math.random() * 3)];
                this.callT = 1.4;
            }
            if (this.rats[this.winner].done && this.phase === 'race') this.finish();
        }
        if (inp.key('escape') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
    }
    finish() {
        const game = this.game;
        this.phase = 'done';
        const won = this.pick === this.winner;
        const odds = this.rats[this.pick].odds;
        this.call = `${NAMES[this.winner]} WINS!`;
        this.callT = 3;
        const net = game.settle('rats', game.rules.call('RatProfit', this.wager, odds, won), won ? `${NAMES[this.pick]} WON` : `${NAMES[this.pick]} LOST`);
        if (won) {
            audio.win(odds >= 5);
            game.coinBurst(FINISH, LANE_Y + this.pick * LANE_H + 10, 30 + odds * 5);
            game.float(`+${money(net)}`, FINISH - 10, LANE_Y + this.pick * LANE_H, P.amber4);
            this.say(odds >= 8 ? 'A LONG SHOT! THE CROWD IS GOING WILD!' : 'YOUR RAT, YOUR MONEY. NICE.');
            this.result = {
                title: 'WINNER!',
                sub: `${NAMES[this.pick]} AT ${odds}X · +${money(net)}`,
                c: P.amber4,
                t: 0
            };
        } else {
            audio.lose();
            game.shake(3, 0.3);
            this.say(`${NAMES[this.pick]} TRIPPED OVER HIS OWN TAIL.`);
            this.result = {
                title: 'LOST BY A WHISKER',
                sub: `${NAMES[this.winner]} WON · ${money(net)}`,
                c: P.red3,
                t: 0
            };
        }
    }
    leave() {
        audio.back();
        this.game.go(()=>new FloorScene(this.game, false, 'rats'));
    }
    drawRat(g, x, y, i, run) {
        const t = this.t;
        const leg = run ? Math.floor(t * 16 + i) % 2 : 0;
        const hop = run ? Math.round(Math.abs(Math.sin(t * 16 + i))) : 0;
        const fur = FUR[i];
        y -= hop;
        for(let k = 0; k < 7; k++)g.px(x - 6 - k, y + 3 + Math.round(Math.sin(t * 10 + k * 0.8) * 1), P.pink);
        g.rect(x - 6, y, 11, 5, fur);
        g.rect(x - 5, y - 1, 9, 1, fur);
        g.rect(x + 5, y + 1, 3, 3, fur);
        g.px(x + 8, y + 2, P.pink);
        g.px(x + 6, y + 1, P.ink0);
        g.rect(x + 3, y - 2, 2, 2, P.pink);
        g.rect(x - 3, y, 5, 3, SADDLE[i]);
        g.px(x - 4 + leg, y + 5, P.ink0);
        g.px(x + 2 - leg, y + 5, P.ink0);
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        const racing = this.phase === 'race';
        g.rect(0, 15, W, 24, P.ink1);
        for (const c of this.crowd){
            const jump = racing || this.phase === 'done' ? Math.round(Math.abs(Math.sin(t * 8 + c.s)) * 2) : Math.round(Math.sin(t + c.s) * 0.5);
            g.rect(c.x, 28 - jump, 4, 10, c.c);
            g.rect(c.x + 1, 25 - jump, 2, 3, c.c);
        }
        g.rect(0, 38, W, 3, P.wood2);
        g.rect(0, 38, W, 1, P.amber2);
        g.rect(0, 41, W, BAR_Y - 41, P.wood0);
        for(let i = 0; i < 5; i++){
            const y = LANE_Y + i * LANE_H;
            const sel = this.pick === i;
            g.rect(90, y, 290, LANE_H - 2, i % 2 ? P.amber0 : P.wood1);
            for(let x = 92; x < 380; x += 9)g.px(x + i % 3, y + 5 + x % 7, P.wood2);
            const hot = this.phase === 'bet' && game.hot(4, y, 84, LANE_H - 2, `lane${i}`, `${NAMES[i]}: PAYS ${this.rats[i].odds}X. ABOUT ${Math.round(100 / this.rats[i].odds / this.rats.reduce((a, b)=>a + 1 / b.odds, 0))}% TO WIN. CLICK TO BACK.`);
            g.rect(4, y, 84, LANE_H - 2, sel ? P.amber1 : hot ? P.ink3 : P.ink1);
            if (sel) g.frame(4, y, 84, LANE_H - 2, P.amber3);
            g.rect(8, y + 5, 9, 9, SADDLE[i]);
            g.text(String(i + 1), 12, y + 6, P.ink0, {
                align: 'center'
            });
            g.text(NAMES[i], 20, y + 3, sel ? P.amber4 : P.bone, {
                size: 'sm'
            });
            g.text(`${this.rats[i].odds}X`, 84, y + 10, this.rats[i].odds >= 8 ? P.red4 : P.green4, {
                align: 'right'
            });
            g.text([
                'Q',
                'W',
                'E',
                'R',
                'T'
            ][i], 20, y + 11, P.slate, {
                size: 'sm'
            });
            if (hot && game.input.pressed) {
                game.input.consume();
                this.pick = i;
                audio.select();
            }
        }
        g.rect(START + 8, LANE_Y - 2, 1, LANE_H * 5, P.bone);
        for(let y = LANE_Y - 2; y < LANE_Y + LANE_H * 5 - 2; y += 2){
            g.px(FINISH + 8, y, y / 2 % 2 ? P.bone : P.ink0);
            g.px(FINISH + 9, y, y / 2 % 2 ? P.ink0 : P.bone);
        }
        g.text('FINISH', FINISH + 8, LANE_Y - 9, P.bone, {
            align: 'center',
            size: 'sm'
        });
        this.rats.forEach((rt, i)=>this.drawRat(g, rt.x, LANE_Y + i * LANE_H + 7, i, racing && !rt.done));
        const py = LANE_Y + this.pick * LANE_H + 7;
        g.text('>', this.rats[this.pick].x - 16, py - 1, P.amber4, {
            size: 'sm'
        });
        const caption = this.callT > 0 ? this.call : this.quip.t > 0 ? `OTTO: ${this.quip.text}` : '';
        if (caption) {
            const cw = Math.min(290, measure(caption, 1, 'sm') + 14);
            const ccx = Math.round(clamp(W / 2 + 44, 90 + cw / 2, W - cw / 2 - 2));
            g.panel(ccx - cw / 2, 158, cw, 13, P.ink0, this.callT > 0 ? P.amber2 : P.ink3, P.ink2);
            g.text(caption, ccx, 162, this.callT > 0 ? P.amber4 : P.pale, {
                align: 'center',
                size: 'sm'
            });
        }
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            const o = this.rats[this.pick].odds;
            if (game.button('race', 302, BAR_Y + 5, 76, 28, 'RACE', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: this.bet <= 0 || r.hands <= 0,
                tip: `START THE RACE. ${NAMES[this.pick]} PAYS ${money(this.bet * o)} IF IT WINS.`
            })) this.race();
            if (game.button('leave', 4, 18, 54, 13, 'LEAVE', {
                key: 'escape',
                cap: 'ESC'
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'race') g.text(`YOUR RAT: ${NAMES[this.pick]} (${this.rats[this.pick].odds}X)`, W / 2, BAR_Y + 15, P.amber4, {
                align: 'center'
            });
            else {
                const more = r.hands > 0 && r.cash > 0;
                if (more && game.button('re', 8, BAR_Y + 6, 150, 26, `AGAIN · ${r.hands} LEFT`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'gold'
                })) {
                    this.phase = 'bet';
                    this.bet = clampBet(game, this.bet);
                    this.result = null;
                    this.rats = this.fresh();
                    audio.select();
                }
                if (game.button('back', more ? 164 : 8, BAR_Y + 6, more ? 110 : 200, 26, more ? 'BACK TO FLOOR' : r.hands <= 0 ? 'DAWN · LEAVE' : 'BROKE · LEAVE', {
                    key: 'escape',
                    cap: 'ESC'
                })) this.leave();
            }
        }
        if (this.result && this.result.t > 0.6) banner(g, this.result.t - 0.6, this.result.title, this.result.sub, this.result.c);
    }
}
