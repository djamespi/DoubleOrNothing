import { audio } from '../../../engine/audio.js';
import { W, clamp, ease } from '../../../engine/gfx.js';
import { P } from '../../../engine/palette.js';
import { icon, symSprite } from '../../art.js';
import { BAR_Y, barBase, betRail, clampBet } from '../../bet-controls.js';
import { banner } from '../../overlays.js';
import { config, money } from '../../game-catalog.js';
import { FloorScene } from '../floor.js';
const STRIP = config.slotStrip;
const N = STRIP.length;
const PAY = config.slotPayouts;
const ORDER = [
    'crown',
    'seven',
    'bar',
    'gem',
    'bell',
    'clover',
    'cherry'
];
const MX = 192;
const REEL_X = [
    138,
    178,
    218
];
const REEL_W = 34;
const WIN_Y = 70;
const WIN_H = 58;
const MID = WIN_Y + WIN_H / 2;
const GAP = 21;
const wrapI = (i)=>(Math.round(i) % N + N) % N;
export class SlotsScene {
    game;
    hud = true;
    t = 0;
    phase = 'bet';
    bet;
    wager = 0;
    respinCost = 0;
    respun = false;
    reels = [
        0,
        4,
        7
    ].map((p)=>({
            pos: p,
            spinning: false,
            speed: 0,
            from: p,
            to: p,
            stopT: -1,
            stopAt: 0,
            held: false
        }));
    lever = 0;
    leverT = -1;
    tickAcc = 0;
    winFlash = 0;
    suspense = false;
    result = null;
    lastPay = 0;
    constructor(game){
        this.game = game;
        this.bet = clampBet(game, 25);
    }
    enter() {
        audio.music('parlor');
        audio.rain(0.15, true);
        this.game.tutorial('slots', 'sal', [
            {
                title: 'PULL THE LEVER',
                text: 'Set your stake, then pull the lever or press Space. Every pull costs one candle.',
                rect: [
                    270,
                    40,
                    28,
                    90
                ]
            },
            {
                title: 'THE PAYLINE',
                text: 'Only the middle row counts. Three of a kind pays big. Any pair pays a little.',
                rect: [
                    REEL_X[0] - 6,
                    WIN_Y - 4,
                    3 * REEL_W + 20,
                    WIN_H + 8
                ]
            },
            {
                title: 'HOLD AND RESPIN',
                text: 'After a spin, hold the reels you like and respin the rest once, for half your stake. Great for chasing the third match.'
            },
            {
                title: 'THE JACKPOT',
                text: 'Every spin feeds the jackpot. Three crowns pay 50x plus the whole pot.',
                rect: [
                    6,
                    20,
                    98,
                    156
                ]
            }
        ]);
    }
    idx() {
        return this.reels.map((r)=>r.pos);
    }
    pull() {
        const r = this.game.run;
        if (this.phase !== 'bet') return;
        if (this.bet <= 0 || this.bet > r.cash) return;
        this.wager = this.bet;
        this.respinCost = Math.max(5, Math.round(this.wager * 0.5));
        this.respun = false;
        this.result = null;
        this.reels.forEach((rl)=>rl.held = false);
        this.game.change('growJackpot', null, this.wager);
        this.spin();
    }
    spin() {
        this.phase = 'spin';
        this.leverT = 0;
        audio.lever();
        const targets = this.game.rules.call('SpinReels', this.reels.map((rl)=>rl.held ? rl.pos : -1));
        const s0 = STRIP[wrapI(targets[0])];
        const s1 = STRIP[wrapI(targets[1])];
        this.suspense = !this.reels[2].held && s0 === s1;
        let k = 0;
        this.reels.forEach((rl, i)=>{
            if (rl.held) return;
            rl.spinning = true;
            rl.speed = 18 + i * 2;
            rl.stopT = -1;
            rl.to = targets[i];
            rl.stopAt = this.t + 0.55 + k * 0.42 + (i === 2 && this.suspense ? 0.9 : 0);
            k++;
        });
    }
    update(dt) {
        this.t += dt;
        this.winFlash = Math.max(0, this.winFlash - dt);
        if (this.result) this.result.t += dt;
        if (this.leverT >= 0) {
            this.leverT += dt;
            this.lever = this.leverT < 0.15 ? this.leverT / 0.15 : Math.max(0, 1 - (this.leverT - 0.15) / 0.35);
            if (this.leverT > 0.5) this.leverT = -1;
        }
        let anySpin = false;
        this.reels.forEach((rl, i)=>{
            if (!rl.spinning) return;
            anySpin = true;
            if (rl.stopT < 0) {
                const slow = i === 2 && this.suspense && this.t > rl.stopAt - 0.9;
                rl.pos += (slow ? 9 : rl.speed) * dt;
                if (this.t >= rl.stopAt) {
                    rl.stopT = 0;
                    rl.from = rl.pos;
                    let target = rl.to;
                    while(target < rl.pos + 2)target += N;
                    rl.to = target;
                }
            } else {
                rl.stopT = Math.min(1, rl.stopT + dt / 0.38);
                rl.pos = rl.from + (rl.to - rl.from) * ease.outBack(rl.stopT);
                if (rl.stopT >= 1) {
                    rl.spinning = false;
                    rl.pos = wrapI(rl.to);
                    audio.reelStop(i);
                    this.game.shake(1, 0.08);
                }
            }
        });
        if (anySpin) {
            this.tickAcc += dt;
            if (this.tickAcc > (this.suspense ? 0.11 : 0.07)) {
                this.tickAcc = 0;
                audio.tick();
            }
        }
        if (this.phase === 'spin' && !anySpin && this.leverT < 0) this.afterSpin();
        if (this.game.input.key('escape') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
    }
    afterSpin() {
        const ev = this.game.rules.slots(this.idx().map(wrapI), this.wager, this.game.run.jackpot);
        if (ev.kind === 'three' || ev.kind === 'jackpot') return this.collect();
        if (this.respun && this.game.run.charms.magnet <= 0) return this.collect();
        if (!this.respun) {
            const s = this.idx().map((i)=>STRIP[wrapI(i)]);
            this.reels[0].held = s[0] === s[1] || s[0] === s[2];
            this.reels[1].held = s[0] === s[1] || s[1] === s[2];
            this.reels[2].held = s[1] === s[2] || s[0] === s[2];
        }
        this.phase = 'hold';
    }
    collect() {
        const game = this.game;
        const r = game.run;
        const ev = this.game.rules.slots(this.idx().map(wrapI), this.wager, r.jackpot);
        const cost = this.wager + (this.respun ? this.respinCost : 0);
        const profit = ev.pay - cost;
        const label = ev.kind === 'jackpot' ? 'Jackpot' : ev.kind === 'three' ? `3 ${PAY[ev.sym].name.toLowerCase()}` : ev.kind === 'two' ? `2 ${PAY[ev.sym].name.toLowerCase()}` : 'Nothing';
        if (ev.kind === 'jackpot') game.change('resetJackpot');
        const net = game.settle('slots', profit, label);
        this.lastPay = ev.pay;
        this.phase = 'done';
        this.reels.forEach((rl)=>rl.held = false);
        if (ev.kind === 'jackpot') {
            audio.jackpot();
            game.flash(P.amber4, 0.15);
            game.shake(5, 0.6);
            game.coinBurst(MX, MID, 120);
            this.winFlash = 3;
            this.result = {
                title: 'JACKPOT!!!',
                sub: `+${money(net)}`,
                c: P.amber4,
                t: 0
            };
        } else if (net > 0) {
            audio.win(ev.kind === 'three');
            game.coinBurst(MX, MID, ev.kind === 'three' ? 60 : 25);
            this.winFlash = ev.kind === 'three' ? 2 : 1;
            this.result = {
                title: ev.kind === 'three' ? 'THREE OF A KIND' : 'WINNER',
                sub: `${label} · +${money(net)}`,
                c: P.amber4,
                t: 0
            };
        } else if (ev.pay > 0) {
            audio.push();
            this.result = {
                title: 'SMALL MERCY',
                sub: `${label} paid ${money(ev.pay)} · Net ${money(net)}`,
                c: P.pale,
                t: 0
            };
        } else {
            audio.lose();
            game.shake(2, 0.2);
            this.result = {
                title: 'NO DICE',
                sub: `${money(net)}`,
                c: P.red3,
                t: 0
            };
        }
        if (net !== 0) game.float(`${net > 0 ? '+' : ''}${money(net)}`, MX, MID - 20, net > 0 ? P.amber4 : P.red3);
    }
    nudge(i, d) {
        const r = this.game.run;
        if (r.charms.magnet <= 0) return;
        if (!this.game.change('useCharm', 'magnet')) return;
        const rl = this.reels[i];
        rl.spinning = true;
        rl.from = rl.pos;
        rl.to = rl.pos + d;
        rl.stopT = 0;
        rl.held = true;
        audio.sparkle();
        this.game.burst(REEL_X[i] + REEL_W / 2, MID, 12, [
            P.red3,
            P.pale
        ]);
        this.game.after(420, ()=>{
            const ev = this.game.rules.slots(this.idx().map(wrapI), this.wager, r.jackpot);
            if (this.phase === 'hold' && (ev.kind === 'three' || ev.kind === 'jackpot')) this.collect();
        });
    }
    leave() {
        audio.back();
        this.game.go(()=>new FloorScene(this.game, false, 'slots'));
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        const spinning = this.phase === 'spin';
        g.rect(0, 15, W, BAR_Y - 15, P.ink1);
        for(let x = 0; x < W; x += 12)g.dither(x, 15, 4, BAR_Y - 15, P.ink2, 6);
        g.glow(MX, 90, 120, P.amber3, 0.04 + (this.winFlash > 0 ? 0.05 : 0), 4);
        g.rect(0, 160, W, 18, P.ink0);
        const cx0 = MX - 72;
        g.rect(cx0 - 2, 18, 148, 160, P.ink0);
        g.rect(cx0, 20, 144, 158, P.amber1);
        g.rect(cx0 + 4, 24, 136, 150, P.wood1);
        g.rect(cx0, 20, 144, 2, P.amber3);
        g.rect(cx0 + 8, 24, 128, 24, P.red1);
        g.rect(cx0 + 10, 26, 124, 20, P.red0);
        const bulbs = 22;
        for(let i = 0; i < bulbs; i++){
            const on = this.winFlash > 0 ? Math.floor(t * 12) % 2 === 0 : spinning ? (Math.floor(t * 18) + i) % 4 === 0 : (Math.floor(t * 4) + i) % 6 === 0;
            g.px(cx0 + 11 + i * 5.7, 25, on ? P.amber4 : P.amber1);
            g.px(cx0 + 11 + i * 5.7, 46, on ? P.amber4 : P.amber1);
        }
        g.text('GILDED CROWN', MX, 30, P.amber3, {
            align: 'center',
            scale: 1,
            shadow: P.ink0
        });
        g.rect(MX - 40, 39, 80, 1, P.amber1);
        g.text(money(r.jackpot), MX, 50 - 10 + 1, P.red3, {
            align: 'center'
        });
        g.text('JACKPOT', MX, 52, P.fog, {
            align: 'center'
        });
        game.tip('jp', MX - 60, 24, 120, 36, 'The progressive jackpot. Every spin adds to it. Three crowns take it all.');
        g.rect(cx0 + 8, 61, 128, 2, P.amber2);
        g.rect(REEL_X[0] - 5, WIN_Y - 4, 3 * REEL_W + 18, WIN_H + 8, P.ink0);
        this.reels.forEach((rl, i)=>this.drawReel(g, rl, i));
        const lineC = this.winFlash > 0 && Math.floor(t * 10) % 2 ? P.amber4 : P.red3;
        g.rect(REEL_X[0] - 4, MID, 3 * REEL_W + 16, 1, lineC);
        g.text('>', REEL_X[0] - 9, MID - 3, lineC);
        g.text('<', REEL_X[2] + REEL_W + 5, MID - 3, lineC);
        if (this.phase === 'hold') {
            this.reels.forEach((rl, i)=>{
                const x = REEL_X[i];
                if (!this.respun) {
                    if (game.button(`hold${i}`, x, 132, REEL_W, 12, rl.held ? 'Held' : 'Hold', {
                        key: String(i + 1),
                        tone: rl.held ? 'gold' : 'dark',
                        tip: 'Lock this reel so it stays put on the respin.'
                    })) {
                        rl.held = !rl.held;
                        audio.select();
                    }
                }
                if (r.charms.magnet > 0) {
                    if (game.button(`up${i}`, x, 146, 16, 11, '▲', {
                        tone: 'red',
                        tip: 'Brass Magnet: pull the symbol below up onto the line.'
                    })) this.nudge(i, -1);
                    if (game.button(`dn${i}`, x + 18, 146, 16, 11, '▼', {
                        tone: 'red',
                        tip: 'Brass Magnet: pull the symbol above down onto the line.'
                    })) this.nudge(i, 1);
                }
            });
        } else {
            g.rect(cx0 + 30, 140, 84, 14, P.ink0);
            g.rect(cx0 + 32, 142, 80, 10, P.amber0);
            if (this.phase === 'done' && this.lastPay > 0) for(let i = 0; i < 9; i++)g.rect(cx0 + 38 + i * 8, 147 - i % 2, 6, 3, P.amber3);
        }
        g.rect(cx0 + 4, 160, 136, 14, P.amber1);
        g.text('Hold & respin · One per spin', MX, 164, P.amber0, {
            align: 'center'
        });
        const lx = cx0 + 150;
        g.rect(lx - 2, 92, 8, 16, P.ink0);
        g.rect(lx - 1, 93, 6, 14, P.fog);
        const armLen = 44;
        const ang = -Math.PI / 2 + this.lever * Math.PI * 0.85;
        const ex = lx + 2 + Math.cos(ang) * armLen * 0.2;
        const ey = 100 + Math.sin(ang) * armLen;
        g.rect(Math.round(ex), Math.min(100, ey), 2, Math.abs(100 - ey), P.pale);
        g.disc(ex + 1, ey, 5, P.red2);
        g.disc(ex, ey - 1, 2, P.red4);
        const leverHot = this.phase === 'bet' && this.bet > 0 && game.hot(lx - 8, 40, 22, 80, 'lever', 'The lever. Click it to spin. So much more satisfying than a button.');
        if (leverHot) g.alpha(0.4, ()=>g.disc(ex + 1, ey, 8, P.amber3));
        if (leverHot && game.input.pressed) {
            game.input.consume();
            this.pull();
        }
        g.panel(6, 20, 98, 156, P.ink0, P.ink3, P.ink2);
        g.text('PAYS', 55, 25, P.amber3, {
            align: 'center'
        });
        g.text('X3', 76, 25, P.slate, {
            align: 'center'
        });
        g.text('X2', 96, 25, P.slate, {
            align: 'center'
        });
        ORDER.forEach((s, i)=>{
            const y = 36 + i * 19;
            g.sprite(symSprite(s), 10, y);
            g.text(PAY[s].name, 30, y + 6, P.pale);
            g.text(s === 'crown' ? `${PAY[s].three}+JP` : `${PAY[s].three}`, 76, y + 6, s === 'crown' ? P.amber4 : P.bone, {
                align: 'center'
            });
            g.text(`${PAY[s].two}`, 96, y + 6, P.fog, {
                align: 'center'
            });
            game.tip(`pay-${s}`, 8, y, 94, 18, `${PAY[s].name}: three on the line pay ${PAY[s].three}x${s === 'crown' ? ' plus the jackpot' : ''}. Two pay ${PAY[s].two}x.`);
        });
        g.panel(284, 20, 94, 156, P.ink0, P.ink3, P.ink2);
        const info = this.phase === 'hold' ? [
            'Lock reels',
            'then respin',
            `for ${money(this.respinCost)}`,
            '',
            r.charms.magnet > 0 ? 'Or nudge with' : 'Any pair pays.',
            r.charms.magnet > 0 ? 'the magnet ▲▼' : 'Chase the 3rd!'
        ] : [
            'Pull the lever',
            'or press Space.',
            '',
            'Any pair pays.',
            'Three crowns',
            'win the pot.'
        ];
        info.forEach((l, i)=>g.text(l, 331, 30 + i * 10, i < 2 ? P.bone : P.fog, {
                align: 'center'
            }));
        if (r.charms.magnet > 0) {
            g.sprite(icon('magnet'), 300, 150);
            g.text(`Magnet x${r.charms.magnet}`, 312, 151, P.red4);
        }
        const ev = this.game.rules.slots(this.idx().map(wrapI), this.wager || this.bet, r.jackpot);
        if (this.phase === 'hold') {
            g.text('ON THE LINE', 331, 104, P.slate, {
                align: 'center'
            });
            g.text(ev.pay > 0 ? money(ev.pay) : '$0', 331, 116, ev.pay > 0 ? P.amber4 : P.fog, {
                align: 'center',
                scale: 2
            });
        }
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            if (game.button('spin', 302, BAR_Y + 5, 76, 28, 'Spin', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: this.bet <= 0 || r.hands <= 0
            })) this.pull();
            if (game.button('leave', 6, 160, 54, 13, 'Leave', {
                key: 'escape',
                cap: 'ESC'
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'hold') {
                const canRespin = !this.respun && this.reels.some((x)=>x.held) && this.reels.some((x)=>!x.held) && r.cash >= this.wager + this.respinCost;
                if (game.button('take', 8, BAR_Y + 6, 176, 26, ev.pay > 0 ? `Collect ${money(ev.pay)}` : 'Take the loss', {
                    key: 'c',
                    tone: ev.pay > 0 ? 'green' : 'dark'
                })) this.collect();
                if (game.button('respin', 190, BAR_Y + 6, 186, 26, this.respun ? 'Respin used' : `Respin ${money(this.respinCost)}`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'red',
                    disabled: !canRespin,
                    pulse: canRespin
                })) {
                    this.respun = true;
                    audio.chip(1.1);
                    this.spin();
                }
            } else if (this.phase === 'spin') {
                g.text(this.suspense ? 'Come on... Come on...' : 'The drums are spinning...', W / 2, BAR_Y + 15, this.suspense ? P.amber4 : P.fog, {
                    align: 'center'
                });
            } else {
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
                    key: 'escape',
                    cap: 'ESC'
                })) this.leave();
            }
        }
        if (this.result) banner(g, this.result.t, this.result.title, this.result.sub, this.result.c);
    }
    drawReel(g, rl, i) {
        const x = REEL_X[i];
        const ctx = g.ctx;
        g.rect(x, WIN_Y, REEL_W, WIN_H, P.bone);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, WIN_Y, REEL_W, WIN_H);
        ctx.clip();
        const base = Math.floor(rl.pos);
        const frac = rl.pos - base;
        const fast = rl.spinning && rl.stopT < 0;
        for(let j = -2; j <= 2; j++){
            const sym = STRIP[wrapI(base + j)];
            const y = Math.round(MID - 9 + (frac - j) * GAP);
            if (fast) {
                g.alpha(0.35, ()=>g.sprite(symSprite(sym), x + 8, y - 5));
                g.alpha(0.35, ()=>g.sprite(symSprite(sym), x + 8, y + 5));
            }
            g.sprite(symSprite(sym), x + 8, y);
        }
        g.dither(x, WIN_Y, REEL_W, 8, P.ink0, 10);
        g.dither(x, WIN_Y + 8, REEL_W, 6, P.ink0, 4);
        g.dither(x, WIN_Y + WIN_H - 8, REEL_W, 8, P.ink0, 10);
        g.dither(x, WIN_Y + WIN_H - 14, REEL_W, 6, P.ink0, 4);
        ctx.restore();
        if (rl.held && this.phase === 'hold') g.frame(x - 1, WIN_Y - 1, REEL_W + 2, WIN_H + 2, P.amber3);
    }
}
