import { audio } from '../../../engine/audio.js';
import { SM_H, measure } from '../../../engine/font.js';
import { W, clamp } from '../../../engine/gfx.js';
import { P } from '../../../engine/palette.js';
import { BAR_Y, barBase, betRail, clampBet } from '../../bet-controls.js';
import { banner, bubble } from '../../overlays.js';
import { config, money } from '../../game-catalog.js';
import { FloorScene } from '../floor.js';
const ORDER = config.rouletteOrder;
const REDS = new Set(config.rouletteReds);
const N = ORDER.length;
const SEG = Math.PI * 2 / N;
const colorOf = (n)=>n === 0 ? P.green2 : REDS.has(n) ? P.red2 : P.ink0;
const WS = 108;
const WX = 8;
const WY = 30;
const R_OUT = 52;
const BX = 196;
const BY = 30;
const CW = 15;
const CH = 13;
function buildBets() {
    const bets = [];
    bets.push({
        id: 'n0',
        label: 'Zero',
        pays: 35,
        rect: [
            BX - 16,
            BY,
            15,
            CH * 3
        ]
    });
    for(let col = 0; col < 12; col++)for(let row = 0; row < 3; row++){
        const n = col * 3 + (3 - row);
        bets.push({
            id: `n${n}`,
            label: `Number ${n}`,
            pays: 35,
            rect: [
                BX + col * CW,
                BY + row * CH,
                CW,
                CH
            ]
        });
    }
    const dz = [
        '1st 12',
        '2nd 12',
        '3rd 12'
    ];
    dz.forEach((l, i)=>bets.push({
            id: `d${i}`,
            label: l,
            pays: 2,
            rect: [
                BX + i * 60,
                BY + CH * 3 + 2,
                60,
                12
            ]
        }));
    const even = [
        ['1-18', '1-18'],
        ['EVEN', 'Even'],
        ['RED', 'Red'],
        ['BLACK', 'Black'],
        ['ODD', 'Odd'],
        ['19-36', '19-36']
    ];
    even.forEach(([key, label], i)=>bets.push({
            id: `e${key}`,
            label,
            pays: 1,
            rect: [
                BX + i * 30,
                BY + CH * 3 + 16,
                30,
                12
            ]
        }));
    return bets;
}
export class RouletteScene {
    game;
    hud = true;
    t = 0;
    phase = 'bet';
    bet;
    wager = 0;
    bets = buildBets();
    sel = null;
    wheelA = 0;
    ballA = 0;
    ballR = R_OUT - 4;
    spinT = 0;
    spinDur = 5;
    w0 = 0;
    a0 = 0;
    relFinal = 0;
    resultN = -1;
    history = [];
    lastPocket = -1;
    wheelCv;
    wheelCtx;
    img;
    pixAng;
    pixRad;
    quip = {
        text: 'Faites vos jeux. Place your bet on the board.',
        t: 4
    };
    result = null;
    constructor(game){
        this.game = game;
        this.bet = clampBet(game, 25);
        this.sel = this.bets.find((b)=>b.id === 'eRED') ?? null;
        this.wheelCv = document.createElement('canvas');
        this.wheelCv.width = WS;
        this.wheelCv.height = WS;
        this.wheelCtx = this.wheelCv.getContext('2d');
        this.img = this.wheelCtx.createImageData(WS, WS);
        this.pixAng = new Float32Array(WS * WS);
        this.pixRad = new Float32Array(WS * WS);
        for(let y = 0; y < WS; y++)for(let x = 0; x < WS; x++){
            const dx = x + 0.5 - WS / 2;
            const dy = y + 0.5 - WS / 2;
            this.pixAng[y * WS + x] = Math.atan2(dy, dx);
            this.pixRad[y * WS + x] = Math.hypot(dx, dy);
        }
    }
    enter() {
        audio.music('roulette');
        audio.rain(0.15, true);
        this.game.tutorial('roulette', 'roux', [
            {
                title: 'CHOOSE YOUR BET',
                text: 'Click a spot on the board: one number, a dozen, or red, black, odd, even, high or low.',
                rect: [
                    BX - 18,
                    BY - 2,
                    200,
                    CH * 3 + 32
                ]
            },
            {
                title: 'THE PAYOUTS',
                text: 'Even-money bets pay 1 to 1. A dozen pays 2 to 1. A single number pays 35 to 1. That is your miracle.'
            },
            {
                title: 'THE GREEN ZERO',
                text: 'When the ball finds zero, every outside bet loses. That is how the house eats, monsieur.',
                rect: [
                    BX - 17,
                    BY - 1,
                    17,
                    CH * 3 + 2
                ]
            },
            {
                title: 'SPIN',
                text: 'Set your stake and spin. The wheel has no memory. Neither should you.',
                rect: [
                    WX - 2,
                    WY - 2,
                    WS + 4,
                    WS + 4
                ]
            }
        ]);
    }
    say(text) {
        this.quip = {
            text,
            t: 3.2
        };
    }
    spin() {
        const r = this.game.run;
        if (!this.sel || this.bet <= 0 || this.bet > r.cash) return;
        this.wager = this.bet;
        this.result = null;
        this.resultN = this.game.rules.call('SpinWheel');
        const idx = ORDER.indexOf(this.resultN);
        this.relFinal = idx * SEG + SEG / 2;
        this.spinT = 0;
        this.spinDur = 4.6 + Math.random() * 0.8;
        this.a0 = this.wheelA;
        this.w0 = 5 + Math.random() * 2;
        this.phase = 'spin';
        this.lastPocket = -1;
        audio.chip(1);
        audio.whoosh();
        this.say('Rien ne va plus. No more bets.');
    }
    update(dt) {
        this.t += dt;
        this.quip.t -= dt;
        if (this.result) this.result.t += dt;
        if (this.phase === 'spin') {
            this.spinT = Math.min(this.spinDur, this.spinT + dt);
            const T = this.spinDur;
            const s = this.spinT;
            this.wheelA = this.a0 + this.w0 * (s - s * s / (2 * T));
            const u = 1 - s / T;
            const rel = this.relFinal - 26 * Math.pow(u, 2.2);
            this.ballA = this.wheelA + rel;
            const k = s / T;
            this.ballR = k < 0.55 ? R_OUT - 4 : R_OUT - 4 - (k - 0.55) / 0.45 * 9 + Math.abs(Math.sin(s * 14)) * (1 - k) * 4;
            const pocket = Math.floor((rel % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) / SEG);
            if (k > 0.5 && pocket !== this.lastPocket) {
                this.lastPocket = pocket;
                audio.ball();
            }
            if (this.spinT >= T) this.finish();
        } else {
            this.wheelA += dt * 0.25;
            this.ballA = this.wheelA + this.relFinal;
        }
        if (this.game.input.key('l') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
    }
    finish() {
        const game = this.game;
        this.phase = 'done';
        this.ballR = R_OUT - 13;
        const n = this.resultN;
        this.history.unshift(n);
        this.history = this.history.slice(0, 12);
        const bet = this.sel;
        const payout = game.rules.call('RoulettePayout', bet.id, n);
        const won = payout > 0;
        const refunded = !won && n === 0 && bet.pays === 1 && game.change('useCharm', 'green-token');
        const profit = won ? this.wager * payout : refunded ? 0 : -this.wager;
        const note = `${n} on ${bet.label.toLowerCase()}`;
        audio.diceHit(1);
        const net = game.settle('roulette', profit, refunded ? `${note} · Green Token` : note);
        const name = `${n} ${n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black'}`;
        if (won) {
            const big = bet.pays >= 35;
            if (big) {
                audio.jackpot();
                game.flash(P.amber4, 0.15);
                game.shake(5, 0.5);
            } else audio.win(bet.pays >= 2);
            game.coinBurst(WX + WS / 2, WY + WS / 2, big ? 120 : 35);
            game.float(`+${money(net)}`, WX + WS / 2, WY + 10, P.amber4);
            this.say(big ? 'Mon Dieu. The number. The actual number.' : 'The wheel smiles on you.');
            this.result = {
                title: big ? 'STRAIGHT UP!!' : 'WINNER',
                sub: `${name} · +${money(net)}`,
                c: P.amber4,
                t: 0
            };
        } else if (refunded) {
            audio.push();
            this.say('Green Token used. Take back your stake.');
            this.result = {
                title: 'STAKE RETURNED',
                sub: `Green Token · ${money(this.wager)} back`,
                c: P.green4,
                t: 0
            };
        } else {
            audio.lose();
            game.shake(3, 0.3);
            this.say(n === 0 ? 'Zero. The house thanks you.' : 'Not tonight, monsieur.');
            this.result = {
                title: n === 0 ? 'GREEN ZERO' : 'NO LUCK',
                sub: `${name} · ${money(net)}`,
                c: P.red3,
                t: 0
            };
        }
    }
    leave() {
        audio.back();
        this.game.go(()=>new FloorScene(this.game, false, 'roulette'));
    }
    renderWheel() {
        const d = this.img.data;
        const rgb = (hex)=>[
                parseInt(hex.slice(1, 3), 16),
                parseInt(hex.slice(3, 5), 16),
                parseInt(hex.slice(5, 7), 16)
            ];
        const pal = {
            wood: rgb(P.wood2),
            woodD: rgb(P.wood1),
            gold: rgb(P.amber3),
            goldD: rgb(P.amber1),
            red: rgb(P.red2),
            black: rgb(P.ink0),
            green: rgb(P.green2),
            cone: rgb(P.wood1),
            coneL: rgb(P.wood2)
        };
        for(let i = 0; i < WS * WS; i++){
            const rr = this.pixRad[i];
            let c = null;
            if (rr <= R_OUT) {
                const a = this.pixAng[i] - this.wheelA;
                const fa = (a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
                const seg = Math.floor(fa / SEG);
                const frac = fa / SEG - seg;
                if (rr > R_OUT - 4) c = rr > R_OUT - 1 ? pal.woodD : pal.wood;
                else if (rr > R_OUT - 15) {
                    const n = ORDER[seg];
                    c = frac < 0.08 ? pal.goldD : n === 0 ? pal.green : REDS.has(n) ? pal.red : pal.black;
                    if (rr > R_OUT - 6 && frac > 0.35 && frac < 0.65) c = n === 0 ? pal.green : pal.gold;
                } else if (rr > R_OUT - 17) c = pal.gold;
                else if (rr > 9) {
                    const spoke = Math.abs(fa * 2 / Math.PI % 1 - 0.5) < 0.04;
                    c = spoke ? pal.gold : rr < 24 ? pal.coneL : pal.cone;
                } else c = rr > 6 ? pal.goldD : pal.gold;
            }
            const o = i * 4;
            if (c) {
                d[o] = c[0];
                d[o + 1] = c[1];
                d[o + 2] = c[2];
                d[o + 3] = 255;
            } else d[o + 3] = 0;
        }
        this.wheelCtx.putImageData(this.img, 0, 0);
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        g.rect(0, 15, W, BAR_Y - 15, P.green0);
        g.alpha(0.6, ()=>g.disc(270, 90, 130, P.green1));
        g.rect(0, 15, W, 10, P.ink1);
        g.alpha(0.5, ()=>g.disc(WX + WS / 2 + 3, WY + WS / 2 + 4, R_OUT + 3, P.ink0));
        g.disc(WX + WS / 2, WY + WS / 2, R_OUT + 3, P.wood0);
        this.renderWheel();
        g.sprite(this.wheelCv, WX, WY);
        const bx = WX + WS / 2 + Math.cos(this.ballA) * this.ballR;
        const by = WY + WS / 2 + Math.sin(this.ballA) * this.ballR;
        g.rect(bx - 1, by - 1, 3, 3, P.bone);
        g.px(bx - 1, by - 1, '#ffffff');
        g.px(WX + WS / 2, WY - 2, P.amber4);
        game.tip('rw-wheel', WX, WY, WS, WS, 'A European wheel: 37 pockets, one green zero. Every pocket is equally likely.');
        for (const b of this.bets){
            const [x, y, w, h] = b.rect;
            const n = b.id.startsWith('n') ? Number(b.id.slice(1)) : -1;
            let body = P.green1;
            if (n >= 0) body = colorOf(n);
            if (b.id === 'eRED') body = P.red1;
            if (b.id === 'eBLACK') body = P.ink1;
            const sel = this.sel?.id === b.id;
            const hover = this.phase === 'bet' && game.hot(x, y, w, h, `rb-${b.id}`);
            game.tip(`rbt-${b.id}`, x, y, w, h, `${b.label}: pays ${b.pays} to 1. ${b.pays === 35 ? 'A one in 37 shot.' : b.pays === 2 ? 'Twelve numbers covered.' : 'Eighteen numbers. Zero loses.'}`);
            g.rect(x, y, w, h, hover ? P.ink3 : body);
            g.frame(x, y, w, h, P.green3);
            const label = n >= 0 ? String(n) : b.label;
            const labelX = x + Math.floor((w - measure(label, 1, 'sm')) / 2);
            const labelY = y + Math.floor((h - SM_H) / 2);
            g.text(label, labelX, labelY, n >= 0 ? P.bone : P.pale, { size: 'sm' });
            if (sel) {
                g.alpha(0.72 + Math.sin(t * 6) * 0.2, ()=>g.frame(x, y, w, h, P.amber4));
            }
            if (hover && game.input.pressed) {
                game.input.consume();
                this.sel = b;
                audio.chip(1.1);
            }
            if (this.phase === 'done' && n >= 0 && n === this.resultN) {
                g.alpha(0.5 + Math.sin(t * 8) * 0.4, () => g.frame(x, y, w, h, P.amber4));
            }
        }
        g.text('YOUR BET', BX - 16, 112, P.green3, {
            size: 'sm'
        });
        g.text(this.sel ? `${this.sel.label} · Pays ${this.sel.pays} to 1` : 'Click the board', BX - 16, 120, P.amber4);
        g.text('LAST SPINS', BX - 16, 136, P.green3, {
            size: 'sm'
        });
        this.history.forEach((n, i)=>{
            const x = BX - 16 + i * 16;
            g.rect(x, 144, 14, 10, colorOf(n));
            g.frame(x, 144, 14, 10, i === 0 ? P.amber3 : P.green2);
            g.text(String(n), x + 7, 146, P.bone, {
                align: 'center',
                size: 'sm'
            });
        });
        game.tip('rw-hist', BX - 16, 134, 200, 22, 'Recent results. They mean nothing. The wheel has no memory.');
        if (this.phase === 'done' && this.resultN >= 0) {
            const c = colorOf(this.resultN);
            g.disc(WX + WS / 2, WY + WS / 2, 11, c === P.ink0 ? P.ink2 : c);
            g.text(String(this.resultN), WX + WS / 2, WY + WS / 2 - 3, P.bone, {
                align: 'center'
            });
        }
        if (this.quip.t > 0) g.alpha(clamp(this.quip.t * 3, 0, 1), ()=>bubble(g, 62, 172, `Roux: ${this.quip.text}`, 108));
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            if (game.button('spin', 302, BAR_Y + 5, 76, 28, 'Spin', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: !this.sel || this.bet <= 0 || r.hands <= 0,
                tip: this.sel ? `Spin the wheel. A win on ${this.sel.label.toLowerCase()} pays ${money(this.bet * (this.sel.pays + 1))}.` : 'Pick a bet on the board first.'
            })) this.spin();
            if (game.button('leave', 4, 16, 54, 11, 'Leave', {
                key: 'l',
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'spin') g.text('The ball is in the wheel...', W / 2, BAR_Y + 15, P.fog, {
                align: 'center'
            });
            else {
                const more = r.hands > 0 && r.cash > 0;
                if (more && game.button('re', 8, BAR_Y + 6, 150, 26, `Again · ${r.hands} left`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'gold'
                })) {
                    this.phase = 'bet';
                    this.bet = clampBet(game, this.bet);
                    this.result = null;
                    audio.select();
                }
                if (game.button('back', more ? 164 : 8, BAR_Y + 6, more ? 110 : 200, 26, more ? 'Back to floor' : r.hands <= 0 ? 'Dawn · Leave' : 'Broke · Leave', {
                    key: 'l',
                })) this.leave();
            }
        }
        if (this.result && this.result.t > 0.4) banner(g, this.result.t - 0.4, this.result.title, this.result.sub, this.result.c);
    }
}
