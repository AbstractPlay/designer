import { prepareSvgForRaster } from "./prepareSvgForRaster";
import { svgToPngBlob } from "./svgToPngBlob";
import { triggerDownload } from "./downloadBlob";
import {
    BOARD_PNG_WIDTH_INCHES,
    EXPORT_DPI,
    EXPORT_CANVAS_WIDTH,
} from "./exportDimensions";

export {
    BOARD_PNG_WIDTH_INCHES,
    EXPORT_DPI,
    EXPORT_CANVAS_WIDTH as BOARD_PNG_WIDTH_PX,
};

const SVG_NS = "http://www.w3.org/2000/svg";

export function findBoardSvg(container: HTMLElement): SVGSVGElement | null {
    return container.querySelector("svg");
}

function injectBackgroundRect(svg: SVGSVGElement, background: string): void {
    const viewBox = svg.getAttribute("viewBox");
    let x = 0;
    let y = 0;
    let width = parseFloat(svg.getAttribute("width") ?? "");
    let height = parseFloat(svg.getAttribute("height") ?? "");

    if (viewBox) {
        const parts = viewBox.split(/\s+/).map(Number);
        if (parts.length === 4) {
            x = parts[0]!;
            y = parts[1]!;
            width = parts[2]!;
            height = parts[3]!;
        }
    }

    if (!width || !height) return;

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", String(width));
    rect.setAttribute("height", String(height));
    rect.setAttribute("fill", background);
    svg.insertBefore(rect, svg.firstChild);
}

export async function downloadBoardSvgFile(
    container: HTMLElement,
    background: string,
    filename = "abstractplay-board.svg"
): Promise<boolean> {
    const liveSvg = findBoardSvg(container);
    if (liveSvg === null) {
        return false;
    }

    const { svg } = await prepareSvgForRaster(liveSvg, { liveSvg });
    injectBackgroundRect(svg, background);

    const markup = new XMLSerializer().serializeToString(svg);
    triggerDownload(
        new Blob([markup], { type: "image/svg+xml;charset=utf-8" }),
        filename
    );
    return true;
}

export async function downloadBoardPngFile(
    container: HTMLElement,
    background: string,
    filename = "abstractplay-board.png"
): Promise<boolean> {
    const liveSvg = findBoardSvg(container);
    if (liveSvg === null) {
        return false;
    }

    const blob = await svgToPngBlob(liveSvg, {
        background,
        liveSvg,
    });
    triggerDownload(blob, filename);
    return true;
}