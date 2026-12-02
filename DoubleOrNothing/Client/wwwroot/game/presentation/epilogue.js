import { audio } from '../engine/audio.js';
import { BODY_LINE_HEIGHT, measure, wrap } from '../engine/font.js';
import { H, W } from '../engine/gfx.js';
import { P } from '../engine/palette.js';
import { drawButton } from './button-view.js';
import { EpilogueArt, progress } from './epilogue-art.js';

export const EPILOGUE_SKIP = [310, 2, 68, 13];
const STREET_DURATION = 4.4;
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
    const street = {
        id: 'street', duration: STREET_DURATION, draw: (art, g, t)=>art.drawStreet(g, t, STREET_DURATION),
        cues: win ? [
            [0, ()=>{ audio.music('dawn'); audio.rain(0.48, false); }],
            [0.92, ()=>audio.rain(0.23, false)], [2.14, ()=>audio.rain(0, false)],
            [2.68, ()=>audio.step()], [3.38, ()=>audio.step()]
        ] : [[0, ()=>audio.rain(0.72, false)]]
    };

    if (win) {
        const lost = run.heirlooms.find(item=>item.pawned && HEIRLOOM_LINES[item.id]);
        const shots = [
            { id: 'office', duration: 1.85, draw: (art, g, t)=>art.drawOffice(g, t) },
            {
                id: 'release', duration: 3.55, draw: (art, g, t)=>art.drawRelease(g, t),
                subtitle: { at: 0.84, speaker: 'MR. VANE', text: "You don't owe me another night." },
                cues: [
                    [0.52, game=>{ audio.stamp(); game.shake(2, 0.18); }],
                    [0.87, ()=>audio.voice(150)], [1.67, ()=>audio.paper()]
                ]
            },
            {
                id: 'burn', duration: 4.13, draw: (art, g, t)=>art.drawBurn(g, t),
                cues: [[0.73, ()=>audio.nz(0.85, 0.06, 'bandpass', 1350)], [2.05, ()=>audio.nz(0.65, 0.03, 'bandpass', 950)]]
            }
        ];
        if (lost) shots.push({
            id: 'heirloom', duration: 2.15, draw: (art, g, t)=>art.drawHeirloom(g, t, lost.id),
            subtitle: { at: 0.35, text: HEIRLOOM_LINES[lost.id] }
        });
        return [...shots, stairs, street];
    }

    const opening = LOSS_OPENINGS[run.ending] ?? LOSS_OPENINGS.missed;
    return [
        {
            id: 'loss', duration: 3.35, draw: opening.draw,
            subtitle: { at: 0.85, text: opening.caption }, cues: opening.cues
        },
        {
            id: 'close', duration: 3.35, draw: (art, g, t)=>art.drawClosed(g, t),
            subtitle: { at: 1.05, speaker: 'MR. VANE', text: 'The tables are closed. Your account is still open.' },
            cues: [[0.37, ()=>audio.paper()], [1.19, ()=>audio.stamp()], [1.39, ()=>audio.voice(150)]]
        },
        {
            id: 'hall', duration: 3.5, draw: (art, g, t)=>art.drawHall(g, t),
            cues: [0.67, 1.32, 1.97, 2.62].map(time=>[time, ()=>audio.tick()])
        },
        stairs,
        street
    ];
}

function drawSubtitle(g, subtitle, time, duration) {
    if (!subtitle) return;
    const opacity = progress(time, subtitle.at, subtitle.at + 0.22) * (1 - progress(time, duration - 0.29, duration));
    if (!opacity) return;
    const lines = wrap(subtitle.text, 306);
    const w = 20 + Math.max(measure(subtitle.speaker ?? '', 1, 'sm'), ...lines.map(line=>measure(line)));
    const heading = subtitle.speaker ? 9 : 0;
    const h = 10 + heading + lines.length * BODY_LINE_HEIGHT;
    const x = Math.floor((W - w) / 2);
    const y = H - h - 13;
    g.alpha(opacity, ()=>{
        g.rect(x + 2, y + 2, w, h, P.ink0);
        g.panel(x, y, w, h, P.ink0, P.ink3, P.amber1);
        if (subtitle.speaker) g.text(subtitle.speaker, x + 9, y + 5, P.amber3, { size: 'sm' });
        for (const [i, line] of lines.entries()) g.text(line, x + 9, y + 5 + heading + i * BODY_LINE_HEIGHT, P.bone);
    });
}

export class Epilogue {
    index = 0;
    cueIndex = 0;
    time = 0;
    backdropTime = 0;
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
        audio.music(this.win ? 'dawn' : 'ruin');
        audio.rain(this.win ? 0 : 0.72, false);
    }
    update(dt) {
        if (this.done) {
            this.backdropTime += dt;
            if (!this.win) this.art.update('street', dt);
            return;
        }
        let remaining = dt;
        while (remaining > 0 && !this.done) {
            const shot = this.shots[this.index];
            const step = Math.min(remaining, shot.duration - this.time);
            this.time += step;
            remaining -= step;
            this.art.update(shot.id, step);
            const cues = shot.cues ?? [];
            while (this.cueIndex < cues.length && this.time >= cues[this.cueIndex][0]) {
                const [, play] = cues[this.cueIndex++];
                play(this.game);
            }
            if (this.time >= shot.duration) {
                this.index++;
                this.time = 0;
                this.cueIndex = 0;
                if (this.index === this.shots.length) this.finish();
            }
        }
    }
    draw(g, skipHover, skipPressed) {
        if (this.done) {
            this.art.drawStreet(g, STREET_DURATION + this.backdropTime, STREET_DURATION);
            return;
        }
        const shot = this.shots[this.index];
        shot.draw(this.art, g, this.time);
        const out = shot.id === 'street' ? 1 : 1 - progress(this.time, shot.duration - 0.24, shot.duration);
        const visibility = progress(this.time, 0, 0.29) * out;
        if (visibility < 1) g.alpha(1 - visibility, ()=>g.rect(0, 0, W, H, P.ink0));
        g.rect(0, 0, W, 16, P.ink0);
        g.rect(0, H - 10, W, 10, P.ink0);
        g.text(this.title, 8, 6, this.win ? P.amber3 : P.red4, { size: 'sm' });
        drawSubtitle(g, shot.subtitle, this.time, shot.duration);
        drawButton(g, ...EPILOGUE_SKIP, 'Skip', { key: 'escape', cap: 'ESC', hover: skipHover, pressed: skipPressed });
    }
}
