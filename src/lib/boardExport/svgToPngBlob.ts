import { prepareSvgForRaster, type PrepareSvgOptions } from "./prepareSvgForRaster";
import {
    EXPORT_CANVAS_WIDTH,
    EXPORT_DPI,
    exportCanvasHeight,
} from "./exportDimensions";
import { setPngDpi } from "./setPngDpi";

function createCanvas(
    width: number,
    height: number
): HTMLCanvasElement | OffscreenCanvas {
    if (typeof OffscreenCanvas !== "undefined") {
        return new OffscreenCanvas(width, height);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

async function canvasToBlob(
    canvas: HTMLCanvasElement | OffscreenCanvas
): Promise<Blob> {
    if ("convertToBlob" in canvas && canvas.convertToBlob) {
        return canvas.convertToBlob({ type: "image/png" });
    }
    return new Promise((resolve, reject) => {
        (canvas as HTMLCanvasElement).toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("PNG export failed"));
        }, "image/png");
    });
}

function drawSvgOnCanvas(
    ctx: CanvasRenderingContext2D,
    img: CanvasImageSource,
    canvasWidth: number,
    canvasHeight: number,
    background: string | undefined
): void {
    if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
}

async function loadSvgImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    try {
        const img = new Image();
        img.decoding = "async";
        await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error("Failed to rasterize SVG"));
            img.src = url;
        });
        return img;
    } finally {
        URL.revokeObjectURL(url);
    }
}

export type SvgToPngOptions = PrepareSvgOptions & {
    background?: string;
};

async function rasterizeSvgToCanvas(
    svg: SVGSVGElement,
    options: SvgToPngOptions = {}
): Promise<{ canvas: HTMLCanvasElement | OffscreenCanvas }> {
    const {
        svg: prepared,
        width: srcWidth,
        height: srcHeight,
    } = await prepareSvgForRaster(svg, options);

    const canvasWidth = EXPORT_CANVAS_WIDTH;
    const canvasHeight = exportCanvasHeight(srcWidth, srcHeight);
    const canvas = createCanvas(canvasWidth, canvasHeight);
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
    if (!ctx) {
        throw new Error("Canvas not supported");
    }

    const img = await loadSvgImage(prepared);
    drawSvgOnCanvas(
        ctx,
        img,
        canvasWidth,
        canvasHeight,
        options.background
    );
    return { canvas };
}

export async function svgToPngBlob(
    svg: SVGSVGElement,
    options: SvgToPngOptions = {}
): Promise<Blob> {
    const { canvas } = await rasterizeSvgToCanvas(svg, options);
    const blob = await canvasToBlob(canvas);
    return setPngDpi(blob, EXPORT_DPI);
}