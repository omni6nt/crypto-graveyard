/**
 * grabfold for Vue 3.
 *
 * ```vue
 * <GrabfoldBook :sheets="12" covers="hard" v-model:position="at">
 *   <template #page="{ page }">
 *     <MyPage :page="page" />
 *   </template>
 * </GrabfoldBook>
 * ```
 *
 * The book is the framework-free core; each page is the `page` slot,
 * teleported into the element the core hands over for it. So a page is plain
 * Vue — reactive state, components, event handlers — and is never copied: it
 * is moved as the leaf turns and keeps its state.
 */
import { defineComponent, h, onBeforeUnmount, onMounted, shallowRef, Teleport, triggerRef, watch, } from "vue";
import { Grabfold } from "./book.js";
/** The options that are plain values, and so are watched and passed on as they change. */
const PLAIN = [
    "sheets",
    "covers",
    "binding",
    "layout",
    "spreadQuery",
    "pageRatio",
    "fit",
    "duration",
    "commitAt",
    "dragThreshold",
    "gestures",
    "flick",
    "peek",
    "thickness",
    "grabBlock",
    "center",
    "reducedMotion",
    "keyboard",
    "label",
    "shadow",
    "gutter",
    "lift",
];
export const GrabfoldBook = defineComponent({
    name: "GrabfoldBook",
    props: {
        sheets: { type: Number, required: true },
        covers: String,
        hard: Function,
        binding: String,
        layout: String,
        spreadQuery: String,
        pageRatio: Number,
        fit: String,
        /** Where the book is open. With `v-model:position`, turned to, animated, when it changes. */
        position: Number,
        duration: Number,
        commitAt: Number,
        dragThreshold: Number,
        gestures: { type: Boolean, default: undefined },
        flick: { type: Boolean, default: undefined },
        peek: { type: Boolean, default: undefined },
        thickness: Number,
        grabBlock: { type: Boolean, default: undefined },
        center: { type: Boolean, default: undefined },
        reducedMotion: { type: [String, Boolean], default: undefined },
        keyboard: { type: Boolean, default: undefined },
        label: String,
        shadow: Number,
        gutter: Number,
        lift: Number,
        sound: Object,
        foldRenderer: Function,
    },
    emits: {
        turnstart: (_event) => true,
        turn: (_event) => true,
        change: (_event) => true,
        layout: (_layout) => true,
        "update:position": (_position) => true,
    },
    slots: Object,
    setup(props, { emit, slots, expose }) {
        const host = shallowRef(null);
        const book = shallowRef(null);
        const pages = shallowRef(new Map());
        let pending = null;
        const plain = () => Object.fromEntries(PLAIN.map((key) => [key, props[key]]).filter(([, value]) => value !== undefined));
        onMounted(() => {
            const instance = new Grabfold(host.value, {
                ...plain(),
                sheets: props.sheets,
                position: props.position,
                render(slot, page) {
                    pages.value.set(slot, page);
                    triggerRef(pages);
                    return () => {
                        pages.value.delete(slot);
                        triggerRef(pages);
                    };
                },
                // Read when they are needed, so they can be changed at any time.
                hard: (sheet) => props.hard?.(sheet) ?? false,
                sound: { play: (event) => props.sound?.play(event) },
                foldRenderer: props.foldRenderer ?? null,
            });
            instance.on("turnstart", (event) => emit("turnstart", event));
            instance.on("turn", (event) => {
                emit("turn", event);
                const wanted = pending;
                pending = null;
                if (wanted !== null && wanted !== instance.position)
                    queueMicrotask(() => void instance.turnTo(wanted));
            });
            instance.on("change", (event) => {
                emit("change", event);
                emit("update:position", event.position);
            });
            instance.on("layout", (layout) => emit("layout", layout));
            book.value = instance;
        });
        onBeforeUnmount(() => {
            book.value?.destroy();
            book.value = null;
        });
        watch(() => JSON.stringify(plain()), () => book.value?.setOptions(plain()));
        watch(() => props.position, (wanted) => {
            const instance = book.value;
            if (wanted === undefined || !instance || instance.position === wanted)
                return;
            if (instance.isTurning)
                pending = wanted;
            else
                void instance.turnTo(wanted);
        });
        expose({
            next: () => book.value?.next() ?? Promise.resolve(false),
            prev: () => book.value?.prev() ?? Promise.resolve(false),
            turnTo: (position) => book.value?.turnTo(position) ?? Promise.resolve(false),
            jumpTo: (position) => book.value?.jumpTo(position),
            canNext: () => book.value?.canNext() ?? false,
            canPrev: () => book.value?.canPrev() ?? false,
            book,
        });
        // Vue's own scheduler flushes in a microtask, which always comes before
        // the next frame is painted: a page asked for mid-turn is there in time.
        return () => h("div", { ref: host }, [...pages.value].map(([slot, page]) => h(Teleport, { to: slot }, slots.page?.({ page }))));
    },
});
//# sourceMappingURL=vue.js.map