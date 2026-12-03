import { audio } from '../../../engine/audio.js';
import { W, clamp, ease } from '../../../engine/gfx.js';
import { P } from '../../../engine/palette.js';
import { CARD_H, CARD_W, cardBack, cardSprite, drawChipStack } from '../../art.js';
import { BAR_Y, barBase, betRail, clampBet } from '../../bet-controls.js';
import { banner, bubble } from '../../overlays.js';
import { config, money } from '../../game-catalog.js';
import { FloorScene } from '../floor.js';
const MAX_CALLS = 10;
const odds = (ranks)=>config.hiLoOdds[ranks];
const CUR = {
    x: 132,
    y: 56
};
const NXT = {
    x: 214,
    y: 56
};
export class HiLoScene {
    game;
    hud = true;
    t = 0;
    phase = 'bet';
    bet;
    wager = 0;
    pot = 0;
    calls = 0;
    skipped = false;
    cur;
    next = null;
    guess = null;
    flipT = 0;
    slideT = 1;
    history = [];
    quip = {
        text: 'Higher or lower, honey. That is the whole game.',
        t: 4
    };
    result = null;
    constructor(game){
        this.game = game;
        this.bet = clampBet(game, 25);
        this.cur = game.rules.json('DrawCard');
    }
    enter() {
        audio.music('parlor');
        audio.rain(0.15, true);
        this.game.tutorial('hilo', 'pearl', [
            {
                title: 'HIGHER OR LOWER',
                text: 'I show you a card. You call whether the next one is higher or lower. Aces are high, twos are low.',
                rect: [
                    CUR.x - 4,
                    CUR.y - 4,
                    CARD_W + 8,
                    CARD_H + 8
                ]
            },
            {
                title: 'THE ODDS',
                text: 'Each call shows its multiplier. Long shots pay more. A card of the same rank is a free push.'
            },
            {
                title: 'STACK IT UP',
                text: 'Every right call multiplies the pot. One wrong call and the whole pot is gone.',
                rect: [
                    290,
                    20,
                    88,
                    152
                ]
            },
            {
                title: 'CASH OR SKIP',
                text: 'Cash out any time after your first right call. Skip swaps a nasty middle card, once per round.'
            }
        ]);
    }
    say(text) {
        this.quip = {
            text,
            t: 3.2
        };
    }
    get hiOdds() {
        return odds(14 - this.cur.v);
    }
    get loOdds() {
        return odds(this.cur.v - 2);
    }
    start() {
        const r = this.game.run;
        if (this.bet <= 0 || this.bet > r.cash) return;
        this.wager = this.bet;
        this.pot = this.bet;
        this.calls = 0;
        this.skipped = false;
        this.history = [];
        this.result = null;
        this.cur = this.game.rules.json('DrawCard');
        this.slideT = 0;
        this.phase = 'call';
        audio.chip(1);
        audio.card();
        this.say(this.cur.v >= 12 ? 'A high one. Lower is the safe call.' : this.cur.v <= 4 ? 'A low one. Higher looks good.' : 'Right in the middle. Tricky.');
    }
    call(gs) {
        this.guess = gs;
        this.next = this.game.rules.json('DrawCard');
        this.flipT = 0;
        this.phase = 'reveal';
        audio.card();
        if (gs === 'skip') {
            this.skipped = true;
            this.say('Fine. A fresh card, on the house.');
        }
    }
    resolve() {
        const game = this.game;
        const n = this.next;
        const gs = this.guess;
        const outcome = game.rules.call('HiLoResult', this.cur.v, n.v, gs);
        if (outcome === 'skip') {
            this.cur = n;
            this.next = null;
            this.phase = 'call';
            this.slideT = 0;
            return;
        }
        const saved = outcome === 'loss' && game.change('useCharm', 'second-chance');
        if (outcome === 'push' || saved) {
            if (saved) {
                audio.sparkle();
                this.say('Second Chance used. Your pot stays.');
            } else {
                audio.push();
                this.say('Same rank. A push. Call again.');
            }
            this.history.push(this.cur);
            this.cur = n;
            this.next = null;
            this.slideT = 0;
            this.phase = 'call';
            return;
        }
        if (outcome === 'loss') {
            const net = game.settle('hilo', -this.wager, `Wrong at ${this.calls}`);
            audio.lose();
            game.shake(4, 0.3);
            game.flash(P.red2, 0.12);
            game.float(money(net), 334, 120, P.red3);
            this.say('Oh, honey. No.');
            this.result = {
                title: 'WRONG CALL',
                sub: `Pot lost · ${money(net)}`,
                c: P.red3,
                t: 0
            };
            this.phase = 'done';
            return;
        }
        const m = gs === 'hi' ? this.hiOdds : this.loOdds;
        this.pot = game.rules.call('GrowHiLoPot', this.pot, this.cur.v, gs);
        this.calls++;
        audio.rungUp(Math.min(6, this.calls));
        game.burst(NXT.x + 12, NXT.y + 17, 16, [
            P.teal,
            P.bone,
            P.amber4
        ], 1.6);
        game.float(`X${m}`, NXT.x + 12, NXT.y - 6, P.teal);
        this.history.push(this.cur);
        this.cur = n;
        this.next = null;
        this.slideT = 0;
        this.say(this.calls >= 4 ? 'You are on fire. Do not get greedy.' : 'Right call. The pot grows.');
        if (this.calls >= MAX_CALLS) return this.cashOut('PERFECT TEN!');
        this.phase = 'call';
    }
    cashOut(title = 'CASHED OUT') {
        const game = this.game;
        const net = game.settle('hilo', this.pot - this.wager, `${this.calls} calls`);
        audio.win(this.pot >= this.wager * 4);
        game.coinBurst(334, 120, Math.min(90, 20 + this.calls * 8));
        game.float(`+${money(net)}`, 334, 110, P.amber4);
        this.say('Smart girl knows when to stand up.');
        this.result = {
            title,
            sub: `${this.calls} right calls · +${money(net)}`,
            c: P.amber4,
            t: 0
        };
        this.phase = 'done';
    }
    update(dt) {
        this.t += dt;
        this.quip.t -= dt;
        this.slideT = Math.min(1, this.slideT + dt * 3.5);
        if (this.result) this.result.t += dt;
        if (this.phase === 'reveal') {
            this.flipT += dt * 2.4;
            if (this.flipT >= 1.25) this.resolve();
        }
        if (this.game.input.key('l') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
    }
    leave() {
        audio.back();
        this.game.go(()=>new FloorScene(this.game, false, 'hilo'));
    }
    card(g, c, x, y, up, flip = 1) {
        const sc = flip < 1 ? Math.abs(Math.cos(flip * Math.PI)) : 1;
        const w = Math.max(1, Math.round(CARD_W * sc));
        const showFace = flip < 1 ? flip >= 0.5 : up;
        const dx = Math.round(x + (CARD_W - w) / 2);
        g.alpha(0.45, ()=>g.rect(dx + 2, y + 3, w, CARD_H, P.ink0));
        g.ctx.drawImage(showFace && c ? cardSprite(c.rank, c.suit) : cardBack(), dx, y, w, CARD_H);
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        g.rect(0, 15, W, BAR_Y - 15, P.green0);
        g.ctx.save();
        g.ctx.beginPath();
        g.ctx.rect(0, 36, 286, BAR_Y - 36);
        g.ctx.clip();
        g.alpha(0.7, ()=>g.disc(150, 100, 140, P.green1));
        g.ctx.restore();
        g.rect(0, 15, W, 20, P.ink1);
        g.glow(150, 25, 40, P.teal, 0.05, 3);
        this.drawPearl(g);
        g.rect(0, 34, 286, 3, P.wood2);
        g.rect(0, 34, 286, 1, P.amber2);
        g.text('MIDNIGHT HI-LO', 150, 100, P.green2, {
            scale: 2,
            align: 'center'
        });
        g.text('Aces high · Same rank pushes', 150, 117, P.green2, {
            align: 'center',
            size: 'sm'
        });
        g.rect(18, 50, 30, 42, P.ink0);
        for(let i = 0; i < 4; i++)g.sprite(cardBack(), 21 - i, 52 - i);
        game.tip('hl-deck', 16, 46, 34, 48, 'An endless shoe. Every card is drawn fresh, so any rank can come at any time.');
        const sk = ease.outCubic(this.slideT);
        const cx = Math.round(NXT.x + (CUR.x - NXT.x) * sk);
        this.card(g, this.cur, this.phase === 'bet' ? CUR.x : cx, CUR.y, this.phase !== 'bet');
        g.text('Now', CUR.x + 12, CUR.y - 9, P.green3, {
            align: 'center',
            size: 'sm'
        });
        game.tip('hl-cur', CUR.x, CUR.y, CARD_W, CARD_H, `The card to beat. Higher pays x${this.hiOdds || '-'}, lower pays x${this.loOdds || '-'}.`);
        g.frame(NXT.x - 2, NXT.y - 2, CARD_W + 4, CARD_H + 4, P.green2);
        g.text('Next', NXT.x + 12, NXT.y - 9, P.green3, {
            align: 'center',
            size: 'sm'
        });
        if (this.next) this.card(g, this.next, NXT.x, NXT.y, true, Math.min(1, this.flipT));
        if (this.phase === 'call' || this.phase === 'reveal') {
            const a = this.phase === 'call' ? 0.5 + Math.sin(t * 4) * 0.3 : 0;
            g.alpha(a, ()=>g.text('?', NXT.x + 12, NXT.y + 13, P.green3, {
                    align: 'center',
                    scale: 2
                }));
        }
        this.history.slice(-9).forEach((c, i)=>{
            g.alpha(0.85, ()=>g.sprite(cardSprite(c.rank, c.suit), 20 + i * 14, 126));
        });
        if (this.history.length) g.text('PAST CARDS', 20, 120, P.green2, {
            size: 'sm'
        });
        g.panel(290, 20, 88, 152, P.ink0, P.ink3, P.ink2);
        g.text('Pot', 334, 26, P.fog, {
            align: 'center'
        });
        const potShown = this.phase === 'bet' ? this.bet : this.pot;
        g.text(money(potShown), 334, 37, P.amber4, {
            align: 'center',
            scale: 2
        });
        drawChipStack(g, 334, 82, potShown);
        g.text(`Calls ${this.calls}/${MAX_CALLS}`, 334, 92, P.pale, {
            align: 'center'
        });
        for(let i = 0; i < MAX_CALLS; i++){
            const on = i < this.calls;
            g.rect(298 + i * 7, 104, 5, 8, on ? P.teal : P.ink2);
            if (on) g.rect(298 + i * 7, 104, 5, 1, '#9ef0e8');
        }
        game.tip('hl-pot', 290, 20, 88, 100, 'Your pot. Every right call multiplies it. Cash out to keep it. Ten right calls cashes out for you.');
        if (this.phase === 'call') {
        g.text('IF YOU WIN', 334, 120, P.slate, {
                align: 'center',
                size: 'sm'
            });
            g.text(`HI ${this.hiOdds ? money(Math.round(this.pot * this.hiOdds)) : '---'}`, 334, 130, P.green4, {
                align: 'center'
            });
            g.text(`LO ${this.loOdds ? money(Math.round(this.pot * this.loOdds)) : '---'}`, 334, 141, P.green4, {
                align: 'center'
            });
        }
        if (this.quip.t > 0) g.alpha(clamp(this.quip.t * 3, 0, 1), ()=>bubble(g, 214, 132 - 20, `Pearl: ${this.quip.text}`, 140));
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            if (game.button('deal', 302, BAR_Y + 5, 76, 28, 'Deal', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: this.bet <= 0 || r.hands <= 0,
                tip: 'Flip the first card and start calling.'
            })) this.start();
            if (game.button('leave', 6, 18, 54, 13, 'Leave', {
                key: 'l',
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'call') {
                const hi = this.hiOdds;
                const lo = this.loOdds;
                if (game.button('hi', 8, BAR_Y + 6, 92, 26, `Higher x${hi || '-'}`, {
                    key: 'arrowup',
                    cap: '↑',
                    tone: 'green',
                    disabled: !hi,
                    tip: `Bet the next card beats ${this.cur.rank}. ${14 - this.cur.v} ranks are higher.`
                })) this.call('hi');
                if (game.button('lo', 104, BAR_Y + 6, 92, 26, `Lower x${lo || '-'}`, {
                    key: 'arrowdown',
                    cap: '↓',
                    tone: 'red',
                    disabled: !lo,
                    tip: `Bet the next card is under ${this.cur.rank}. ${this.cur.v - 2} ranks are lower.`
                })) this.call('lo');
                if (game.button('cash', 200, BAR_Y + 6, 112, 26, `Cash ${money(this.pot)}`, {
                    key: 'c',
                    tone: 'gold',
                    disabled: this.calls === 0,
                    tip: 'Take the pot and walk. Needs one right call first.'
                })) this.cashOut();
                if (game.button('skip', 316, BAR_Y + 6, 62, 26, 'Skip', {
                    key: 'k',
                    disabled: this.skipped,
                    tip: 'Swap the current card for a new one. Once per round, free.'
                })) this.call('skip');
            } else if (this.phase === 'reveal') {
                g.text('The card turns...', W / 2, BAR_Y + 15, P.fog, {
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
                    this.history = [];
                    this.calls = 0;
                    audio.select();
                }
                if (game.button('back', more ? 164 : 8, BAR_Y + 6, more ? 110 : 200, 26, more ? 'Back to floor' : r.hands <= 0 ? 'Dawn · Leave table' : 'Broke · Leave', {
                    key: 'l',
                })) this.leave();
            }
        }
        if (this.result) banner(g, this.result.t, this.result.title, this.result.sub, this.result.c);
    }
    drawPearl(g) {
        const t = this.t;
        const cx = 150;
        const breathe = Math.round(Math.sin(t * 1.3) * 0.6);
        for(let y = 27; y < 35; y++){
            const w = 30 + (y - 27) * 2;
            g.rect(cx - w / 2, y + breathe, w, 1, P.ink0);
            g.px(cx + w / 2 - 1, y + breathe, P.teal);
        }
        for(let i = 0; i < 5; i++)g.px(cx - 4 + i * 2, 28 + breathe, P.bone);
        g.rect(cx - 5, 16, 10, 12, P.ink0);
        g.rect(cx - 7, 15, 14, 5, P.ink0);
        g.rect(cx - 8, 17, 3, 9, P.ink0);
        g.rect(cx + 5, 17, 3, 9, P.ink0);
        for(let y = 16; y < 27; y++)g.px(cx + 7, y, P.teal);
        g.px(cx - 2, 21, P.bone);
        g.px(cx + 2, 21, P.bone);
        g.rect(cx - 1, 24, 3, 1, P.red2);
        g.px(cx - 4, 15, P.bone);
    }
}
