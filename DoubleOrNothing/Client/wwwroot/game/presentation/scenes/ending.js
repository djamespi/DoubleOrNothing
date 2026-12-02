import { audio } from '../../engine/audio.js';
import { H, W, clamp } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
import { drawPerson } from '../art.js';
import { Office, Street, drawWalker } from '../backdrops.js';
import { Epilogue, EPILOGUE_SKIP } from '../epilogue.js';
import { money } from '../game-catalog.js';
import { TitleScene } from './title.js';

const OUTCOMES = {
    free: 'The debt is paid. The street is yours again.',
    bankrupt: 'No chips and nothing to pawn. Vane leaves an apron on the desk.',
    missed: 'Dawn came up short. The ledger stays open.',
    deadline: 'The fifth dawn came with a balance still due.'
};

export class EndingScene {
    summaryTime = 0;
    summaryBackdrop = null;
    skipHover = false;

    constructor(game) {
        this.game = game;
        this.run = game.run;
        this.win = this.run.ending === 'free';
        this.epilogue = new Epilogue(game, this.win);
    }
    enter() {
        this.epilogue.enter();
    }
    update(dt) {
        const input = this.game.input;
        if (!this.epilogue.done) {
            this.skipHover = input.over(...EPILOGUE_SKIP);
            if (this.skipHover) this.game.cursor = 'pointer';
            if (input.key('escape') || (this.skipHover && input.pressed)) {
                input.consume();
                audio.select();
                this.epilogue.finish();
            } else {
                this.epilogue.update(dt);
            }
            if (this.epilogue.done) {
                this.summaryBackdrop = this.win ? new Street(true) : new Office(false);
                audio.music(this.win ? 'dawn' : 'ruin');
                audio.rain(this.win ? 0 : 0.8, !this.win);
            }
            return;
        }

        this.summaryTime += dt;
        this.summaryBackdrop.update(dt);
        if (this.summaryTime >= 0.6 && (input.key('enter', ' ') || input.pressed)) {
            input.consume();
            audio.select();
            this.game.go(()=>new TitleScene(this.game));
        }
    }
    draw(g) {
        if (this.epilogue.done) this.drawSummary(g);
        else this.epilogue.draw(g, this.skipHover, this.skipHover && this.game.input.down);
    }
    drawSummary(g) {
        const r = this.run;
        const t = this.summaryTime;
        if (this.win) {
            this.summaryBackdrop.draw(g, t);
            const x = 192 + t * 18;
            drawWalker(g, x, 166, t, x < 420, 1, P.amber4);
        } else {
            this.summaryBackdrop.draw(g, t, 'angry');
            g.alpha(0.35, ()=>g.rect(0, 0, W, H, P.red0));
            drawPerson(g, 60, 210, {
                facing: 1, t, apron: true, hair: 'slick', rim: P.red3, arm: 'deal'
            });
        }
        const kept = r.heirlooms.filter(item=>!item.pawned).length;
        const stats = [
            ['Nights', `${r.night} / ${r.maxNights}`],
            ['Hands played', String(r.played)],
            ['Biggest win', money(r.biggest)],
            ['Best streak', String(r.bestStreak)],
            ['Heirlooms kept', `${kept} / ${r.heirlooms.length}`],
            this.win ? ['Walked out with', money(r.cash)] : ['Debt remaining', money(r.debt)]
        ];
        g.alpha(clamp(t * 1.2, 0, 1), ()=>{
            g.rect(0, 0, W, 16, P.ink0);
            g.alpha(0.75, ()=>g.rect(40, 26, W - 80, 118, P.ink0));
            g.text(this.epilogue.title, W / 2, 34, this.win ? P.amber4 : P.red3, {
                scale: 2, align: 'center', shadow: this.win ? P.amber1 : P.red0
            });
            g.text(OUTCOMES[r.ending] ?? OUTCOMES.missed, W / 2, 54, P.bone, { align: 'center' });
            for (const [i, [label, value]] of stats.entries()) {
                const y = 70 + i * 11;
                g.text(label, 110, y, P.fog);
                g.text(value, 274, y, this.win ? P.amber3 : P.red4, { align: 'right' });
                g.rect(110, y + 8, 164, 1, P.ink2);
            }
            if (t >= 0.6 && Math.sin(t * 4) > -0.3) {
                g.text('Press Enter or click to play again', W / 2, 152, P.pale, { align: 'center', outline: P.ink0 });
            }
        });
    }
}
