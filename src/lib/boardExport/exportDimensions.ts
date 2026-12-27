/** Print width for board PNG export (6.5 in @ 300 DPI). */
export const BOARD_PNG_WIDTH_INCHES = 6.5;
export const EXPORT_DPI = 300;
export const EXPORT_CANVAS_WIDTH = Math.round(
    BOARD_PNG_WIDTH_INCHES * EXPORT_DPI
);

export function exportCanvasHeight(
    srcWidth: number,
    srcHeight: number
): number {
    const safeSrcW = Math.max(1, srcWidth);
    const safeSrcH = Math.max(1, srcHeight);
    return Math.round((EXPORT_CANVAS_WIDTH * safeSrcH) / safeSrcW);
}