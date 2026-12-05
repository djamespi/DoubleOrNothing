import { H, W } from './gfx.js';

function cursorImage(file, x, y, fallback) {
    const url = new URL(`../cursors/${file}.png`, import.meta.url);
    return `url("${url.href}") ${x} ${y}, ${fallback}`;
}

const cursors = {
    default: cursorImage('arrow', 2, 0, 'default'),
    pointer: cursorImage('point', 11, 1, 'pointer'),
    grab: cursorImage('open-hand', 16, 16, 'grab'),
    grabbing: cursorImage('closed-hand', 16, 16, 'grabbing')
};

export class Input {
    mx = -100;
    my = -100;
    down = false;
    pressed = false;
    released = false;
    scrollY = 0;
    keys = new Set();
    hit = new Set();
    el = null;
    onFirstGesture = null;
    gestured = false;
    attach(el) {
        this.el = el;
        const previousCursor = el.style.cursor;
        this.setCursor('default');
        const pos = (e)=>{
            const r = el.getBoundingClientRect();
            this.mx = (e.clientX - r.left) / r.width * W;
            this.my = (e.clientY - r.top) / r.height * H;
            return r;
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
        const cancel = ()=>{
            this.down = false;
            this.pressed = false;
        };
        const wheel = (e)=>{
            if (e.ctrlKey) return;
            const bounds = pos(e);
            const scale = e.deltaMode === 1 ? 12 : e.deltaMode === 2 ? H : H / bounds.height;
            this.scrollY += e.deltaY * scale;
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
        const blur = ()=>{
            this.keys.clear();
            cancel();
            this.scrollY = 0;
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerdown', down);
        el.addEventListener('wheel', wheel, { passive: true });
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', cancel);
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        window.addEventListener('blur', blur);
        return ()=>{
            el.style.cursor = previousCursor;
            this.el = null;
            this.keys.clear();
            this.hit.clear();
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerdown', down);
            el.removeEventListener('wheel', wheel);
            window.removeEventListener('pointerup', up);
            window.removeEventListener('pointercancel', cancel);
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
    setCursor(state) {
        const cursor = cursors[state] ?? state;
        if (this.el && this.el.style.cursor !== cursor) this.el.style.cursor = cursor;
    }
    endFrame() {
        this.pressed = false;
        this.released = false;
        this.scrollY = 0;
        this.hit.clear();
    }
}
