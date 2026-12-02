import { H, W } from './gfx.js';
export class Input {
    mx = -100;
    my = -100;
    down = false;
    pressed = false;
    released = false;
    keys = new Set();
    hit = new Set();
    el = null;
    onFirstGesture = null;
    gestured = false;
    attach(el) {
        this.el = el;
        const pos = (e)=>{
            const r = el.getBoundingClientRect();
            this.mx = (e.clientX - r.left) / r.width * W;
            this.my = (e.clientY - r.top) / r.height * H;
        };
        const gesture = ()=>{
            if (!this.gestured) {
                this.gestured = true;
                this.onFirstGesture?.();
            }
        };
        const move = (e)=>pos(e);
        const down = (e)=>{
            pos(e);
            gesture();
            this.down = true;
            this.pressed = true;
        };
        const up = (e)=>{
            pos(e);
            this.down = false;
            this.released = true;
        };
        const kd = (e)=>{
            gesture();
            const k = e.key.toLowerCase();
            if ([
                ' ',
                'arrowup',
                'arrowdown',
                'arrowleft',
                'arrowright'
            ].includes(k)) e.preventDefault();
            if (!this.keys.has(k)) this.hit.add(k);
            this.keys.add(k);
        };
        const ku = (e)=>this.keys.delete(e.key.toLowerCase());
        const blur = ()=>this.keys.clear();
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerdown', down);
        window.addEventListener('pointerup', up);
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        window.addEventListener('blur', blur);
        return ()=>{
            this.el = null;
            this.keys.clear();
            this.hit.clear();
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerdown', down);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('keydown', kd);
            window.removeEventListener('keyup', ku);
            window.removeEventListener('blur', blur);
        };
    }
    held(...k) {
        return k.some((x)=>this.keys.has(x));
    }
    key(...k) {
        return k.some((x)=>this.hit.has(x));
    }
    over(x, y, w, h) {
        return this.mx >= x && this.mx < x + w && this.my >= y && this.my < y + h;
    }
    consume() {
        this.pressed = false;
        this.hit.clear();
    }
    setCursor(c) {
        if (this.el && this.el.style.cursor !== c) this.el.style.cursor = c;
    }
    endFrame() {
        this.pressed = false;
        this.released = false;
        this.hit.clear();
    }
}
