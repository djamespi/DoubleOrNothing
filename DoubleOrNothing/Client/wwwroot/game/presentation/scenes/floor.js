import { audio } from '../../engine/audio.js';
import { BODY_LINE_HEIGHT, measure, wrap } from '../../engine/font.js';
import { H, W, clamp } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
import { icon, portrait } from '../art.js';
import { drawWalker } from '../backdrops.js';
import { drawButton } from '../button-view.js';
import { bubble } from '../overlays.js';
import { CHARMS, GAMES, gameSpec, money, unlocked } from '../game-catalog.js';
import { BlackjackScene } from './tables/blackjack.js';
import { DiceScene } from './tables/dice.js';
import { EndingScene } from './ending.js';
import { HiLoScene } from './tables/hilo.js';
import { OfficeScene } from './office.js';
import { RatsScene } from './tables/rats.js';
import { RouletteScene } from './tables/roulette.js';
import { SlotsScene } from './tables/slots.js';
import { FloorBackdrop, SPOTS, WORLD_W } from '../floor-backdrop.js';

const FEET = 198;
const SHOP_ROW_HEIGHT = 24;
const SHOP_ROW_STEP = 26;
const isTable = id => GAMES.some(table => table.id === id);

const QUIPS = {
    stairs: [
        '...'
    ],
    bar: [
        'What are you drinking? Luck?',
        'I sell things that help. Quietly.',
        'Vane does not check sleeves.'
    ],
    blackjack: [
        'Sit, darling. Twenty-one is a short walk.',
        'The cards like a steady hand.',
        'I pay three to two on a natural.'
    ],
    slots: [
        '*Clink* *whirr*',
        'The Crown jackpot keeps growing...',
        'Three crowns. Just once.'
    ],
    dice: [
        'Roll the bones! Avoid the eye!',
        'Thirteen times your money, pal!',
        "Greed is good. Until it isn't."
    ],
    hilo: [
        'Higher or lower, honey? Simple.',
        'Every right call, the pot grows.',
        'Quit while you are pretty.'
    ],
    rats: [
        'Pick a rat, any rat!',
        'Two-Toes is due. I can feel it.',
        'Long shots pay twelve to one!'
    ],
    roulette: [
        'Rouge ou noir, monsieur?',
        'One number. Thirty-five to one.',
        'The wheel has no memory.'
    ],
    pawn: [
        'Everything has a price, friend.',
        'I buy memories. Cheap.',
        'No refunds. No questions.'
    ],
    door: [
        'The boss is busy.',
        'Knock when you got his money.',
        '...'
    ]
};
const SPOT_TIPS = {
    stairs: 'The way out. Chained from outside until the debt is paid.',
    bar: "Sal's bar. Buy one-use charms that bend the odds at the tables.",
    blackjack: gameSpec('blackjack').blurb,
    slots: gameSpec('slots').blurb,
    dice: gameSpec('dice').blurb,
    hilo: gameSpec('hilo').blurb,
    rats: gameSpec('rats').blurb,
    roulette: gameSpec('roulette').blurb,
    pawn: "Isaac's pawn cage. Sell your heirlooms for emergency cash.",
    door: "Mr. Vane's office. Pay debt early, or face him at dawn."
};
export class FloorScene {
    game;
    newNight;
    hud = true;
    t = 0;
    bd = new FloorBackdrop();
    px;
    face = 1;
    target = null;
    pendingUse = null;
    walking = false;
    stepAcc = 0;
    cam = 0;
    menu = null;
    shopScroll = 0;
    shopDragOffset = null;
    barks = null;
    barkCooldown = 2;
    nightCard;
    doomT = 0;
    tutQueued = true;
    constructor(game, newNight = false, spawn){
        this.game = game;
        this.newNight = newNight;
        this.px = spawn ? SPOTS[spawn] : 60;
        this.nightCard = newNight ? 4.2 : 0;
        this.cam = clamp(this.px - W / 2, 0, WORLD_W - W);
    }
    enter() {
        audio.music('parlor');
        audio.rain(0.35, true);
        const r = this.game.run;
        if (this.newNight) this.game.after(500, ()=>audio.unlock());
        else if (r.hands <= 0) this.game.say('Dawn is coming. Mr. Vane is waiting.');
    }
    newest() {
        const r = this.game.run;
        const g = GAMES.filter((x)=>x.night === r.night && !r.tried.includes(x.id));
        return g.length ? g[g.length - 1].id : null;
    }
    canPlay() {
        const r = this.game.run;
        return r.hands > 0 && r.cash > 0;
    }
    use(id) {
        const game = this.game;
        const r = game.run;
        this.pendingUse = null;
        if (id === 'stairs') {
            this.bark('door', 'Chained from outside. Nobody leaves until the ledger is clean.');
            audio.chain();
            return;
        }
        if (id === 'bar') {
            this.menu = 'shop';
            this.shopScroll = 0;
            this.shopDragOffset = null;
            audio.select();
            return;
        }
        if (id === 'pawn') {
            this.menu = 'pawn';
            audio.select();
            return;
        }
        if (id === 'door') {
            audio.door();
            game.go(()=>new OfficeScene(game, r.hands <= 0 ? 'dawn' : 'visit'));
            return;
        }
        if (!isTable(id)) return;
        if (!unlocked(r, id)) {
            audio.deny();
            this.bark(id, `Roped off. ${gameSpec(id).name} opens on night ${gameSpec(id).night}.`);
            return;
        }
        if (!this.canPlay()) {
            audio.deny();
            if (r.hands <= 0) this.bark(id, 'Tables are closed. Dawn is coming. Go see the boss.');
            else this.bark(id, 'No chips, no seat. Try the pawn cage.');
            return;
        }
        audio.select();
        game.change('visitTable', id);
        const make = {
            blackjack: ()=>new BlackjackScene(game),
            slots: ()=>new SlotsScene(game),
            dice: ()=>new DiceScene(game),
            hilo: ()=>new HiLoScene(game),
            rats: ()=>new RatsScene(game),
            roulette: ()=>new RouletteScene(game)
        };
        game.go(make[id]);
    }
    bark(spot, text) {
        this.barks = {
            spot,
            text,
            t: 3
        };
        this.barkCooldown = 6;
    }
    label(id) {
        const r = this.game.run;
        if (isTable(id)) return unlocked(r, id) ? `Play ${gameSpec(id).name}` : `Closed · Opens night ${gameSpec(id).night}`;
        switch(id){
            case 'stairs':
                return 'Try the exit';
            case 'bar':
                return "Sal's bar · Charms";
            case 'pawn':
                return 'Pawn cage';
            default:
                return r.hands <= 0 ? 'Face Mr. Vane · Dawn' : r.cash >= r.debt ? 'Pay off the debt' : "Vane's office";
        }
    }
    update(dt) {
        this.t += dt;
        const game = this.game;
        const inp = game.input;
        const r = game.run;
        this.nightCard = Math.max(0, this.nightCard - dt);
        if (this.barks) {
            this.barks.t -= dt;
            if (this.barks.t <= 0) this.barks = null;
        }
        if (this.tutQueued && this.nightCard <= 0) {
            this.tutQueued = false;
            game.tutorial('floor', 'vane', [
                {
                    title: 'WELCOME TO THE FLOOR',
                    text: 'Walk with A/D or the arrow keys, or click the floor. Press E, or click a table, to sit down.',
                    rect: [
                        Math.round(this.px - this.cam) - 14,
                        168,
                        28,
                        34
                    ]
                },
                {
                    title: 'THE CANDLES',
                    text: `You get ${r.handsPerNight} hands a night. Every round you play burns one candle. No candles, no tables.`,
                    rect: [
                        66,
                        1,
                        44,
                        12
                    ]
                },
                {
                    title: 'THE DEBT AND THE VIG',
                    text: 'The red number is what you owe. At dawn I take my vig. Pay early and the vig shrinks.',
                    rect: [
                        206,
                        1,
                        166,
                        12
                    ]
                },
                {
                    title: 'A NEW TABLE EACH NIGHT',
                    text: 'Two tables are open tonight. One more opens each night. Your first profit at each table each night takes money off your debt.'
                },
                {
                    title: 'SAL AND ISAAC',
                    text: "Sal's bar sells one-use charms. Isaac's pawn cage buys your heirlooms when you run dry.",
                    rect: [
                        78,
                        40,
                        100,
                        150
                    ]
                },
                {
                    title: 'MY DOOR',
                    text: 'My office is at the far end. Knock to pay debt early. When the candles are out, you come see me.'
                },
                {
                    title: 'ONE LAST THING',
                    text: 'Hold your cursor still over anything for a moment and you will learn what it does. Now go.'
                }
            ]);
        }
        if (r.cash <= 0 && r.heirlooms.every((h)=>h.pawned) && !this.menu) {
            this.doomT += dt;
            if (this.doomT > 0.1 && this.doomT - dt <= 0.1) this.bark('door', 'Broke and nothing left to sell. The boss wants a word.');
            if (this.doomT > 2.6) {
                game.change('end', 'bankrupt');
                game.go(()=>new EndingScene(game));
            }
        }
        if (this.menu) {
            if (inp.key('l')) {
                this.menu = null;
                audio.back();
            }
            return;
        }
        let dir = 0;
        if (inp.held('a', 'arrowleft')) dir -= 1;
        if (inp.held('d', 'arrowright')) dir += 1;
        if (game.tut) dir = 0;
        if (dir !== 0) {
            this.target = null;
            this.pendingUse = null;
        } else if (this.target !== null) {
            const d = this.target - this.px;
            if (Math.abs(d) < 2) {
                this.target = null;
                if (this.pendingUse) this.use(this.pendingUse);
            } else dir = Math.sign(d);
        }
        this.walking = dir !== 0;
        if (dir !== 0) {
            this.face = dir > 0 ? 1 : -1;
            this.px = clamp(this.px + dir * 86 * dt, 16, WORLD_W - 30);
            this.stepAcc += dt;
            if (this.stepAcc > 0.3) {
                this.stepAcc = 0;
                audio.step();
            }
        }
        const camT = clamp(this.px - W / 2, 0, WORLD_W - W);
        this.cam += (camT - this.cam) * Math.min(1, dt * 6);
        this.barkCooldown -= dt;
        const near = this.nearest();
        if (near && !this.barks && this.barkCooldown <= 0 && near !== 'stairs' && (!isTable(near) || unlocked(r, near))) {
            const list = QUIPS[near];
            this.bark(near, list[Math.floor(Math.random() * list.length)]);
        }
        if (near && inp.key('e', 'enter', ' ')) {
            inp.consume();
            this.use(near);
        }
        if (inp.pressed && inp.my > 15) {
            const wx = inp.mx + this.cam;
            const hit = Object.keys(SPOTS).find((id)=>Math.abs(SPOTS[id] - wx) < 26 && inp.my > 40 && inp.my < 200);
            if (hit) {
                if (Math.abs(SPOTS[hit] - this.px) < 22) this.use(hit);
                else {
                    this.target = SPOTS[hit] + (this.px < SPOTS[hit] ? -14 : 14);
                    this.pendingUse = hit;
                }
            } else if (inp.my > 150) {
                this.target = clamp(wx, 16, WORLD_W - 30);
                this.pendingUse = null;
            }
        }
    }
    nearest() {
        let best = null;
        let bd = 24;
        for (const id of Object.keys(SPOTS)){
            const d = Math.abs(SPOTS[id] - this.px);
            if (d < bd) {
                bd = d;
                best = id;
            }
        }
        return best;
    }
    draw(g) {
        const game = this.game;
        const t = this.t;
        const r = game.run;
        this.bd.draw(g, t, this.cam, game);
        const nw = this.newest();
        if (nw) {
            const x = Math.round(SPOTS[nw] - this.cam);
            const y = 22 + Math.round(Math.sin(t * 5) * 2);
            g.panel(x - 14, y, 28, 11, P.amber3, P.amber4, P.amber4);
            g.text('NEW', x, y + 2, P.ink0, {
                align: 'center'
            });
            g.rect(x - 1, y + 11, 3, 2, P.amber3);
            if (Math.random() < 0.15) game.burst(x + (Math.random() - 0.5) * 50, 44, 1, [
                P.amber4,
                P.bone
            ], 0.6, 0.02);
        }
        const wx = game.input.mx + this.cam;
        if (!this.menu && game.input.my > 40 && game.input.my < 200) for (const id of Object.keys(SPOTS)){
            if (Math.abs(SPOTS[id] - wx) >= 26) continue;
            game.cursor = 'pointer';
            const x = Math.round(SPOTS[id] - this.cam);
            g.text('▼', x, 66 + Math.round(Math.sin(t * 6)), P.amber4, {
                align: 'center'
            });
            const locked = isTable(id) && !unlocked(r, id);
            const tip = locked ? `${gameSpec(id).name}: Closed until night ${gameSpec(id).night}. ${SPOT_TIPS[id]}` : SPOT_TIPS[id];
            game.tip(`spot-${id}`, x - 26, 40, 52, 160, tip);
        }
        const sx = Math.round(this.px - this.cam);
        g.alpha(0.35, ()=>g.rect(sx - 6, FEET, 13, 2, P.ink0));
        drawWalker(g, sx, FEET, t, this.walking, this.face, P.amber3);
        const near = this.nearest();
        if (near && !this.menu) {
            const label = this.label(near);
            const w = measure(label) + 22;
            const x = clamp(Math.round(SPOTS[near] - this.cam - w / 2), 2, W - w - 2);
            const y = 202 + Math.round(Math.sin(t * 4));
            g.panel(x, y, w, 13, P.ink0, P.amber2, P.amber1);
            g.rect(x + 3, y + 2, 9, 9, P.amber3);
            g.text('E', x + 7, y + 3, P.ink0, {
                align: 'center'
            });
            g.text(label, x + 15, y + 3, P.amber4);
        }
        if (this.barks) {
            const bx = SPOTS[this.barks.spot] - this.cam;
            const by = this.barks.spot === 'pawn' ? 118 : this.barks.spot === 'door' ? 160 : 138;
            g.alpha(clamp(this.barks.t * 3, 0, 1), ()=>bubble(g, bx + (this.barks.spot === 'door' ? 24 : 0), by, this.barks.text, 150));
        }
        const mw = 120;
        const mx = W - mw - 6;
        g.rect(mx, 18, mw, 5, P.ink0);
        for (const id of Object.keys(SPOTS)){
            const c = isTable(id) ? unlocked(r, id) ? id === nw ? P.amber4 : P.amber2 : P.ink3 : id === 'door' ? P.red3 : P.fog;
            g.rect(mx + SPOTS[id] / WORLD_W * mw, 19, 2, 3, c);
        }
        g.rect(mx + this.px / WORLD_W * mw - 1, 17, 3, 7, P.bone);
        game.tip('minimap', mx, 16, mw, 9, 'Map of the floor. Gold marks are open tables, grey ones are closed. The red mark is Vane.');
        if (this.menu === 'shop') this.drawShop(g);
        if (this.menu === 'pawn') this.drawPawn(g);
        if (this.nightCard > 0) this.drawNightCard(g);
    }
    drawNightCard(g) {
        const r = this.game.run;
        const life = 4.2;
        const k = clamp(this.nightCard, 0, 1) * clamp((life - this.nightCard) * 4, 0, 1);
        const fresh = GAMES.filter((x)=>x.night === r.night);
        g.alpha(k, ()=>{
            g.rect(0, 52, W, 112, P.ink0);
            g.dither(0, 46, W, 6, P.ink0, 8);
            g.dither(0, 164, W, 6, P.ink0, 8);
            g.text(`NIGHT ${r.night}`, W / 2, 60, P.amber3, {
                scale: 3,
                align: 'center',
                shadow: P.amber0
            });
            const vig = r.vigDue;
            const sub = r.night >= r.maxNights ? `Final night · The full ${money(r.debt)} is due at dawn` : `${r.handsPerNight} hands · ${money(vig)} vig due at dawn`;
            g.text(sub, W / 2, 86, P.bone, {
                align: 'center'
            });
            const flash = Math.floor(this.t * 6) % 2 === 0;
            const head = r.night === 1 ? 'TONIGHT THE TABLES ARE OPEN' : 'NEW TABLE UNLOCKED!';
            g.text(head, W / 2, 104, flash || r.night === 1 ? P.amber4 : P.amber2, {
                align: 'center'
            });
            const names = fresh.map((table)=>table.name.toUpperCase()).join('  +  ');
            const nw = measure(names, 2) + 20;
            g.rect(W / 2 - nw / 2, 114, nw, 20, P.red1);
            g.frame(W / 2 - nw / 2, 114, nw, 20, P.amber3);
            g.text(names, W / 2, 117, P.bone, {
                scale: 2,
                align: 'center',
                shadow: P.red0
            });
            const blurb = r.night === 1 ? 'One new table opens every night.' : fresh[0]?.blurb ?? '';
            g.text(blurb, W / 2, 142, P.fog, {
                align: 'center'
            });
            g.text(`${GAMES.filter((x)=>x.night <= r.night).length} of 6 tables open`, W / 2, 152, P.slate, {
                align: 'center'
            });
        });
        if (k > 0.5 && Math.random() < 0.5) this.game.burst(W / 2 + (Math.random() - 0.5) * 160, 124, 1, [
            P.amber4,
            P.amber3
        ], 1, 0.04);
    }
    menuFrame(g, who, title, quote) {
        g.alpha(0.7, ()=>g.rect(0, 15, W, H - 15, P.ink0));
        const x = 30;
        const y = 22;
        const w = W - 60;
        const h = 186;
        g.panel(x, y, w, h, P.ink1, P.amber1, P.ink3);
        g.sprite(portrait(who, this.t), x + 6, y + 6);
        g.text(title, x + 62, y + 9, P.amber3);
        wrap(quote, w - 124).forEach((line, i)=>g.text(line, x + 62, y + 22 + i * BODY_LINE_HEIGHT, P.pale));
        if (this.game.button('close', x + w - 52, y + 6, 46, 13, 'Close', {
            key: 'l',
        })) {
            this.menu = null;
            audio.back();
        }
        return {
            x,
            y,
            w,
            h
        };
    }
    drawShopScrollbar(g, x, y, height, contentHeight) {
        const game = this.game;
        const input = game.input;
        const maxScroll = contentHeight - height;
        const thumbHeight = Math.max(12, Math.round(height * height / contentHeight));
        const travel = height - thumbHeight;
        const hover = !game.tut && input.over(x - 4, y, 16, height);
        const thumbY = y + Math.round(this.shopScroll * travel / maxScroll);

        if (!input.down && !input.released) this.shopDragOffset = null;
        if (hover && input.pressed) {
            const offset = input.my - thumbY;
            this.shopDragOffset = offset >= 0 && offset < thumbHeight ? offset : thumbHeight / 2;
            input.consume();
        }
        if (this.shopDragOffset !== null) {
            this.shopScroll = clamp((input.my - y - this.shopDragOffset) * maxScroll / travel, 0, maxScroll);
            game.cursor = 'grabbing';
            if (!input.down) this.shopDragOffset = null;
        } else if (hover) game.cursor = 'grab';

        const top = y + Math.round(this.shopScroll * travel / maxScroll);
        g.rect(x, y, 8, height, P.ink0);
        g.frame(x, y, 8, height, P.ink3);
        g.rect(x + 1, top, 6, thumbHeight, hover || this.shopDragOffset !== null ? P.amber3 : P.amber2);
        g.rect(x + 2, top + 1, 4, 1, P.amber4);
    }
    drawShop(g) {
        const game = this.game;
        const r = game.run;
        const input = game.input;
        const { x, y, w, h } = this.menuFrame(g, 'sal', "SAL'S BACK SHELF", 'Charms for the desperate. One use each. Vane never checks sleeves... mostly.');
        if (!this.menu) return;

        const listX = x + 6;
        const listY = y + 56;
        const listWidth = w - 26;
        const listHeight = h - 64;
        const listBottom = listY + listHeight;
        const contentHeight = (CHARMS.length - 1) * SHOP_ROW_STEP + SHOP_ROW_HEIGHT;
        if (contentHeight > listHeight) {
            const wheel = input.over(listX, listY, w - 12, listHeight) ? input.scrollY : 0;
            const rows = Number(input.key('arrowdown')) - Number(input.key('arrowup'));
            this.shopScroll = clamp(this.shopScroll + wheel + rows * SHOP_ROW_STEP, 0, contentHeight - listHeight);
            this.drawShopScrollbar(g, x + w - 14, listY, listHeight, contentHeight);
        }
        const buyX = listX + listWidth - 80;
        const scroll = Math.round(this.shopScroll);
        g.ctx.save();
        g.ctx.beginPath();
        g.ctx.rect(listX, listY, listWidth, listHeight);
        g.ctx.clip();
        CHARMS.forEach((c, i)=>{
            const ry = listY + i * SHOP_ROW_STEP - scroll;
            const visibleTop = Math.max(ry, listY);
            const visibleBottom = Math.min(ry + SHOP_ROW_HEIGHT, listBottom);
            if (visibleTop >= visibleBottom) return;
            g.rect(listX, ry, listWidth, SHOP_ROW_HEIGHT, i % 2 ? P.ink1 : P.ink2);
            g.sprite(icon(c.id), x + 12, ry + 7);
            g.text(c.name, x + 26, ry + 4, P.bone);
            g.text(c.where, x + 26 + measure(c.name) + 6, ry + 4, P.slate);
            g.text(c.desc, x + 26, ry + 14, P.pale);
            const owned = r.charms[c.id];
            if (owned) g.text(`X${owned}`, buyX - 8, ry + 9, P.amber3, {
                align: 'right'
            });
            game.tip(`charm-${c.id}`, listX, visibleTop, buyX - listX, visibleBottom - visibleTop, `${c.name}: ${c.desc} Works at ${c.where}.`);
            const buyY = ry + 5;
            const price = money(c.cost);
            const options = {
                key: i < 9 ? String(i + 1) : undefined,
                tone: 'gold',
                disabled: r.cash < c.cost,
                tip: `Buy for ${price}.`
            };
            if (buyY < listY || buyY + 14 > listBottom || this.shopDragOffset !== null) {
                drawButton(g, buyX, buyY, 72, 14, price, options);
                return;
            }
            if (game.button(`buy${c.id}`, buyX, buyY, 72, 14, price, options) && game.change('buyCharm', c.id)) {
                audio.sparkle();
                audio.chip();
                game.say(`${c.name} tucked away`);
            }
        });
        g.ctx.restore();
    }
    drawPawn(g) {
        const game = this.game;
        const r = game.run;
        const { x, y, w } = this.menuFrame(g, 'isaac', "ISAAC'S CAGE", 'I give cash for the things you swore you would never sell. No refunds, friend.');
        r.heirlooms.forEach((h, i)=>{
            const ry = y + 62 + i * 38;
            g.rect(x + 6, ry, w - 12, 34, h.pawned ? P.ink1 : P.ink2);
            g.alpha(h.pawned ? 0.35 : 1, ()=>{
                g.sprite(icon(h.id), x + 12, ry + 12);
                g.text(h.name, x + 26, ry + 7, P.bone);
                g.text(h.line, x + 26, ry + 19, P.pale);
            });
            game.tip(`heir-${h.id}`, x + 6, ry, w - 100, 34, h.pawned ? `${h.name}: Already sold. Isaac does not give refunds.` : `${h.name}: Worth ${money(h.value)} to Isaac. Once it is gone, it is gone.`);
            if (h.pawned) g.text('Sold', x + w - 48, ry + 13, P.red3, {
                align: 'center'
            });
            else if (game.button(`pawn${h.id}`, x + w - 84, ry + 10, 72, 14, `+${money(h.value)}`, {
                key: String(i + 1),
                tone: 'green'
            })) {
                game.change('pawn', h.id);
                audio.stamp();
                audio.coins(8);
                game.say(`${h.name} is gone. +${money(h.value)}`);
            }
        });
    }
}
