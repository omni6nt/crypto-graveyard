"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, } from "react";
import { createPortal, flushSync } from "react-dom";
import { Grabfold } from "./book.js";
const keys = new WeakMap();
let counter = 0;
function keyOf(slot) {
    let key = keys.get(slot);
    if (!key) {
        key = `grabfold-${++counter}`;
        keys.set(slot, key);
    }
    return key;
}
/** Only the plain values: callbacks and the renderer are read live. */
function plainOptions(props) {
    const { renderPage: _renderPage, position: _position, defaultPosition: _defaultPosition, onPositionChange: _onPositionChange, onTurn: _onTurn, onTurnStart: _onTurnStart, onLayoutChange: _onLayoutChange, sound: _sound, hard: _hard, foldRenderer: _foldRenderer, className: _className, style: _style, ...rest } = props;
    return rest;
}
export const GrabfoldBook = forwardRef(function GrabfoldBook(props, ref) {
    const host = useRef(null);
    const book = useRef(null);
    const latest = useRef(props);
    /**
     * A controlled position that changed while a turn was running, to turn to
     * once it lands. Recorded when it happens, never guessed afterwards from
     * the props: at the moment a turn lands React has not re-rendered yet, and
     * the props still say where the book *was*.
     */
    const pending = useRef(null);
    const [slots, setSlots] = useState(() => new Map());
    const options = plainOptions(props);
    const optionsKey = JSON.stringify(options);
    const firstKey = useRef(optionsKey);
    useLayoutEffect(() => {
        latest.current = props;
    });
    useLayoutEffect(() => {
        const element = host.current;
        if (!element)
            return;
        // Once the book is live, a page is painted synchronously: at the end of
        // a turn the sheet is taken away and the page it became is shown in the
        // same frame, and a page that arrived a tick late would blink. React
        // does not allow that from inside its own effects, which is the only
        // time `live` is false.
        let live = false;
        const update = (change) => {
            if (live)
                flushSync(() => setSlots(change));
            else
                setSlots(change);
        };
        const instance = new Grabfold(element, {
            ...plainOptions(latest.current),
            position: latest.current.position ?? latest.current.defaultPosition,
            render(slot, page) {
                update((map) => new Map(map).set(slot, page));
                return () => update((map) => {
                    const next = new Map(map);
                    next.delete(slot);
                    return next;
                });
            },
            onTurnStart: (event) => latest.current.onTurnStart?.(event),
            onTurn: (event) => {
                latest.current.onTurn?.(event);
                latest.current.onPositionChange?.(event.to);
                const wanted = pending.current;
                pending.current = null;
                if (wanted !== null && wanted !== instance.position) {
                    queueMicrotask(() => void instance.turnTo(wanted));
                }
            },
            onLayoutChange: (layout) => latest.current.onLayoutChange?.(layout),
            // Read live, so a sound created in render or swapped later is the one heard.
            sound: { play: (event) => latest.current.sound?.play(event) },
            // Likewise which sheets are rigid, which is a function and so cannot
            // go through the options compared by value.
            hard: (sheet) => latest.current.hard?.(sheet) ?? false,
            // Made once, when the book is: a renderer holds a GPU context.
            foldRenderer: latest.current.foldRenderer,
        });
        book.current = instance;
        live = true;
        return () => {
            live = false;
            instance.destroy();
            book.current = null;
        };
    }, []);
    // Options changed after mount. Deferred out of the effect so the pages the
    // change asks for can be painted synchronously, like every other.
    useEffect(() => {
        if (optionsKey === firstKey.current)
            return;
        firstKey.current = "";
        const next = JSON.parse(optionsKey);
        queueMicrotask(() => book.current?.setOptions(next));
    }, [optionsKey]);
    // A controlled position: turn to it, animated, when it changes. If a turn
    // is already running, it is turned to once that one lands.
    useEffect(() => {
        const wanted = props.position;
        if (wanted === undefined)
            return;
        queueMicrotask(() => {
            const instance = book.current;
            if (!instance || instance.position === wanted)
                return;
            if (instance.isTurning)
                pending.current = wanted;
            else
                void instance.turnTo(wanted);
        });
    }, [props.position]);
    useImperativeHandle(ref, () => ({
        next: () => book.current?.next() ?? Promise.resolve(false),
        prev: () => book.current?.prev() ?? Promise.resolve(false),
        turnTo: (position) => book.current?.turnTo(position) ?? Promise.resolve(false),
        jumpTo: (position) => book.current?.jumpTo(position),
        canNext: () => book.current?.canNext() ?? false,
        canPrev: () => book.current?.canPrev() ?? false,
        get position() {
            return book.current?.position ?? -1;
        },
        get layout() {
            return book.current?.layout ?? "spread";
        },
        get book() {
            return book.current;
        },
    }), []);
    return (_jsx("div", { ref: host, className: props.className, style: props.style, children: [...slots].map(([slot, page]) => createPortal(props.renderPage(page), slot, keyOf(slot))) }));
});
//# sourceMappingURL=react.js.map