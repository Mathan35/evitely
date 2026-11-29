/**
 * Instant celebrate / party-cracker “dup” when confetti bursts.
 * Uses a pre-decoded AudioBuffer so clicks never wait on network or decode.
 */

const POP_SRC = '/sounds/celebrate-pop.wav';

type WebAudioWindow = Window & {
    webkitAudioContext?: typeof AudioContext;
};

let ctx: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let loadPromise: Promise<AudioBuffer | null> | null = null;
let htmlFallback: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') {
        return null;
    }
    if (ctx) {
        return ctx;
    }
    const Ctor = window.AudioContext || (window as WebAudioWindow).webkitAudioContext;
    if (!Ctor) {
        return null;
    }
    ctx = new Ctor();
    return ctx;
}

async function decodePop(): Promise<AudioBuffer | null> {
    const audio = getAudioContext();
    if (!audio) {
        return null;
    }
    try {
        const res = await fetch(POP_SRC, { cache: 'force-cache' });
        if (!res.ok) {
            return null;
        }
        const raw = await res.arrayBuffer();
        return await audio.decodeAudioData(raw.slice(0));
    } catch {
        return null;
    }
}

function ensureLoaded(): Promise<AudioBuffer | null> {
    if (buffer) {
        return Promise.resolve(buffer);
    }
    if (!loadPromise) {
        loadPromise = decodePop().then((decoded) => {
            buffer = decoded;
            return decoded;
        });
    }
    return loadPromise;
}

function playHtmlFallback(): void {
    try {
        if (!htmlFallback) {
            htmlFallback = new Audio(POP_SRC);
            htmlFallback.preload = 'auto';
            htmlFallback.volume = 0.85;
        }
        const node = htmlFallback.cloneNode(true) as HTMLAudioElement;
        node.volume = 0.85;
        void node.play().catch(() => undefined);
    } catch {
        // Autoplay / missing asset — ignore.
    }
}

/** Warm decode + unlock AudioContext on first gesture (no delay on real click). */
export function warmCelebratePopSound(): void {
    if (typeof window === 'undefined') {
        return;
    }
    void ensureLoaded();
    const audio = getAudioContext();
    if (audio && audio.state === 'suspended') {
        void audio.resume().catch(() => undefined);
    }
    if (!htmlFallback) {
        htmlFallback = new Audio(POP_SRC);
        htmlFallback.preload = 'auto';
        htmlFallback.volume = 0.85;
    }
}

/**
 * Fire the pop immediately. Safe to call from a click handler;
 * overlapping bursts each get their own voice.
 */
export function playCelebratePopSound(): void {
    if (typeof window === 'undefined') {
        return;
    }

    const audio = getAudioContext();
    if (!audio) {
        playHtmlFallback();
        return;
    }

    const start = (decoded: AudioBuffer) => {
        if (audio.state === 'suspended') {
            void audio.resume().then(() => start(decoded)).catch(() => playHtmlFallback());
            return;
        }
        const source = audio.createBufferSource();
        source.buffer = decoded;
        const gain = audio.createGain();
        // Slight lift without clipping — feels present next to confetti.
        gain.gain.value = 0.92;
        source.connect(gain);
        gain.connect(audio.destination);
        try {
            source.start(0);
        } catch {
            playHtmlFallback();
        }
    };

    if (buffer) {
        start(buffer);
        return;
    }

    // First tap before decode finished: kick HTMLAudio so the user never waits,
    // then finish buffering for subsequent clicks.
    playHtmlFallback();
    void ensureLoaded().then((decoded) => {
        if (decoded) {
            buffer = decoded;
        }
    });
}
