<script lang="ts">
    import html2canvas from "html2canvas";
    import { capQ } from "#/stores/writeCaptureQueue";
    import { toast } from "@zerodevx/svelte-toast";
    import {
        downloadBoardPngFile,
        downloadBoardSvgFile,
    } from "#/lib/boardExport";

    export let previewDiv: HTMLDivElement | undefined = undefined;
    export let background: string;

    const CAMERA_TITLE =
        "Add this board to the Animate tab capture queue (build a GIF from queued frames)";
    const SVG_TITLE = "Download the board as SVG";
    const PNG_TITLE =
        "Download the board as PNG (6.5 inches wide at 300 DPI)";

    const noBoardMessage = "Nothing to export yet — adjust the board so it renders.";

    const captureFrame = async () => {
        if (previewDiv === undefined) {
            toast.push(noBoardMessage);
            return;
        }
        const prevShadow = previewDiv.style.boxShadow;
        previewDiv.style.boxShadow = "none";
        try {
            const canvas = await html2canvas(previewDiv, {
                background,
                width: previewDiv.clientWidth,
                height: previewDiv.clientHeight,
            });
            capQ.update((val) => {
                const next = [...val, canvas.toDataURL()];
                toast.push(`Frame captured (${next.length} total)`);
                return next;
            });
        } finally {
            previewDiv.style.boxShadow = prevShadow;
        }
    };

    const downloadSvg = async () => {
        if (previewDiv === undefined) {
            toast.push(noBoardMessage);
            return;
        }
        try {
            if (!(await downloadBoardSvgFile(previewDiv, background))) {
                toast.push(noBoardMessage);
            }
        } catch {
            toast.push("SVG export failed.");
        }
    };

    const downloadPng = async () => {
        if (previewDiv === undefined) {
            toast.push(noBoardMessage);
            return;
        }
        try {
            if (!(await downloadBoardPngFile(previewDiv, background))) {
                toast.push(noBoardMessage);
            }
        } catch {
            toast.push("PNG export failed.");
        }
    };
</script>

<div class="level board-capture-toolbar">
    <div class="level-left"></div>
    <div class="level-right">
        <div class="level-item">
            <div class="control">
                <button
                    type="button"
                    class="button apButton is-small"
                    title="{CAMERA_TITLE}"
                    aria-label="{CAMERA_TITLE}"
                    on:click="{captureFrame}"
                    ><span class="icon"
                        ><i class="fa fa-camera" aria-hidden="true"></i></span
                    ></button
                >
            </div>
        </div>
        <div class="level-item">
            <div class="control">
                <button
                    type="button"
                    class="button apButton is-small"
                    title="{SVG_TITLE}"
                    aria-label="{SVG_TITLE}"
                    on:click="{downloadSvg}"
                    ><span class="icon"
                        ><i
                            class="fa fa-file-code-o"
                            aria-hidden="true"
                        ></i></span
                    ></button
                >
            </div>
        </div>
        <div class="level-item">
            <div class="control">
                <button
                    type="button"
                    class="button apButton is-small"
                    title="{PNG_TITLE}"
                    aria-label="{PNG_TITLE}"
                    on:click="{downloadPng}"
                    ><span class="icon"
                        ><i
                            class="fa fa-file-image-o"
                            aria-hidden="true"
                        ></i></span
                    ></button
                >
            </div>
        </div>
    </div>
</div>

<style>
    .board-capture-toolbar {
        margin-bottom: 0.5rem;
    }
</style>