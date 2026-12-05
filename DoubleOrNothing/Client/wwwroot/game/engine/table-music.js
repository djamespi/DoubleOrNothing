// Each row is a bar of eighth notes. A dash holds the note and a dot leaves space.
export const TABLE_TRACKS = {
    blackjack: {
        bpm: 78, swing: 0.59, bass: 'half', bassVol: 0.064,
        chordSteps: [3], lead: 'piano', leadVol: 0.085,
        chords: [
            'F3 Ab3 C4 Eb4', 'Bb3 D4 F4 Ab4', 'Eb3 G3 Bb3 D4', 'Eb3 G3 Bb3 C4',
            'Ab3 C4 Eb4 G4', 'G3 Bb3 D4 F4', 'C3 E3 G3 Bb3', 'C3 E3 G3 Bb3'
        ],
        melody: [
            '. . C5 - Ab4 - G4 .', 'F4 - - . . Ab4 Bb4 -',
            'G4 - - - . . F4 G4', 'Bb4 - G4 - . . . .',
            '. . C5 - Eb5 - C5 .', 'Bb4 - - . G4 - F4 .',
            'E4 - G4 - Bb4 - . .', 'G4 - - - . . . .'
        ]
    },
    slots: {
        bpm: 96, swing: 0.5, bass: 'half', bassVol: 0.058,
        chordSteps: [6], lead: 'mallet', leadVol: 0.087,
        chords: [
            'C3 Eb3 G3 Bb3', 'Ab3 C4 Eb4 G4', 'Eb3 G3 Bb3 D4', 'G3 B3 D4 F4',
            'C3 Eb3 G3 Bb3', 'F3 Ab3 C4 Eb4', 'G3 B3 D4 F4', 'C3 Eb3 G3 Bb3'
        ],
        melody: [
            'G4 . C5 Eb5 . . G4 .', 'Ab4 . C5 Eb5 . . . .',
            'Bb4 . G4 - . Eb4 G4 .', 'D5 - B4 - . . . .',
            'G4 . C5 Eb5 . . G5 .', 'F5 - C5 . Ab4 - . .',
            'D5 . B4 D5 . . B4 .', 'C5 - - . . . . .'
        ]
    },
    dice: {
        bpm: 82, swing: 0.54, bass: 'root', bassVol: 0.075,
        chordSteps: [5], lead: 'mallet', leadVol: 0.09,
        chords: [
            'D3 F3 A3 C4', 'D3 F3 A3 C4', 'Bb3 D4 F4 A4', 'A3 C#4 E4 G4',
            'D3 F3 A3 C4', 'G3 Bb3 D4 F4', 'A3 C#4 E4 G4', 'D3 F3 A3 C4'
        ],
        melody: [
            'D4 . . A3 D4 - . .', 'D4 . . A3 F4 - . .',
            'F4 - . . D4 . Bb3 .', 'E4 - - . . C#4 . .',
            'D4 . . A3 A4 - . .', 'G4 - . D4 Bb3 - . .',
            'A3 . . E4 C#4 - . .', 'D4 - - . . . . .'
        ]
    },
    hilo: {
        bpm: 69, swing: 0.5, bass: 'root', bassVol: 0.055,
        chordSteps: [2], lead: 'reed', leadVol: 0.073,
        chords: [
            'G3 Bb3 D4 F4', 'Eb3 G3 Bb3 D4', 'C3 Eb3 G3 Bb3', 'D3 F#3 A3 C4',
            'G3 Bb3 D4 F4', 'Bb3 D4 F4 A4', 'D3 F#3 A3 C4', 'G3 Bb3 D4 F4'
        ],
        melody: [
            '. . G4 - Bb4 - D5 -', 'D5 - Bb4 - G4 - . .',
            '. . G4 - C5 - Eb5 -', 'D5 - A4 - F#4 - . .',
            '. . Bb4 - D5 - F5 -', 'F5 - D5 - Bb4 - . .',
            'A4 - - . F#4 - . .', 'G4 - - - . . . .'
        ]
    },
    rats: {
        bpm: 119, swing: 0.62, bass: 'half', bassVol: 0.07,
        chordSteps: [2, 6], lead: 'piano', leadVol: 0.082,
        chords: [
            'A3 C4 E4 G4', 'D3 F3 A3 C4', 'A3 C4 E4 G4', 'E3 G#3 B3 D4',
            'A3 C4 E4 G4', 'F3 A3 C4 E4', 'E3 G#3 B3 D4', 'A3 C4 E4 G4'
        ],
        melody: [
            '. E4 A4 . C5 - A4 .', '. F4 A4 . D5 - C5 .',
            'E5 - C5 A4 . . E4 .', 'G#4 . B4 - . . . .',
            '. E4 A4 . C5 E5 C5 .', 'A4 . C5 - . A4 F4 .',
            'E4 G#4 B4 . D5 - B4 .', 'A4 - - . . . . .'
        ]
    },
    roulette: {
        bpm: 90, swing: 0.5, stepsPerBar: 6, bass: 'root', bassVol: 0.064,
        chordSteps: [2, 4], lead: 'reed', leadVol: 0.074,
        chords: [
            'E3 G3 B3 D4', 'C3 E3 G3 B3', 'A3 C4 E4 G4', 'B3 D#4 F#4 A4',
            'E3 G3 B3 D4', 'G3 B3 D4 F#4', 'B3 D#4 F#4 A4', 'E3 G3 B3 D4'
        ],
        melody: [
            'B4 - G4 E4 G4 -', 'B4 - G4 E4 . .',
            'C5 - A4 E4 A4 -', 'B4 - F#4 D#4 . .',
            'B4 - E5 B4 G4 -', 'D5 - B4 G4 . .',
            'F#4 - A4 F#4 D#4 -', 'E4 - - - . .'
        ]
    }
};
