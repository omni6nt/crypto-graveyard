import { arrivalTime } from "./model.js";
/* ------------------------------------------------------------------ timing */
/**
 * How far into a take to start it, in seconds.
 *
 * The take lands at `landsAt`; the page lands `arrivalTime(remaining)` from
 * now. Playing at `rate`, the take covers `rate` seconds of itself per second
 * of real time, so it has to start that much further back. A turn with all
 * its travel ahead gets most of the sound; a drag let go near the end gets
 * little more than the landing; an instant turn gets only the landing.
 */
export function startOffset(landsAt, remainingMs, rate = 1) {
    if (landsAt === undefined)
        return 0;
    return Math.max(0, landsAt - (arrivalTime(Math.max(0, remainingMs)) / 1000) * rate);
}
/**
 * Which take to play next, 0-based. Never the one just played: the same
 * sound twice running is what makes a sound effect sound like one.
 */
export function nextTake(previous, count, random = Math.random) {
    if (count <= 1)
        return 0;
    if (previous === null || previous < 0 || previous >= count) {
        return Math.floor(random() * count);
    }
    // Pick among the others and step over the last, so each stays equally likely.
    const pick = Math.floor(random() * (count - 1));
    return pick >= previous ? pick + 1 : pick;
}
/** A `data:` URI's bytes, read without fetch so no connect-src policy is needed. */
export function dataUriBytes(uri) {
    const match = /^data:[^,]*?(;base64)?,(.*)$/s.exec(uri);
    if (!match)
        return null;
    const body = match[2];
    if (!match[1])
        return new TextEncoder().encode(decodeURIComponent(body)).buffer;
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1)
        bytes[index] = binary.charCodeAt(index);
    return bytes.buffer;
}
/* ------------------------------------------------------------------ player */
/** A very short fade in, so a take started partway through never clicks on. */
const FADE_IN = 0.012;
export function createPageTurnSound(options) {
    const random = options.random ?? Math.random;
    const mirrorBack = options.mirrorBack ?? true;
    const sync = options.sync ?? true;
    const pitchVariation = Math.max(0, options.pitchVariation ?? 0.03);
    const sources = new Set(options.sources ?? ["drag", "api", "keyboard"]);
    let volume = clampVolume(options.volume ?? 0.7);
    let muted = options.muted ?? false;
    const hasWindow = typeof window !== "undefined";
    let context = options.context ?? null;
    const ownContext = !options.context;
    let decoder = null;
    const buffers = new Map();
    // The last take played, per set and direction, so none repeats back to back.
    const last = new Map();
    function live() {
        if (context)
            return context;
        if (!hasWindow)
            return null;
        const Ctor = window.AudioContext ??
            window.webkitAudioContext;
        if (!Ctor)
            return null;
        context = new Ctor();
        return context;
    }
    /**
     * A context to decode on before anyone has touched the page. A live one made
     * then would start suspended and have the browser complain; an offline one
     * never plays, so it is allowed any time, and what it decodes plays just as
     * well on the live one later.
     */
    function decoding() {
        if (context)
            return context;
        if (decoder)
            return decoder;
        if (hasWindow && typeof OfflineAudioContext !== "undefined") {
            decoder = new OfflineAudioContext(2, 1, 48000);
            return decoder;
        }
        return live();
    }
    function load(take) {
        let pending = buffers.get(take);
        if (pending)
            return pending;
        pending = (async () => {
            const src = take.src;
            if (typeof AudioBuffer !== "undefined" && src instanceof AudioBuffer)
                return src;
            let bytes;
            if (typeof src === "string") {
                bytes = src.startsWith("data:")
                    ? dataUriBytes(src)
                    : await fetch(src).then((response) => {
                        if (!response.ok)
                            throw new Error(String(response.status));
                        return response.arrayBuffer();
                    });
            }
            else {
                // decodeAudioData takes the bytes over, so it is given a copy and the
                // caller's buffer stays usable.
                bytes = src.slice(0);
            }
            const ctx = decoding();
            return bytes && ctx ? await ctx.decodeAudioData(bytes) : null;
        })().catch(() => null); // A sound that will not load is silence, never an error.
        buffers.set(take, pending);
        return pending;
    }
    /**
     * Lets the browser play from the first touch onwards. Safari only lets a
     * context start from inside a gesture, and a dragged page is heard on
     * release, after the gesture that began it; waking the context on the
     * first press means every sound after that finds it running.
     */
    const wake = () => {
        const ctx = live();
        if (ctx && ctx.state === "suspended")
            void ctx.resume();
        if (ctx?.state === "running")
            unlisten();
    };
    const gestures = ["pointerdown", "keydown", "touchend"];
    let listening = false;
    function listen() {
        if (!hasWindow || listening || context?.state === "running")
            return;
        listening = true;
        for (const type of gestures)
            window.addEventListener(type, wake, true);
    }
    function unlisten() {
        if (!hasWindow || !listening)
            return;
        listening = false;
        for (const type of gestures)
            window.removeEventListener(type, wake, true);
    }
    listen();
    function play(event) {
        // A player used again after dispose() — React's strict mode does exactly
        // that — picks itself back up rather than staying deaf on Safari.
        listen();
        if (muted || !sources.has(event.source))
            return;
        const back = event.direction === "prev";
        const board = event.hard && options.boardTakes && options.boardTakes.length > 0;
        // A board has its own sounds and is mirrored going back; paper may have
        // its own sounds for going back instead.
        const own = !board && back && options.backTakes && options.backTakes.length > 0;
        const set = board ? options.boardTakes : own ? options.backTakes : options.takes;
        if (set.length === 0)
            return;
        const mirror = back && !own && mirrorBack;
        const key = `${board ? "board" : "page"}:${event.direction}`;
        const index = nextTake(last.get(key) ?? null, set.length, random);
        last.set(key, index);
        const take = set[index];
        const rate = 1 + (random() * 2 - 1) * pitchVariation;
        const ctx = live();
        if (!ctx)
            return;
        if (ctx.state === "suspended")
            void ctx.resume();
        const asked = performance.now();
        void load(take).then((buffer) => {
            if (!buffer || muted)
                return;
            // Anything spent waiting for a first load comes off the turn's time.
            const remaining = event.duration - (performance.now() - asked);
            const offset = sync ? startOffset(take.landsAt, remaining, rate) : 0;
            if (offset >= buffer.duration)
                return;
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.playbackRate.value = rate;
            const gain = ctx.createGain();
            const now = ctx.currentTime;
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(volume, now + FADE_IN);
            if (mirror && buffer.numberOfChannels === 2) {
                // The page travels the other way, so the stereo does too.
                const split = ctx.createChannelSplitter(2);
                const merge = ctx.createChannelMerger(2);
                source.connect(split);
                split.connect(merge, 0, 1);
                split.connect(merge, 1, 0);
                merge.connect(gain);
            }
            else {
                source.connect(gain);
            }
            gain.connect(ctx.destination);
            source.start(now, offset);
        });
    }
    return {
        play,
        async preload() {
            listen();
            const all = [...options.takes, ...(options.backTakes ?? []), ...(options.boardTakes ?? [])];
            await Promise.all(all.map(load));
        },
        get volume() {
            return volume;
        },
        set volume(value) {
            volume = clampVolume(value);
        },
        get muted() {
            return muted;
        },
        set muted(value) {
            muted = value;
        },
        dispose() {
            unlisten();
            if (ownContext && context)
                void context.close();
            context = null;
            decoder = null;
            buffers.clear();
        },
    };
}
function clampVolume(value) {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.7;
}
//# sourceMappingURL=sound.js.map