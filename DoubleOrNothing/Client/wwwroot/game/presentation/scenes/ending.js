import { audio } from '../../engine/audio.js';
import { BODY_LINE_HEIGHT, wrap } from '../../engine/font.js';
import { H, W, clamp } from '../../engine/gfx.js';
import { P } from '../../engine/palette.js';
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
                return;
            }
            this.epilogue.update(dt);
            return;
        }

        this.summaryTime += dt;
        this.epilogue.update(dt);
        if (this.summaryTime >= 0.6 && (input.key('enter', ' ') || input.pressed)) {
            input.consume();
            audio.select();
            this.game.go(()=>new TitleScene(this.game));
        }
    }
    draw(g) {
        this.epilogue.draw(g, this.skipHover, this.skipHover && this.game.input.down);
        if (!this.epilogue.done) return;
        this.drawSummary(g);
    }
    drawSummary(g) {
        const r = this.run;
        const accent = this.win ? P.amber4 : P.red4;
        const rim = this.win ? P.amber1 : P.red2;
        const kept = r.heirlooms.filter(item=>!item.pawned).length;
        const stats = [
            ['Nights', `${r.night} / ${r.maxNights}`],
            ['Hands played', String(r.played)],
            ['Biggest win', money(r.biggest)],
            ['Best streak', String(r.bestStreak)],
            ['Heirlooms kept', `${kept} / ${r.heirlooms.length}`],
            this.win ? ['Walked out with', money(r.cash)] : ['Debt remaining', money(r.debt)]
        ];
        const outcome = wrap(OUTCOMES[r.ending] ?? OUTCOMES.missed, 272);
        const statsY = 70 + (outcome.length - 1) * BODY_LINE_HEIGHT;
        const footerY = statsY + 83;
        const alpha = clamp(this.summaryTime / 0.48, 0, 1);

        g.alpha(alpha, ()=>{
            g.alpha(0.61, ()=>g.rect(0, 0, W, H, P.ink0));
            g.rect(42, 28, 304, footerY - 2, P.ink0);
            g.panel(40, 26, 304, footerY - 2, P.ink1, rim, P.ink3);
            g.text(this.epilogue.title, W / 2, 35, accent, { scale: 2, align: 'center', shadow: rim });
            for (const [i, line] of outcome.entries()) {
                g.text(line, W / 2, 55 + i * BODY_LINE_HEIGHT, P.bone, { align: 'center' });
            }
            for (const [i, [label, value]] of stats.entries()) {
                const y = statsY + i * 12;
                g.text(label, 84, y, P.fog);
                g.text(value, 300, y, accent, { align: 'right' });
                g.rect(84, y + 9, 216, 1, P.ink2);
            }
            g.text('Press Enter or click to play again', W / 2, footerY, P.pale, { align: 'center' });
        });
    }
}
