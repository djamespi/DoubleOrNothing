export const TABLE_TRACKS = {
    blackjack: {
        bpm: 86,
        swing: 0.61,
        chords: [
            'D3 F3 A3 C4 E4', 'G3 B3 D4 F4 A4',
            'C3 E3 G3 B3 D4', 'A2 C3 E3 G3',
            'F3 A3 C4 E4', 'B2 D3 F3 A3',
            'E3 G#3 B3 D4', 'A2 C3 E3 G3'
        ],
        melody: [
            'F5 - . E5 D5 - A4 .',
            'B4 - D5 - F5 - . E5',
            'E5 - - D5 B4 - G4 .',
            'A4 - - . C5 - E5 .',
            'G5 - E5 - C5 - A4 .',
            '. D5 F5 - E5 - D5 .',
            'B4 - D5 - F5 - G#4 .',
            'A4 - - - . . E5 .'
        ],
        bass: 'walk',
        drums: 'brush',
        comp: 'charleston',
        lead: 'bell',
        improvise: false,
        leadVol: 0.045
    },
    slots: {
        bpm: 126,
        swing: 0.52,
        chords: [
            'C3 D#3 G3 A#3', 'G#2 C3 D#3 G3',
            'D#3 G3 A#3 D4', 'G3 B3 D4 F4',
            'C3 D#3 G3 A#3', 'F3 G#3 C4 D#4',
            'D3 F3 G#3 C4', 'G3 B3 D4 F4'
        ],
        melody: [
            'C5 G5 . Bb5 G5 - Eb5 .',
            'Ab4 C5 Eb5 - G5 Eb5 C5 .',
            'Bb4 Eb5 G5 . Bb5 - G5 D5',
            'D5 F5 B5 - A5 F5 D5 .',
            'C5 . Eb5 G5 Bb5 G5 Eb5 .',
            'F5 C6 . Bb5 Ab5 - F5 .',
            'D5 F5 Ab5 C6 Ab5 - F5 D5',
            'B4 D5 F5 - G5 F5 D5 B4'
        ],
        bass: 'half',
        drums: 'tick',
        comp: 'arp',
        lead: 'bell',
        improvise: false,
        leadVol: 0.038
    },
    dice: {
        bpm: 102,
        swing: 0.56,
        chords: [
            'D3 F3 A3 C4', 'D3 F3 Ab3 C4',
            'Bb2 D3 F3 A3', 'A2 C#3 E3 G3',
            'D3 F3 A3 C4', 'F3 Ab3 B3 D4',
            'G2 Bb2 D3 F3', 'A2 C#3 E3 G3'
        ],
        melody: [
            'D4 . . A4 . C5 - .',
            'D4 . F4 . Ab4 - F4 .',
            'Bb4 - . F4 . A4 - .',
            'E4 . G4 . C#5 - - .',
            'D4 . A4 . F5 - E5 .',
            'D5 . B4 . Ab4 - F4 .',
            'G4 - . D5 . Bb4 - .',
            'A4 . G4 . C#5 - . E4'
        ],
        bass: 'root',
        drums: 'tick',
        comp: 'arp',
        lead: 'pulse',
        improvise: false,
        leadVol: 0.037
    },
    hilo: {
        bpm: 76,
        swing: 0.56,
        chords: [
            'F3 Ab3 C4 Eb4', 'Db3 F3 Ab3 C4',
            'Bb2 Db3 F3 Ab3', 'C3 E3 G3 Bb3',
            'F3 Ab3 C4 Eb4', 'Ab2 C3 Eb3 G3',
            'Db3 F3 Ab3 C4', 'C3 E3 G3 Bb3'
        ],
        melody: [
            'F4 - Ab4 - C5 - - .',
            'Db5 - C5 - Ab4 - - .',
            'Bb4 - Db5 - F5 - - .',
            'G5 - E5 - C5 - Bb4 .',
            'Ab4 - C5 - Eb5 - - .',
            'G5 - Eb5 - C5 - - .',
            'Db5 - F5 - Ab5 - - .',
            'G5 - E5 - C5 - - .'
        ],
        bass: 'half',
        drums: 'none',
        comp: 'pad',
        lead: 'bell',
        improvise: false,
        leadVol: 0.042
    },
    rats: {
        bpm: 150,
        swing: 0.62,
        chords: [
            'G3 Bb3 D4 F4', 'G3 Bb3 D4 F4',
            'C3 Eb3 G3 Bb3', 'C3 Eb3 G3 Bb3',
            'Eb3 G3 Bb3 D4', 'D3 F#3 A3 C4',
            'G3 Bb3 D4 F4', 'D3 F#3 A3 C4'
        ],
        melody: [
            'G4 Bb4 D5 F5 D5 Bb4 G4 .',
            'Bb4 D5 G5 - F5 D5 Bb4 G4',
            'C5 Eb5 G5 Bb5 G5 Eb5 C5 .',
            'Eb5 G5 C6 - Bb5 G5 Eb5 C5',
            'Bb4 Eb5 G5 . Bb5 G5 Eb5 .',
            'A4 C5 D5 F#5 A5 F#5 D5 C5',
            'Bb4 D5 G5 F5 D5 Bb4 G4 .',
            'A4 C5 D5 F#5 G5 F#5 D5 .'
        ],
        bass: 'walk',
        drums: 'jazz',
        comp: 'charleston',
        lead: 'pulse',
        improvise: false,
        leadVol: 0.032
    },
    roulette: {
        bpm: 110,
        swing: 0.54,
        chords: [
            'A2 C3 E3 G3 B3', 'F3 A3 C4 E4',
            'D3 F3 A3 C4', 'E3 G#3 B3 D4',
            'A2 C3 E3 G3 B3', 'C3 E3 G3 B3',
            'B2 D3 F3 A3', 'E3 G#3 B3 D4'
        ],
        melody: [
            'E5 - C5 B4 A4 - C5 .',
            'E5 - F5 A5 G5 - E5 .',
            'F5 - A5 C6 A5 - F5 .',
            'E5 G#5 B5 D6 B5 - G#5 .',
            'A5 - E5 C5 B4 - C5 .',
            'G5 - E5 D5 C5 - E5 .',
            'F5 - A5 B5 A5 - F5 .',
            'E5 G#5 B5 D6 B5 - G#5 .'
        ],
        bass: 'half',
        drums: 'brush',
        comp: 'arp',
        lead: 'bell',
        improvise: false,
        leadVol: 0.043
    }
};
