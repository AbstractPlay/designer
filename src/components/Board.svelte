<script lang="ts">
    import {
        state,
        type BasicBoardModifed,
        type RenderRepModified,
        type SupportedBoards,
    } from "#/stores/writeState";
    import { colourContext, defaultContext } from "#/stores/writeContext";
    import { rendererOptions } from "#/stores/writeRendererOptions";
    import { render as APRender } from "@abstractplay/renderer";
    import type { IRenderOptions } from "@abstractplay/renderer";
    import type { APRenderRep } from "@abstractplay/renderer";
    import type { BoardBasic } from "@abstractplay/renderer/build/schemas/schema";
    import { onMount } from "svelte";
    import ColorPicker from "svelte-awesome-color-picker";
    import { generateField as genField } from "#/lib/modular";

    const handleBackgroundChange = (event: CustomEvent<{ hex: string }>) => {
        if (event.detail.hex === undefined) {
            return;
        }
        colourContext.update((v) => {
            const newContext = { ...v, background: event.detail.hex };
            if (v.background === v.board) {
                newContext.board = event.detail.hex;
            }
            return newContext;
        });
    };

    const boardTypes = new Map<SupportedBoards, string>([
        [
            "squares",
            "A simple grid of squares, no shading, with pieces placed inside the cells",
        ],
        [
            "squares-checkered",
            'Same as "squares" but traditional shading of alternate cells',
        ],
        ["squares-beveled", 'Same as "squares" but with a lighter stroke'],
        [
            "snubsquare",
            "A unique combination of squares and triangles where most cells have five connections; pieces are placed on the vertices",
        ],
        [
            "onyx",
            "A snubsquare board where you can also place at the midpoints of squares.",
        ],
        [
            "snubsquare-cells",
            "A snubsquare board where you place in the spaces instead of on the vertices. The width and height refer to the number of regular vertices.",
        ],
        [
            "squares-diamonds",
            "A square board where the vertices are also spaces. In the designer, pieces cannot be placed anywhere. You can only use flood fill.",
        ],
        [
            "vertex",
            "A grid of squares, no shading, with pieces placed on the vertices of the lines",
        ],
        [
            "vertex-cross",
            'Same as "vertex" but with diagonal lines between the vertices',
        ],
        [
            "vertex-fanorona",
            "A vertex grid with specific connections, originally for the game Fanorona",
        ],
        [
            "rect-of-tri",
            "A rectangular board derived from hex-of-tri where pieces are placed on the vertices. The `no-border` option will omit the vertical lines on the left and right.",
        ],
        [
            "pentagonal",
            "A pentagonal board where the centre cell has only five connections",
        ],
        [
            "pentagonal-bluestone",
            "A pentagonal board where the outer nodes are modified slightly, developed specifically for the game Bluestone",
        ],
        [
            "hex-odd-f",
            "A rectangular grid of hexes with flat tops and the odd-numbered columns outdented",
        ],
        [
            "hex-odd-p",
            "A rectangular grid of hexes with pointy tops and the odd-numbered rows indented",
        ],
        [
            "hex-even-f",
            "A rectangular grid of hexes with flat tops and the even-numbered columns outdented",
        ],
        [
            "hex-even-p",
            "A rectangular grid of hexes with pointy tops and the even-numbered rows indented",
        ],
        ["hex-slanted", "A simple rectangle of hexes, slanted to the left"],
        [
            "rhombille",
            "Rhombille (tumbling-block) tiling on a hex-shaped patch (`minWidth` / `maxWidth`, like hex-of-hex). Supports half-board and alternating symmetry.",
        ],
        [
            "rhombille-even",
            "A rectangular rhombille field with even-row inset (like hex-even), sized with width and height.",
        ],
        [
            "rhombille-odd",
            "A rectangular rhombille field with odd-row inset (like hex-odd), sized with width and height.",
        ],
        [
            "hex-of-hex",
            "A hexagonally shaped board consisting of hex-shaped cells, pieces placed in the cells",
        ],
        [
            "hex-of-tri",
            "A hexagonally shaped board consisting of triangle-shaped cells, pieces placed on the vertices",
        ],
        [
            "hex-of-tri-f",
            "Same as `hex-of-tri` but you play on the spaces. Pieces automatically scale.",
        ],
        [
            "hex-of-cir",
            "A hexagonally shaped board consisting of circular cells, pieces placed in the cells",
        ],
        ["circular-wheel", "A circular wheel & spoke board"],
        ["circular-cobweb", "A circular cobweb board"],
        [
            "conhex-cells",
            "The standard ConHex board but where you can place pieces on the cells. The board must be square, and the width/height must be odd. The width/height refers not to the number of cells but the number of rows of dots that *would* be present on a traditional ConHex board.",
        ],
        [
            "cairo-collinear",
            "A clean, pentagonal board. Height and width express *pairs* of nodes that alternate being orientated vertically and horizontally",
        ],
        [
            "cairo-catalan",
            "An alternate pentagonal tiling that duals the snubsquare board",
        ],
        [
            "conical-hex",
            "A slanted hex board stretched so the left column and bottom row overlap",
        ],
        [
            "conical-hex-narrow",
            "A slanted hex board stretched so the right column and bottom row overlap",
        ],
        [
            "pyramid-hex",
            "The bottom half of a hexhex board stretched so the left half of the top row overlaps with the right half",
        ],
        ["sowing-round", "A circular board intended for certain sowing games."],
    ]);
    import type { ValidOption } from "#/stores/writeRendererOptions";
    const allOptions: [ValidOption, string | null][] = [
        ["hide-labels", null],
        ["hide-labels-half", "Hide half of the board labels"],
        [
            "hide-star-points",
            "Hide the auto-generated star points on vertex boards",
        ],
        ["no-border", null],
        ["reverse-letters", null],
        ["reverse-numbers", null],
        ["swap-labels", "Switch the usual row/column labels"],
    ];

    let whichWidth: "abs" | "minmax" | undefined;
    let canBlock = false;
    let canAlternate = false;
    let canHalf = false;
    let symmetryLocked = true;
    let invertOrientation = false;
    let canInvertOrientation = false;
    let startDiamonds = false;
    let selectedHalf: "full" | "top" | "bottom" = "full";
    let numModules = 7;
    const initVars = () => {
        canBlock = false;
        canAlternate = false;
        canHalf = false;
        selectedHalf = "full";
        if ($state.board.style === undefined) {
            whichWidth = undefined;
        } else if (
            $state.board.style.startsWith("squares") ||
            $state.board.style.startsWith("vertex") ||
            $state.board.style.startsWith("pentagonal") ||
            $state.board.style.startsWith("hex-odd") ||
            $state.board.style.startsWith("hex-even") ||
            $state.board.style.startsWith("hex-slanted") ||
            $state.board.style.startsWith("rhombille-") ||
            $state.board.style.startsWith("snubsquare") ||
            $state.board.style === "onyx" ||
            $state.board.style === "conhex-cells" ||
            $state.board.style.startsWith("cairo") ||
            $state.board.style === "rect-of-tri"
        ) {
            if (
                $state.board.style.startsWith("squares") ||
                $state.board.style.startsWith("vertex") ||
                $state.board.style.startsWith("pentagonal") ||
                $state.board.style.startsWith("hex-odd") ||
                $state.board.style.startsWith("hex-even") ||
                $state.board.style.startsWith("hex-slanted") ||
                $state.board.style.startsWith("rhombille-") ||
                $state.board.style.startsWith("cairo") ||
                $state.board.style.startsWith("snubsquare") ||
                $state.board.style === "rect-of-tri"
            ) {
                canBlock = true;
            } else {
                canBlock = false;
            }
            if ($state.board.style === "cairo-collinear") {
                canInvertOrientation = true;
            }
            if ($state.board.style.startsWith("snubsquare")) {
                $state.board.snubStart = "S";
            }
            if ($state.board.style === "onyx") {
                $state.board.snubStart = "T";
            }
            if ($state.board.style === "rect-of-tri") {
                $state.board.triStart = "W";
                symmetryLocked = false;
            }
            whichWidth = "abs";
        } else if (
            $state.board.style.startsWith("circular-") ||
            $state.board.style.startsWith("conical-hex") ||
            $state.board.style === "sowing-round"
        ) {
            whichWidth = "abs";
        } else if (
            $state.board.style.startsWith("hex-of") ||
            $state.board.style === "pyramid-hex" ||
            ($state.board.style as SupportedBoards) === "rhombille"
        ) {
            whichWidth = "minmax";
            if (
                $state.board.style.startsWith("hex-of") ||
                ($state.board.style as SupportedBoards) === "rhombille"
            ) {
                canBlock = true;
                canAlternate = true;
                canHalf = true;
            }
        } else {
            // go board here
            whichWidth = undefined;
        }
        $state.pieces = null;
        $state.board.rotate = 0;
        $state.options = $rendererOptions;
        $state.annotations = [];
        $state = $state;
    };

    $: if ($rendererOptions !== undefined) {
        $state.options = $rendererOptions;
        $state = $state;
    }

    $: if (selectedHalf !== undefined) {
        if (selectedHalf === "full") {
            delete $state.board.half;
        } else {
            $state.board.alternatingSymmetry = false;
            $state.board.half = selectedHalf;
        }
        $state = $state;
    }

    const handleInvertClick = () => {
        if ($state.board.style === "cairo-collinear") {
            if (invertOrientation) {
                $state.board.cairoStart = "V";
            } else {
                $state.board.cairoStart = "H";
            }
        }
    };

    const handleSDChange = () => {
        if ($state.board.style === "squares-diamonds") {
            if (startDiamonds) {
                $state.board.sdStart = "D";
            } else {
                $state.board.sdStart = "S";
            }
        }
    };

    const handleStyleChange = () => {
        if ($state.board.style === undefined) {
            $state.board = { style: undefined };
        } else if (
            $state.board.style.startsWith("squares") ||
            $state.board.style.startsWith("vertex") ||
            $state.board.style.startsWith("hex-odd") ||
            $state.board.style.startsWith("hex-even") ||
            $state.board.style.startsWith("hex-slanted") ||
            $state.board.style.startsWith("rhombille-") ||
            $state.board.style.startsWith("snubsquare") ||
            $state.board.style === "onyx" ||
            $state.board.style.startsWith("cairo")
        ) {
            $state.board = {
                style: $state.board.style,
                width: 8,
                height: 8,
                blocked: canBlock ? $state.board.blocked : undefined,
            };
            if ($state.board.style.startsWith("snubsquare")) {
                $state.board.snubStart = "S";
            } else if ($state.board.style === "onyx") {
                $state.board.snubStart = "T";
            } else {
                $state.board.snubStart = undefined;
            }
        } else if ($state.board.style === "rect-of-tri") {
            $state.board = {
                style: $state.board.style,
                width: 7,
                height: 9,
                blocked: canBlock ? $state.board.blocked : undefined,
            };
            if ($state.board.style === "rect-of-tri") {
                $state.board.triStart = "W";
            } else {
                $state.board.triStart = undefined;
            }
        } else if ($state.board.style.startsWith("pentagonal")) {
            $state.board = {
                style: $state.board.style,
                width: 6,
                height: 6,
                blocked: canBlock ? $state.board.blocked : undefined,
            };
        } else if ($state.board.style.startsWith("circular-")) {
            $state.board = {
                style: $state.board.style,
                width: 8,
                height: 4,
            };
            symmetryLocked = false;
        } else if ($state.board.style === "sowing-round") {
            $state.board = {
                style: $state.board.style,
                width: 8,
                height: 1,
            };
            symmetryLocked = false;
        } else if (
            $state.board.style.startsWith("hex-of") ||
            ($state.board.style as SupportedBoards) === "rhombille"
        ) {
            $state.board = {
                style: $state.board.style as SupportedBoards,
                minWidth: 4,
                maxWidth: 7,
                blocked: canBlock ? $state.board.blocked : undefined,
                alternatingSymmetry: $state.board.alternatingSymmetry || false,
            } as BasicBoardModifed;
        } else if ($state.board.style === "conhex-cells") {
            $state.board = {
                style: $state.board.style,
                width: 11,
                height: 11,
            };
        } else if ($state.board.style.startsWith("conical-hex")) {
            $state.board = {
                style: $state.board.style,
                width: 14,
                height: 14,
            };
        } else if ($state.board.style === "pyramid-hex") {
            $state.board = {
                style: $state.board.style,
                minWidth: 14,
                maxWidth: 14,
            };
        } else {
            // go board here
            $state.board = { style: $state.board.style };
        }
        $state.pieces = null;
        $state.annotations = [];
        $state.board.rotate = 0;
        $state.options = $rendererOptions;
        $state = $state;
        initVars();
    };

    const updatePreview = () => {
        if (whichWidth === "minmax") {
            if ($state.board.minWidth > 50) {
                $state.board.minWidth = 50;
            }
            if ($state.board.maxWidth > 50) {
                $state.board.maxWidth = 50;
            }
            // if ($state.board.minWidth < 2) {
            //     $state.board.minWidth = 2;
            // }
            // if ($state.board.minWidth >= $state.board.maxWidth) {
            //     $state.board.minWidth = $state.board.maxWidth - 1;
            // }
            if (symmetryLocked) {
                $state.board.maxWidth = $state.board.minWidth * 2 - 1;
            }
        } else if (whichWidth === "abs") {
            if ($state.board.width > 50) {
                $state.board.width = 50;
            }
            if ($state.board.height > 50) {
                $state.board.height = 50;
            }
            if (symmetryLocked) {
                $state.board.height = $state.board.width;
            }
        }
        $state = $state;
    };

    const handleSymLockChange = () => {
        // we've switched from unlocked to locked
        if (symmetryLocked) {
            if (whichWidth === "minmax") {
                $state.board.maxWidth = $state.board.minWidth * 2 - 1;
            } else if (whichWidth === "abs") {
                $state.board.height = $state.board.width;
            }
            $state = $state;
        }
    };

    const handleBoardClick = (row: number, col: number) => {
        console.log(`Row: ${row}, Col: ${col}`);
        // @ts-ignore
        let lst: [
            { row: number; col: number },
            ...{ row: number; col: number }[],
        ] = [];
        if ("blocked" in $state.board && $state.board.blocked !== undefined) {
            lst = JSON.parse(JSON.stringify($state.board.blocked));
        }
        const idx = lst.findIndex((p) => p.col === col && p.row === row);
        if (idx >= 0) {
            lst.splice(idx, 1);
        } else {
            lst.push({ row, col });
        }
        if (lst.length > 0) {
            $state.board.blocked = lst;
        } else {
            delete $state.board.blocked;
        }
        $state = $state;
        return false;
    };

    const generateField = () => {
        $state.board = genField(numModules) as BoardBasic & {
            style: SupportedBoards | "modular-hex";
        };
        $state = $state;
    };

    let previewDiv: HTMLDivElement;
    onMount(() => {
        colourContext.update((v) => ({ ...v, board: v.board ?? v.background }));
        const updatePreview = (state: RenderRepModified) => {
            if (previewDiv !== undefined && previewDiv !== null) {
                const toRender = JSON.parse(
                    JSON.stringify(state)
                ) as RenderRepModified;
                toRender.pieces = null;
                const opts: IRenderOptions = {
                    colourContext: $colourContext,
                    divelem: previewDiv,
                    width: "100%",
                    boardClick: canBlock ? handleBoardClick : undefined,
                };
                console.log(opts);
                try {
                    previewDiv.innerHTML = null;
                    previewDiv.style.backgroundColor =
                        $colourContext.background;
                    APRender(toRender as APRenderRep, opts);
                } catch (err) {
                    console.log(JSON.stringify(toRender));
                    console.log(err);
                    previewDiv.innerHTML = `<p>Unable to render the board with the current parameters.</p>`;
                }
            }
        };
        state.subscribe((state) => updatePreview(state));
        colourContext.subscribe(() => updatePreview($state));
        if ("isInit" in $state) {
            delete $state.isInit;
            handleStyleChange();
        } else {
            initVars();
        }
    });
</script>

<div class="columns">
    <div class="column is-one-third">
        <div class="field">
            <label class="label" for="selectBoard">Select a board type:</label>
            <div class="control">
                <div class="select">
                    <select
                        id="selectBoard"
                        bind:value="{$state.board.style}"
                        on:change="{handleStyleChange}"
                    >
                        <option value="{undefined}"></option>
                        {#each [...boardTypes.keys()] as key}
                            <option
                                value="{key}"
                                selected="{'board' in $state &&
                                    $state.board !== null &&
                                    'style' in $state.board &&
                                    $state.board.style !== null &&
                                    $state.board.style === key}">{key}</option
                            >
                        {/each}
                    </select>
                </div>
            </div>
            <p class="help">{boardTypes.get($state.board.style) || ""}</p>
        </div>
        {#if whichWidth === "abs"}
            <div class="columns">
                <div class="column">
                    <div class="field">
                        <label class="label" for="setWidth">Width</label>
                        <div class="control">
                            <input
                                class="input"
                                id="setWidth"
                                type="number"
                                min="1"
                                max="50"
                                bind:value="{$state.board.width}"
                                on:input="{updatePreview}"
                            />
                        </div>
                    </div>
                </div>
                <div class="column">
                    <div class="field">
                        <label class="label" for="setHeight">Height</label>
                        <div class="control">
                            <input
                                class="input"
                                id="setHeight"
                                type="number"
                                min="1"
                                max="50"
                                bind:value="{$state.board.height}"
                                on:input="{updatePreview}"
                                readonly="{symmetryLocked}"
                            />
                        </div>
                    </div>
                    <div class="control">
                        <label class="checkbox">
                            <input
                                type="checkbox"
                                bind:checked="{symmetryLocked}"
                                on:change="{handleSymLockChange}"
                            />
                            Force square
                        </label>
                    </div>
                </div>
            </div>
        {:else if whichWidth === "minmax"}
            <div class="columns">
                <div class="column">
                    <div class="field">
                        <label class="label" for="setMinWidth">Min. Width</label
                        >
                        <div class="control">
                            <input
                                class="input"
                                id="setMinWidth"
                                type="number"
                                min="1"
                                max="50"
                                bind:value="{$state.board.minWidth}"
                                on:input="{updatePreview}"
                            />
                        </div>
                    </div>
                </div>
                <div class="column">
                    <div class="field">
                        <label class="label" for="setMaxWidth">Max. Width</label
                        >
                        <div class="control">
                            <input
                                class="input"
                                id="setMaxWidth"
                                type="number"
                                min="1"
                                max="50"
                                bind:value="{$state.board.maxWidth}"
                                on:input="{updatePreview}"
                                readonly="{symmetryLocked}"
                            />
                        </div>
                    </div>
                    <div class="control">
                        <label class="checkbox">
                            <input
                                type="checkbox"
                                bind:checked="{symmetryLocked}"
                                on:change="{handleSymLockChange}"
                            />
                            Force hexhex
                        </label>
                    </div>
                </div>
            </div>
        {/if}
        {#if $state.board.style === "squares-diamonds"}
            <div class="control">
                <label class="checkbox">
                    <input
                        type="checkbox"
                        bind:checked="{startDiamonds}"
                        on:change="{handleSDChange}"
                    />
                    Start with diamonds
                </label>
            </div>
        {/if}
        {#if canAlternate}
            <div class="control">
                <label class="checkbox">
                    <input
                        type="checkbox"
                        bind:checked="{$state.board.alternatingSymmetry}"
                    />
                    Alternating Symmetry
                </label>
            </div>
        {/if}
        {#if canHalf}
            <div class="control">
                <label class="radio">
                    <input
                        type="radio"
                        name="half"
                        value="full"
                        bind:group="{selectedHalf}"
                    />
                    Full
                </label>
                <label class="radio">
                    <input
                        type="radio"
                        name="half"
                        value="top"
                        bind:group="{selectedHalf}"
                    />
                    Top half
                </label>
                <label class="radio">
                    <input
                        type="radio"
                        name="half"
                        value="bottom"
                        bind:group="{selectedHalf}"
                    />
                    Bottom half
                </label>
            </div>
        {/if}
        {#if canInvertOrientation}
            <div class="control">
                <label class="checkbox">
                    <input
                        type="checkbox"
                        bind:checked="{invertOrientation}"
                        on:change="{handleInvertClick}"
                    />
                    Start with vertical orientation
                </label>
            </div>
        {/if}
        {#if $state.board.style.startsWith("snubsquare") || $state.board.style === "onyx"}
            <div class="control">
                <button
                    class="button apButton"
                    on:click="{() => {
                        $state.board.snubStart =
                            $state.board.snubStart === 'S' ? 'T' : 'S';
                        $state = $state;
                    }}">Toggle top-left starting configuration</button
                >
            </div>
        {:else if $state.board.style === "rect-of-tri"}
            <div class="control">
                <button
                    class="button apButton"
                    on:click="{() => {
                        $state.board.triStart =
                            $state.board.triStart === 'W' ? 'N' : 'W';
                        $state = $state;
                    }}">Toggle first-row starting configuration</button
                >
            </div>
        {/if}
        <div class="field padTop">
            <label class="label" for="rotation">Board rotation</label>
            <div class="control">
                <input
                    class="input"
                    type="number"
                    name="rotation"
                    min="-360"
                    max="360"
                    bind:value="{$state.board.rotate}"
                />
            </div>
            <div class="control">
                <button
                    class="button is-small apButton"
                    on:click="{() => {
                        $state.board.rotate = 0;
                        $state = $state;
                    }}">Reset</button
                >
            </div>
        </div>
        {#if canBlock}
            <div class="content padTop">
                <p>
                    This board type supports cell blocking. Click the board to
                    block a cell.
                </p>
            </div>
            <button
                class="button apButton"
                on:click="{() => {
                    $state.board.blocked = undefined;
                    $state = $state;
                }}">Clear blocks</button
            >
        {/if}
        <hr />
        <div class="content">
            <p>
                You can generate a randomized hex field composed of modules
                (hexhex 2s) arranged to always touch another at two points.
                Select the number of modules and then the `Generate field`
                button.
            </p>
        </div>
        <div class="field padTop">
            <label class="label" for="numModules">Number of modules</label>
            <div class="control">
                <input
                    class="input"
                    name="numModules"
                    type="number"
                    min="1"
                    max="30"
                    bind:value="{numModules}"
                />
            </div>
            <div class="control">
                <button class="button apButton" on:click="{generateField}"
                    >Generate field</button
                >
            </div>
        </div>
        <hr />
        <div class="content">
            <p>
                The renderer supports a number of other options that might be
                helpful when creating board diagrams. Most of the time, you
                won't need to touch anything in this section, but you can if you
                like. Not all options will affect all board styles.
            </p>
        </div>
        <div class="field">
            <label class="label">Toggle options</label>
            {#each allOptions as [opt, desc]}
                <div class="control">
                    <label class="checkbox">
                        <input
                            type="checkbox"
                            value="{opt}"
                            bind:group="{$rendererOptions}"
                        />
                        {opt}
                    </label>
                    {#if desc !== null}
                        <div class="help">{desc}</div>
                    {/if}
                </div>
            {/each}
        </div>
        <div class="field">
            <label class="label">Colour context</label>
            <div class="columns is-multiline">
                <div class="column">
                    <label class="label">Background</label>
                    <div class="control">
                        <ColorPicker
                            bind:hex="{$colourContext.background}"
                            on:change="{handleBackgroundChange}"
                            position="responsive"
                        />
                    </div>
                </div>
                <div class="column">
                    <label class="label">Board</label>
                    <div class="control">
                        <ColorPicker
                            bind:hex="{$colourContext.board}"
                            on:change="{(e) =>
                                e.detail.hex &&
                                colourContext.update((v) => ({
                                    ...v,
                                    board: e.detail.hex,
                                }))}"
                            position="responsive"
                        />
                    </div>
                    <div class="help">Used for board fills</div>
                </div>
                <div class="column">
                    <label class="label">Strokes</label>
                    <div class="control">
                        <ColorPicker
                            bind:hex="{$colourContext.strokes}"
                            on:change="{(e) =>
                                e.detail.hex &&
                                colourContext.update((v) => ({
                                    ...v,
                                    strokes: e.detail.hex,
                                }))}"
                            position="responsive"
                        />
                    </div>
                </div>
                <div class="column">
                    <label class="label">Labels</label>
                    <div class="control">
                        <ColorPicker
                            bind:hex="{$colourContext.labels}"
                            on:change="{(e) =>
                                e.detail.hex &&
                                colourContext.update((v) => ({
                                    ...v,
                                    labels: e.detail.hex,
                                }))}"
                            position="responsive"
                        />
                    </div>
                </div>
                <div class="column">
                    <label class="label">Fill</label>
                    <div class="control">
                        <ColorPicker
                            bind:hex="{$colourContext.fill}"
                            on:change="{(e) =>
                                e.detail.hex &&
                                colourContext.update((v) => ({
                                    ...v,
                                    fill: e.detail.hex,
                                }))}"
                            position="responsive"
                        />
                    </div>
                    <div class="help">Used for checkered boards</div>
                </div>
            </div>
            <div class="control">
                <button
                    class="button is-small apButton"
                    on:click="{() => ($colourContext = defaultContext)}"
                    >Reset</button
                >
            </div>
        </div>
    </div>
    <div class="column">
        <div bind:this="{previewDiv}" id="previewDiv"></div>
    </div>
</div>

<style>
    .padTop {
        padding-top: 1em;
    }
</style>
