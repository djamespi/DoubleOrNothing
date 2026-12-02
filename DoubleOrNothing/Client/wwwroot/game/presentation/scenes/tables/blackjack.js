import { audio } from '../../../engine/audio.js';
import { W, clamp, ease } from '../../../engine/gfx.js';
import { P } from '../../../engine/palette.js';
import { CARD_H, CARD_W, cardBack, cardSprite, drawChipStack, icon } from '../../art.js';
import { BAR_Y, barBase, betRail, clampBet } from '../../bet-controls.js';
import { banner, bubble } from '../../overlays.js';
import { money } from '../../game-catalog.js';
import { FloorScene } from '../floor.js';
const SHOE = {
    x: 18,
    y: 48
};
export class BlackjackScene {
    game;
    hud = true;
    t = 0;
    phase = 'bet';
    bet;
    wager = 0;
    deck = [];
    player = [];
    dealer = [];
    timers = [];
    quip = {
        text: 'Place your stake, darling.',
        t: 4
    };
    result = null;
    constructor(game){
        this.game = game;
        this.bet = clampBet(game, 25);
        this.shuffle();
    }
    enter() {
        audio.music('parlor');
        audio.rain(0.15, true);
        this.game.tutorial('blackjack', 'solange', [
            {
                title: 'PLACE YOUR STAKE',
                text: 'Click the chips or press 1-5 to build your bet. Clear takes it back. All in bets everything.',
                rect: [
                    90,
                    180,
                    116,
                    34
                ]
            },
            {
                title: 'THE GOAL',
                text: 'Get closer to 21 than me without going over. Face cards count 10. Aces count 1 or 11.',
                rect: [
                    96,
                    44,
                    192,
                    104
                ]
            },
            {
                title: 'YOUR MOVES',
                text: 'Hit takes a card. Stand ends your turn. Double doubles the bet for one last card. Fold gives up half.'
            },
            {
                title: 'PAYOUTS',
                text: 'A win pays even money. A natural 21 pays 3 to 2. I stand on 17. Deal when ready, darling.',
                rect: [
                    302,
                    182,
                    76,
                    30
                ]
            }
        ]);
    }
    shuffle() {
        this.deck = this.game.rules.json('ShuffleShoe');
    }
    after(sec, fn) {
        this.timers.push({
            at: this.t + sec,
            fn
        });
    }
    say(text) {
        this.quip = {
            text,
            t: 3.2
        };
    }
    layout() {
        const place = (row, y)=>{
            const span = row.length * (CARD_W + 4) - 4;
            row.forEach((c, i)=>{
                const nx = Math.round(W / 2 - span / 2 + i * (CARD_W + 4));
                if (c.tx !== nx) {
                    c.sx = c.x;
                    c.sy = c.y;
                    c.tx = nx;
                    c.ty = y;
                    c.t = Math.min(c.t, 0.6);
                }
            });
        };
        place(this.dealer, 46);
        place(this.player, 112);
    }
    draw1(to, up = true, delay = 0) {
        if (this.deck.length < 20) this.shuffle();
        const d = this.deck.pop();
        const c = {
            ...d,
            x: SHOE.x,
            y: SHOE.y,
            sx: SHOE.x,
            sy: SHOE.y,
            tx: SHOE.x,
            ty: SHOE.y,
            t: 0,
            delay,
            up,
            flipT: 0,
            peek: false
        };
        (to === 'p' ? this.player : this.dealer).push(c);
        this.layout();
        c.t = 0;
        this.after(delay, ()=>audio.card());
        return c;
    }
    deal() {
        const r = this.game.run;
        if (this.bet <= 0 || this.bet > r.cash) return;
        this.wager = this.bet;
        this.player = [];
        this.dealer = [];
        this.result = null;
        this.phase = 'deal';
        audio.chip(1);
        this.draw1('p', true, 0);
        this.draw1('d', true, 0.18);
        this.draw1('p', true, 0.36);
        this.draw1('d', false, 0.54);
        this.say('Cards in the air.');
        this.after(1.0, ()=>{
            const p = this.game.rules.hand(this.player);
            const dl = this.game.rules.hand(this.dealer);
            if (p.n === 21) {
                this.reveal();
                this.after(0.5, ()=>this.finish(dl.n === 21 ? 'push' : 'natural'));
            } else this.phase = 'play';
        });
    }
    reveal() {
        const hole = this.dealer[1];
        if (hole && !hole.up) {
            hole.flipT = 0.0001;
            audio.flip();
        }
    }
    hit() {
        this.draw1('p', true, 0);
        this.after(0.35, ()=>{
            const p = this.game.rules.hand(this.player).n;
            if (p > 21) {
                this.reveal();
                this.after(0.45, ()=>this.finish('bust'));
            } else if (p === 21) this.stand();
        });
    }
    stand() {
        this.phase = 'dealer';
        this.reveal();
        this.say("Let's see what sleeps under the felt.");
        const step = ()=>{
            const d = this.game.rules.hand(this.dealer).n;
            if (d < 17) {
                this.draw1('d', true, 0);
                this.after(0.6, step);
            } else {
                this.after(0.4, ()=>{
                    const p = this.game.rules.hand(this.player).n;
                    if (d > 21) this.finish('dbust');
                    else if (p > d) this.finish('win');
                    else if (p === d) this.finish('push');
                    else this.finish('lose');
                });
            }
        };
        this.after(0.7, step);
    }
    double() {
        this.wager *= 2;
        audio.chip(1.2);
        audio.chip(1.05);
        this.say('Double down? Bold. Or desperate.');
        this.phase = 'dealer';
        this.draw1('p', true, 0);
        this.after(0.45, ()=>{
            if (this.game.rules.hand(this.player).n > 21) {
                this.reveal();
                this.after(0.4, ()=>this.finish('bust'));
            } else this.stand();
        });
    }
    finish(kind) {
        const game = this.game;
        const profit = game.rules.call('BlackjackProfit', kind, this.wager);
        const titles = {
            natural: 'BLACKJACK!',
            win: 'YOU WIN',
            dbust: 'DEALER BUSTS',
            push: 'PUSH',
            lose: 'HOUSE WINS',
            bust: 'BUST',
            surrender: 'SURRENDER'
        };
        const net = game.settle('blackjack', profit, titles[kind]);
        this.phase = 'done';
        if (net > 0) {
            audio.win(kind === 'natural' || net >= 300);
            game.coinBurst(70, 150, kind === 'natural' ? 60 : 30);
            game.float(`+${money(net)}`, 70, 128, P.amber4);
            if (kind === 'natural') game.flash(P.amber4, 0.12);
            this.say(kind === 'natural' ? 'A natural. The boss will hear about this.' : 'Clean nerve. Take your chips.');
        } else if (net < 0) {
            audio.lose();
            game.shake(kind === 'bust' ? 4 : 3, 0.3);
            game.float(money(net), 70, 128, P.red3);
            this.say(kind === 'bust' ? 'Greedy fingers burn fast.' : kind === 'surrender' ? 'Smart animals slip the snare.' : 'The house remembers its arithmetic.');
        } else {
            audio.push();
            this.say('Even ink. Nobody bleeds.');
        }
        this.result = {
            title: titles[kind],
            sub: net === 0 ? 'Stake returned' : `${net > 0 ? '+' : ''}${money(net)}`,
            c: net > 0 ? P.amber4 : net < 0 ? P.red3 : P.pale,
            t: 0
        };
    }
    update(dt) {
        this.t += dt;
        this.quip.t -= dt;
        if (this.result) this.result.t += dt;
        for(let i = 0; i < this.timers.length; i++){
            if (this.timers[i].at <= this.t) {
                const fn = this.timers[i].fn;
                this.timers.splice(i, 1);
                i--;
                fn();
            }
        }
        for (const c of [
            ...this.player,
            ...this.dealer
        ]){
            if (c.delay > 0) c.delay -= dt;
            else c.t = Math.min(1, c.t + dt * 3.2);
            const k = ease.outCubic(c.t);
            c.x = c.sx + (c.tx - c.sx) * k;
            c.y = c.sy + (c.ty - c.sy) * k;
            if (c.flipT > 0) {
                c.flipT += dt * 4;
                if (c.flipT >= 0.5 && !c.up) c.up = true;
                if (c.flipT >= 1) c.flipT = 0;
            }
        }
        if (this.game.input.key('escape') && (this.phase === 'bet' || this.phase === 'done')) this.leave();
    }
    leave() {
        audio.back();
        this.game.go(()=>new FloorScene(this.game, false, 'blackjack'));
    }
    drawCard(g, c) {
        if (c.delay > 0) return;
        const sc = c.flipT > 0 ? Math.abs(Math.cos(c.flipT * Math.PI)) : 1;
        const w = Math.max(1, Math.round(CARD_W * sc));
        const x = Math.round(c.x + (CARD_W - w) / 2);
        const lift = c.t < 1 ? Math.round(Math.sin(c.t * Math.PI) * 6) : 0;
        g.alpha(0.45, ()=>g.rect(x + 2, c.y + 3, w, CARD_H, P.ink0));
        const img = c.up ? cardSprite(c.rank, c.suit) : cardBack();
        g.ctx.drawImage(img, x, Math.round(c.y) - lift, w, CARD_H);
        if (c.peek && !c.up) {
            g.rect(x + 1, c.y + 1, 12, 12, P.bone);
            g.text(c.rank, x + 2, c.y + 3, c.suit === 'H' || c.suit === 'D' ? P.red2 : P.ink1);
            g.alpha(0.5 + Math.sin(this.t * 6) * 0.3, ()=>g.frame(x - 1, c.y - 1, CARD_W + 2, CARD_H + 2, P.teal));
        }
    }
    badge(g, x, y, text, c) {
        const w = text.length * 5 + 8;
        g.panel(x - w / 2, y, w, 11, P.ink0, c, P.ink2);
        g.text(text, x, y + 2, c, {
            align: 'center'
        });
    }
    draw(g) {
        const game = this.game;
        const r = game.run;
        const t = this.t;
        g.rect(0, 40, W, BAR_Y - 40, P.green1);
        g.alpha(0.6, ()=>g.disc(W / 2, 110, 150, P.green2));
        g.dither(0, 40, W, 16, P.green0, 8);
        g.rect(0, 15, W, 24, P.ink1);
        g.dither(0, 15, W, 24, P.red0, 6);
        g.glow(W / 2, 30, 40, P.pink, 0.05, 3);
        this.drawDealer(g);
        g.rect(0, 38, W, 3, P.wood2);
        g.rect(0, 38, W, 1, P.amber2);
        for(let x = 40; x < W - 40; x += 2){
            const k = (x - W / 2) / (W / 2 - 40);
            g.px(x, 96 - Math.round((1 - k * k) * 6), P.green3);
        }
        g.text('Blackjack pays 3 to 2', W / 2, 92, P.green3, {
            align: 'center'
        });
        g.text('Dealer stands on all 17s', W / 2, 152, P.green2, {
            align: 'center'
        });
        for(let x = 0; x < W; x++){
            const k = (x - W / 2) / (W / 2);
            const y = 162 + Math.round((1 - k * k) * 10);
            g.rect(x, y, 1, BAR_Y - y, P.ink1);
            g.px(x, y, P.ink3);
            g.px(x, y + 1, P.ink2);
        }
        g.rect(SHOE.x - 4, SHOE.y - 2, 36, 40, P.ink0);
        g.rect(SHOE.x - 2, SHOE.y, 32, 36, P.wood1);
        g.sprite(cardBack(), SHOE.x + 2, SHOE.y + 1);
        g.rect(SHOE.x - 2, SHOE.y + 26, 32, 10, P.wood2);
        g.disc(70, 152, 15, P.green2);
        g.disc(70, 152, 13, P.green1);
        g.text('Bet', 70, 131, P.green3, {
            align: 'center'
        });
        const shown = this.phase === 'bet' ? this.bet : this.wager;
        if (shown > 0) drawChipStack(g, 70, 154, shown);
        game.tip('bj-bet', 52, 128, 36, 42, `Your bet: ${money(shown)}. A win pays even money, a natural pays 3 to 2.`);
        game.tip('bj-shoe', SHOE.x - 4, SHOE.y - 2, 36, 40, 'The shoe. Four decks, reshuffled when it runs low.');
        game.tip('bj-dealer', 160, 15, 64, 24, 'Madame Solange. She must draw until she has 17 or more.');
        for (const c of this.dealer)this.drawCard(g, c);
        for (const c of this.player)this.drawCard(g, c);
        if (this.dealer.length && this.dealer[0].t >= 1) {
            const vis = this.dealer.filter((c)=>c.up);
            const tt = this.game.rules.hand(vis).n;
            this.badge(g, W / 2 - this.dealer.length * 28 / 2 - 18, 60, this.dealer.every((c)=>c.up) ? `${tt}` : `${tt}+?`, P.pale);
        }
        if (this.player.length && this.player[0].t >= 1) {
            const p = this.game.rules.hand(this.player);
            const c = p.n > 21 ? P.red3 : p.n === 21 ? P.amber4 : P.bone;
            this.badge(g, W / 2 + this.player.length * 28 / 2 + 18, 126, p.soft && p.n < 21 ? `${p.n - 10}/${p.n}` : `${p.n}`, c);
        }
        if (this.quip.t > 0) g.alpha(clamp(this.quip.t * 3, 0, 1), ()=>bubble(g, 326, 92, this.quip.text, 96));
        if (this.phase === 'bet') {
            this.bet = betRail(game, this.bet);
            if (game.button('deal', 302, BAR_Y + 5, 76, 28, 'Deal', {
                key: ' ',
                cap: 'SPC',
                tone: 'gold',
                disabled: this.bet <= 0 || r.hands <= 0,
                tip: 'Deal the cards. Costs one candle.'
            })) this.deal();
            if (game.button('leave', 6, 20, 54, 13, 'Leave', {
                key: 'escape',
                cap: 'ESC'
            })) this.leave();
        } else {
            barBase(g);
            if (this.phase === 'play') {
                const canDouble = this.player.length === 2 && r.cash >= this.wager * 2;
                if (game.button('hit', 8, BAR_Y + 6, 70, 26, 'Hit', {
                    key: 'h',
                    tone: 'green',
                    tip: 'Take another card. Go over 21 and you bust.'
                })) this.hit();
                if (game.button('stand', 84, BAR_Y + 6, 70, 26, 'Stand', {
                    key: 's',
                    tone: 'gold',
                    tip: 'Keep your hand. The dealer plays hers.'
                })) this.stand();
                if (game.button('dbl', 160, BAR_Y + 6, 70, 26, 'Double', {
                    key: 'd',
                    tone: 'red',
                    disabled: !canDouble,
                    tip: 'Double your bet, take exactly one more card, then stand.'
                })) this.double();
                if (game.button('sur', 236, BAR_Y + 6, 66, 26, 'Fold', {
                    key: 'f',
                    disabled: this.player.length !== 2,
                    tip: 'Surrender. Give up now and get half your bet back.'
                })) {
                    this.reveal();
                    this.finish('surrender');
                }
                const hole = this.dealer[1];
                if (r.charms.sleeve > 0 && hole && !hole.up && !hole.peek) {
                    if (game.button('peek', 308, BAR_Y + 6, 70, 26, 'Peek', {
                        key: 'p',
                        tone: 'dark',
                        pulse: true,
                        tip: `Marked Sleeve (${r.charms.sleeve} left). Sneak a look at the hidden card.`
                    })) {
                        hole.peek = true;
                        game.change('useCharm', 'sleeve');
                        audio.sparkle();
                        this.say('Careful where your eyes wander...');
                    }
                    g.sprite(icon('sleeve'), 312, BAR_Y + 16);
                }
            } else if (this.phase === 'done') {
                const more = r.hands > 0 && r.cash > 0;
                if (more && game.button('again', 8, BAR_Y + 6, 150, 26, `Again · ${r.hands} left`, {
                    key: ' ',
                    cap: 'SPC',
                    tone: 'gold'
                })) {
                    this.phase = 'bet';
                    this.bet = clampBet(game, this.bet);
                    this.player = [];
                    this.dealer = [];
                    this.result = null;
                    audio.select();
                }
                if (game.button('back', more ? 164 : 8, BAR_Y + 6, more ? 110 : 200, 26, more ? 'Back to floor' : r.hands <= 0 ? 'Dawn · Leave table' : 'Broke · Leave', {
                    key: 'escape',
                    cap: 'ESC'
                })) this.leave();
            } else {
                g.text(this.phase === 'dealer' ? 'Madame Solange draws...' : 'Dealing...', W / 2, BAR_Y + 15, P.fog, {
                    align: 'center'
                });
            }
        }
        if (this.result) banner(g, this.result.t, this.result.title, this.result.sub, this.result.c);
    }
    drawDealer(g) {
        const t = this.t;
        const cx = 192;
        const by = 40;
        const breathe = Math.round(Math.sin(t * 1.4) * 0.6);
        for(let y = 30; y < by; y++){
            const w = 34 + (y - 30) * 2;
            g.rect(cx - w / 2, y + breathe, w, 1, P.ink0);
            g.px(cx + w / 2 - 1, y + breathe, P.pink);
        }
        g.rect(cx - 6, 30, 12, 2, P.amber3);
        g.rect(cx - 6, 17, 12, 14, P.ink0);
        g.rect(cx - 8, 15, 16, 6, P.ink0);
        g.rect(cx - 9, 18, 4, 12, P.ink0);
        g.rect(cx + 5, 18, 4, 12, P.ink0);
        for(let y = 16; y < 30; y++)g.px(cx + 8, y, P.pink);
        g.px(cx - 2, 22, P.bone);
        g.px(cx + 2, 22, P.bone);
        g.rect(cx - 1, 27, 3, 1, P.red2);
        g.px(cx - 5, 16, P.red3);
    }
}
