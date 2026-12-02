import { audio } from '../engine/audio.js';
import { Gfx, W } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { drawChip, icon } from './art.js';
import { money } from './game-catalog.js';
export const BAR_Y = 178;
const CHIPS = [
    10,
    25,
    50,
    100,
    500
];
export function barBase(g) {
    g.rect(0, BAR_Y, W, 216 - BAR_Y, P.ink0);
    g.rect(0, BAR_Y, W, 1, P.ink3);
    g.rect(0, BAR_Y + 1, W, 1, P.ink1);
}
export function betRail(game, bet) {
    const g = game.g;
    const r = game.run;
    const y = BAR_Y;
    barBase(g);
    g.text('Stake', 8, y + 6, P.fog);
    game.tip('stake', 4, y + 2, 88, 32, 'Your stake for this round. You can never bet more than you have.');
    g.text(money(bet), 8, y + 17, P.amber4, {
        scale: 2,
        shadow: P.amber0
    });
    CHIPS.forEach((v, i)=>{
        const cx = 98 + i * 21;
        const cy = y + 14;
        const can = bet + v <= r.cash || bet < r.cash && v > r.cash - bet;
        const hover = can && game.hot(cx - 8, cy - 8, 17, 24, `chip${v}`, `Add a $${v} chip to your stake. Key ${i + 1}.`);
        g.alpha(can ? 1 : 0.3, ()=>{
            drawChip(g, cx, cy - (hover ? 2 : 0), v);
            g.text(String(v), cx, y + 25, hover ? P.bone : P.fog, {
                align: 'center'
            });
        });
        if (can && (hover && game.input.pressed || game.input.key(String(i + 1)))) {
            game.input.consume();
            bet = Math.min(r.cash, bet + v);
            audio.chip(0.9 + i * 0.07);
        }
    });
    if (game.button('clr', 206, y + 5, 46, 13, 'Clear', {
        key: 'c',
        disabled: bet <= 0,
        tip: 'Take all chips back off the table.'
    })) {
        audio.back();
        bet = 0;
    }
    if (game.button('allin', 206, y + 20, 46, 13, 'All in', {
        key: 'a',
        tone: 'red',
        disabled: r.cash <= 0 || bet >= r.cash,
        tip: 'Bet every dollar you have. Fortune favours the desperate.'
    })) {
        audio.chip(1.3);
        audio.chip(1.1);
        bet = r.cash;
    }
    if (r.charms.marker > 0) {
        const on = r.markerArmed;
        if (game.button('mark', 256, y + 5, 40, 28, on ? 'On' : '2X', {
            key: 'x',
            tone: on ? 'red' : 'dark',
            pulse: on,
            tip: `Double Marker (${r.charms.marker} owned). When armed, your next win pays double profit.`
        })) {
            game.change('marker');
            audio.sparkle();
            game.say(game.run.markerArmed ? 'Double Marker armed for your next win' : 'Marker put away');
        }
        g.sprite(icon('marker'), 272, y + 23);
    }
    return bet;
}
export function clampBet(game, bet) {
    const c = game.run.cash;
    if (c <= 0) return 0;
    if (bet <= 0) return Math.min(c, 25);
    return Math.min(c, bet);
}
