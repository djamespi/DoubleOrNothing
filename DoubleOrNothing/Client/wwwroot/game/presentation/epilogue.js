import { audio } from '../engine/audio.js';
import { H, W } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { drawButton } from './button-view.js';
import { EpilogueArt, WIN_STREET, progress } from './epilogue-art.js';
import { Dialogue } from './overlays.js';

export const EPILOGUE_SKIP = [310, 2, 68, 13];
const LOSS_STREET_DURATION = 4.4;
const HEIRLOOM_LINES = {
    watch: "My father's watch. I still reach for it.",
    ring: 'I still feel the band on my hand.',
    keys: 'My hand still goes to that empty pocket.'
};
const LOSS_OPENINGS = {
    bankrupt: {
        draw: (art, g, t)=>art.drawBust(g, t),
        caption: 'No chips. Nothing left to pawn.',
        cues: [[1.13, ()=>audio.chip(0.75)]]
    },
    missed: {
        draw: (art, g, t)=>art.drawMissed(g, t),
        caption: 'Dawn came before I had the vig.',
        cues: [
            [0.25, ()=>audio.tick()],
            [0.95, ()=>audio.tone(196, 0.85, { type: 'sine', vol: 0.045, verb: 0.35 })],
            [1.25, ()=>audio.paper()]
        ]
    },
    deadline: {
        draw: (art, g, t)=>art.drawDeadline(g, t),
        caption: 'The fifth night was over. The balance was still there.',
        cues: [[0.25, ()=>audio.paper()], [1.48, ()=>audio.nz(0.22, 0.04, 'bandpass', 1650)]]
    }
};

function makeShots(run, win) {
    const stairs = {
        id: 'stairs', duration: 3.75, draw: (art, g, t)=>art.drawStairs(g, t),
        cues: win ? [
            [0.63, ()=>audio.unlock()],
            [1.38, ()=>audio.door()],
            [1.84, game=>{ audio.chain(); game.shake(1, 0.13); }],
            [2.13, ()=>audio.step()], [2.61, ()=>audio.step()], [3.07, ()=>audio.step()]
        ] : [
            [0.78, ()=>audio.chain()],
            [1.16, game=>{ audio.lock(); game.shake(2, 0.2); }]
        ]
    };
    const streetDuration = win ? WIN_STREET.duration : LOSS_STREET_DURATION;
    const street = {
        id: 'street', duration: streetDuration, draw: (art, g, t)=>art.drawStreet(g, t, streetDuration),
        cues: win ? [
            [0, ()=>{ audio.music('dawn'); audio.rain(0.48, false); }],
            [0.65, ()=>audio.step()], [0.92, ()=>audio.rain(0.23, false)], [1.18, ()=>audio.step()],
            [WIN_STREET.rainEnd, ()=>audio.rain(0, false)],
            ...WIN_STREET.jumps.map(([, land])=>[land, ()=>audio.step()]),
            [WIN_STREET.walkAway + 0.35, ()=>audio.step()], [WIN_STREET.walkAway + 0.9, ()=>audio.step()]
        ] : [[0, ()=>audio.rain(0.72, false)]]
    };

    if (win) {
        const lost = run.heirlooms.find(item=>item.pawned && HEIRLOOM_LINES[item.id]);
        const shots = [
            { id: 'office', duration: 1.85, draw: (art, g, t)=>art.drawOffice(g, t) },
            {
                id: 'release', duration: 3.55, draw: (art, g, t)=>art.drawRelease(g, t),
                dialogue: { at: 0.84, who: 'vane', text: "You don't owe me another night." },
                cues: [[0.52, game=>{ audio.stamp(); game.shake(2, 0.18); }], [1.67, ()=>audio.paper()]]
            },
            {
                id: 'burn', duration: 4.13, draw: (art, g, t)=>art.drawBurn(g, t),
                cues: [[0.73, ()=>audio.nz(0.85, 0.06, 'bandpass', 1350)], [2.05, ()=>audio.nz(0.65, 0.03, 'bandpass', 950)]]
            }
        ];
        if (lost) shots.push({
            id: 'heirloom', duration: 2.15, draw: (art, g, t)=>art.drawHeirloom(g, t, lost.id),
            dialogue: { at: 0.35, text: HEIRLOOM_LINES[lost.id] }
        });
        return [...shots, stairs, street, {
            id: 'avenue', duration: 6, draw: (art, g, t)=>art.avenue.draw(g, t)
        }];
    }

    const opening = LOSS_OPENINGS[run.ending] ?? LOSS_OPENINGS.missed;
    return [
        {
            id: 'loss', duration: 3.35, draw: opening.draw,
            dialogue: { at: 0.85, text: opening.caption }, cues: opening.cues
        },
        {
            id: 'close', duration: 3.35, draw: (art, g, t)=>art.drawClosed(g, t),
            dialogue: { at: 1.05, who: 'vane', text: 'The tables are closed. Your account is still open.' },
            cues: [[0.37, ()=>audio.paper()], [1.19, ()=>audio.stamp()]]
        },
        {
            id: 'hall', duration: 3.5, draw: (art, g, t)=>art.drawHall(g, t),
            cues: [0.67, 1.32, 1.97, 2.62].map(time=>[time, ()=>audio.tick()])
        },
        stairs,
        street
    ];
}

export class Epilogue {
    index = 0;
    cueIndex = 0;
    time = 0;
    dialogue = null;
    done = false;

    constructor(game, win) {
        this.game = game;
        this.win = win;
        this.title = win ? 'THE LEDGER BURNS' : 'INK IN THE RED';
        this.art = new EpilogueArt(game.run, win);
        this.shots = makeShots(game.run, win);
    }
    enter() {
        audio.music(this.win ? 'office' : 'ruin');
        audio.rain(this.win ? 0.42 : 0.58, true);
    }
    finish() {
        this.done = true;
    }
    update(dt) {
        let remaining = dt;
        while (remaining > 0 && !this.done) {
            const shot = this.shots[this.index];
            const step = Math.min(remaining, shot.duration - this.time);
            this.time += step;
            remaining -= step;
            this.art.update(shot.id, step);
            if (shot.dialogue && this.time >= shot.dialogue.at) {
                this.dialogue ??= new Dialogue([shot.dialogue], { autoplay: true });
                const typingTime = Math.min(step, this.time - shot.dialogue.at);
                this.dialogue.update(typingTime, this.game);
            }
            const cues = shot.cues ?? [];
            while (this.cueIndex < cues.length && this.time >= cues[this.cueIndex][0]) {
                const [, play] = cues[this.cueIndex++];
                play(this.game);
            }
            if (this.time >= shot.duration) {
                this.index++;
                this.time = 0;
                this.cueIndex = 0;
                this.dialogue = null;
                if (this.index === this.shots.length) this.finish();
            }
        }
    }
    drawSummaryBackground(g, elapsed) {
        const lastShot = this.shots.at(-1);
        lastShot.draw(this.art, g, lastShot.duration + elapsed);
    }
    draw(g, skipHover, skipPressed) {
        if (this.done) return;
        const shot = this.shots[this.index];
        shot.draw(this.art, g, this.time);
        const out = this.index === this.shots.length - 1 ? 1 : 1 - progress(this.time, shot.duration - 0.24, shot.duration);
        const visibility = progress(this.time, 0, 0.29) * out;
        if (visibility < 1) g.alpha(1 - visibility, ()=>g.rect(0, 0, W, H, P.ink0));
        g.rect(0, 0, W, 16, P.ink0);
        g.rect(0, H - 10, W, 10, P.ink0);
        g.text(this.title, 8, 6, this.win ? P.amber3 : P.red4, { size: 'sm' });
        if (this.time < shot.duration - 0.24) this.dialogue?.draw(g, this.time);
        drawButton(g, ...EPILOGUE_SKIP, 'Skip', { key: 'escape', cap: 'ESC', hover: skipHover, pressed: skipPressed });
    }
}
