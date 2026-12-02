import { measure, textInkBounds } from '../engine/font.js';
import { P } from '../engine/palette.js';

const TONES = {
    gold: { body: P.amber2, hi: P.amber3, lo: P.amber0, text: P.ink0 },
    red: { body: P.red2, hi: P.red3, lo: P.red0, text: P.bone },
    green: { body: P.green2, hi: P.green3, lo: P.green0, text: P.bone },
    dark: { body: P.ink2, hi: P.ink3, lo: P.ink0, text: P.pale }
};

function fitLabel(label, maxWidth) {
    const size = measure(label) > maxWidth ? 'sm' : 'md';
    if (measure(label, 1, size) <= maxWidth) return { text: label, size };

    let prefix = label;
    while (prefix && measure(`${prefix}...`, 1, size) > maxWidth) prefix = prefix.slice(0, -1);
    return { text: measure('...', 1, size) <= maxWidth ? `${prefix}...` : '', size };
}

export function drawButton(g, x, y, w, h, label, o) {
    const tone = TONES[o.tone ?? 'dark'];
    const cap = o.key ? (o.cap ?? o.key.slice(0, 3)).toUpperCase() : '';
    const capWidth = cap ? measure(cap, 1, 'sm') + 2 : 0;
    const gap = cap ? 2 : 0;
    const fitted = fitLabel(label, w - capWidth - gap - 4);
    const textBounds = textInkBounds(fitted.text, fitted.size);
    const capBounds = textInkBounds(cap, 'sm');
    const capHeight = cap ? capBounds.height + 2 : 0;
    const contentWidth = capWidth + gap + measure(fitted.text, 1, fitted.size);
    const contentHeight = Math.max(textBounds.height, capHeight);
    const insetX = Math.min(4, Math.floor(w / 12));
    const insetY = h >= 20 ? 2 : 1;
    const width = Math.min(w, Math.max(w - 2 * insetX, contentWidth + 4));
    const height = Math.min(h, Math.max(h - 2 * insetY, contentHeight + 4));
    const left = x + Math.floor((w - width) / 2);
    const top = y + Math.floor((h - height) / 2);
    const offset = o.pressed ? 1 : 0;
    const faceY = top + offset;
    const faceHeight = height - 1 - offset;
    const body = o.disabled ? P.ink2 : o.hover ? tone.hi : tone.body;
    const textColor = o.disabled ? P.slate : tone.text;
    const rim = o.disabled ? P.ink3 : o.hover ? P.bone : tone.hi;

    g.rect(left + 1, top + height - 1, width - 2, 1, o.disabled ? P.ink1 : tone.lo);
    g.rect(left + 1, faceY, width - 2, faceHeight, body);
    g.rect(left, faceY + 1, width, faceHeight - 2, body);
    g.rect(left + 1, faceY, width - 2, 1, rim);
    if (o.pulse && !o.disabled) {
        const a = 0.35 + Math.sin(o.t * 6) * 0.25;
        g.alpha(a, ()=>g.frame(left - 1, faceY - 1, width + 2, faceHeight + 3, tone.hi));
    }

    const contentX = left + Math.floor((width - contentWidth) / 2);
    if (cap) {
        const capY = faceY + Math.floor((faceHeight - capHeight) / 2);
        g.rect(contentX, capY, capWidth, capHeight, o.disabled ? P.ink1 : P.ink0);
        g.text(cap, contentX + 1, capY + 1 - capBounds.top, o.disabled ? P.slate : P.bone, { size: 'sm' });
    }
    const labelY = faceY + Math.floor((faceHeight - textBounds.height) / 2) - textBounds.top;
    g.text(fitted.text, contentX + capWidth + gap, labelY, textColor, { size: fitted.size });
    return fitted.text !== label;
}
