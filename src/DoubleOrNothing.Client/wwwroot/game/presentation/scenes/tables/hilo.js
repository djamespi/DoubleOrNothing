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
        text: 'HIGHER OR LOWER, HONEY. THAT IS THE WHOLE GAME.',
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
                text: 'I SHOW YOU A CARD. YOU CALL WHETHER THE NEXT ONE IS HIGHER OR LOWER. ACES ARE HIGH, TWOS ARE LOW.',
                rect: [
                    CUR.x - 4,
                    CUR.y - 4,
                    CARD_W + 8,
                    CARD_H + 8
                ]
            },
            {
                title: 'THE ODDS',
                text: 'EACH CALL SHOWS ITS MULTIPLIER. LONG SHOTS PAY MORE. A CARD OF THE SAME RANK IS A FREE PUSH.'
            },
            {
                title: 'STACK IT UP',
                text: 'EVERY RIGHT CALL MULTIPLIES THE POT. ONE WRONG CALL AND THE WHOLE POT IS GONE.',
                rect: [
                    290,
                    20,
                    88,
                    152
                ]
            },
            {
                title: 'CASH OR SKIP',
                text: 'CASH OUT ANY TIME AFTER YOUR FIRST RIGHT CALL. SKIP SWAPS A NASTY MIDDLE CARD, ONCE PER ROUND.'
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
        this.say(this.cur.v >= 12 ? 'A HIGH ONE. LOWER IS THE SAFE CALL.' : this.cur.v <= 4 ? 'A LOW ONE. HIGHER LOOKS GOOD.' : 'RIGHT IN THE MIDDLE. TRICKY.');
    }
    call(gs) {
        this.guess = gs;
        this.next = this.game.rules.json('DrawCard');
        this.flipT = 0;
        this.phase = 'reveal';
        audio.card();
        if (gs === 'skip') {
            this.skipped = true;
            this.say('FINE. A FRESH CARD, ON THE HOUSE.');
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
        if (outcome === 'push') {
            audio.push();
            this.say('SAME RANK. A PUSH. CALL AGAIN.');
            this.history.push(this.cur);
            this.cur = n;
            this.next = null;
            this.slideT = 0;
            this.phase = 'call';
            return;
        }
        if (outcome === 'loss') {
            const net = game.settle('hilo', -this.wager, `WRONG AT ${this.calls}`);
            audio.lose();
            game.shake(4, 0.3);
            game.flash(P.red2, 0.12);
            game.float(money(net), 334, 120, P.red3);
            this.say('OH, HONEY. NO.');
            this.result = {
                title: 'WRONG CALL',
                sub: `POT LOST · ${money(net)}`,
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
        this.say(this.calls >= 4 ? 'YOU ARE ON FIRE. DO NOT GET GREEDY.' : 'RIGHT CALL. THE POT GROWS.');
        if (this.calls >= MAX_CALLS) return this.cashOut('PERFECT TEN!');
        this.phase = 'call';
    }
    cashOut(title = 'CASHED OUT') {
        const game = this.game;
        const net = game.settle('hilo', this.pot - this.wager, `${this.calls} CALLS`);
        audio.win(this.pot >= this.wager * 4);
        game.coinBurst(334, 120, Math.min(90, 20 + this.calls * 8));
        game.float(`+${money(net)}`, 334, 110, P.amber4);
        this.say('SMART GIRL KNOWS WHEN TO STAND UP.');
        this.result = {
            title,
            sub: `${this.calls} RIGHT CALLS · +${money(net)}`,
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
        if (this.game.input.key('escape') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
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
        g.text('ACES HIGH · SAME RANK PUSHES', 150, 117, P.green2, {
            align: 'center',
            size: 'sm'
        });
        g.rect(18, 50, 30, 42, P.ink0);
        for(let i = 0; i < 4; i++)g.sprite(cardBack(), 21 - i, 52 - i);
        game.tip('hl-deck', 16, 46, 34, 48, 'AN ENDLESS SHOE. EVERY CARD IS DRAWN FRESH, SO ANY RANK CAN COME AT ANY TIME.');
        const sk = ease.outCubic(this.slideT);
        const cx = Math.round(NXT.x + (CUR.x - NXT.x) * sk);
        this.card(g, this.cur, this.phase === 'bet' ? CUR.x : cx, CUR.y, this.phase !== 'bet');
        g.text('NOW', CUR.x + 12, CUR.y - 9, P.green3, {
            align: 'center',
            size: 'sm'
        });
        game.tip('hl-cur', CUR.x, CUR.y, CARD_W, CARD_H, `THE CARD TO BEAT. HIGHER PAYS X${this.hiOdds || '-'}, LOWER PAYS X${this.loOdds || '-'}.`);
        g.frame(NXT.x - 2, NXT.y - 2, CARD_W + 4, CARD_H + 4, P.green2);
        g.text('NEXT', NXT.x + 12, NXT.y - 9, P.green3, {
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
        g.text('POT', 334, 26, P.fog, {
            align: 'center'
        });
        const potShown = this.phase === 'bet' ? this.bet : this.pot;
        g.text(money(potShown), 334, 37, P.amber4, {
            align: 'center',
            scale: 2
        });
        drawChipStack(g, 334, 82, potShown);
        g.text(`CALLS ${this.calls}/${MAX_CALLS}`, 334, 92, P.pale, {
            align: 'center'
        });
        for(let i = 0; i < MAX_CALLS; i++){
            const on = i < this.calls;
            g.rect(298 + i * 7, 104, 5, 8, on ? P.teal : P.ink2);
            if (on) g.rect(298 + i * 7, 104, 5, 1, '#9ef0e8');
        }
        game.tip('hl-pot', 290, 20, 88, 100, 'YOUR POT. EVERY RIGHT CALL MULTIPLIES IT. CASH OUT TO KEEP IT. TEN RIGHT CALLS CASHES OUT FOR YOU.');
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
        if (this.quip.t > 0) g.alpha(clamp(this.quip.t * 3, 0, 1), ()=>bubble(g, 214, 132 - 20, `PEARL: ${this.quip.text}`, 140));
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            if (game.button('deal', 302, BAR_Y + 5, 76, 28, 'DEAL', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: this.bet <= 0 || r.hands <= 0,
                tip: 'FLIP THE FIRST CARD AND START CALLING.'
            })) this.start();
            if (game.button('leave', 6, 18, 54, 13, 'LEAVE', {
                key: 'escape',
                cap: 'ESC'
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'call') {
                const hi = this.hiOdds;
                const lo = this.loOdds;
                if (game.button('hi', 8, BAR_Y + 6, 92, 26, `HIGHER X${hi || '-'}`, {
                    key: 'arrowup',
                    cap: '↑',
                    tone: 'green',
                    disabled: !hi,
                    tip: `BET THE NEXT CARD BEATS ${this.cur.rank}. ${14 - this.cur.v} RANKS ARE HIGHER.`
                })) this.call('hi');
                if (game.button('lo', 104, BAR_Y + 6, 92, 26, `LOWER X${lo || '-'}`, {
                    key: 'arrowdown',
                    cap: '↓',
                    tone: 'red',
                    disabled: !lo,
                    tip: `BET THE NEXT CARD IS UNDER ${this.cur.rank}. ${this.cur.v - 2} RANKS ARE LOWER.`
                })) this.call('lo');
                if (game.button('cash', 200, BAR_Y + 6, 112, 26, `CASH ${money(this.pot)}`, {
                    key: 'c',
                    tone: 'gold',
                    disabled: this.calls === 0,
                    tip: 'TAKE THE POT AND WALK. NEEDS ONE RIGHT CALL FIRST.'
                })) this.cashOut();
                if (game.button('skip', 316, BAR_Y + 6, 62, 26, 'SKIP', {
                    key: 'k',
                    disabled: this.skipped,
                    tip: 'SWAP THE CURRENT CARD FOR A NEW ONE. ONCE PER ROUND, FREE.'
                })) this.call('skip');
            } else if (this.phase === 'reveal') {
                g.text('THE CARD TURNS...', W / 2, BAR_Y + 15, P.fog, {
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
                    this.result = null;
                    this.history = [];
                    this.calls = 0;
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
