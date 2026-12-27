/** Matches `src/app.css` (extra weights for renderer text). */
const GOOGLE_FONTS_STYLESHEET =
    "https://fonts.googleapis.com/css2?family=Cardo:wght@400;700&family=Josefin+Sans:wght@400;600;700&display=swap";

const fontCssCache = new Map<string, string>();

async function fetchAsDataUrl(url: string): Promise<string> {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch asset: ${url}`);
    }
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

function resolveFontUrl(href: string, cssUrl: string): string | null {
    if (!href) return null;
    if (href.startsWith("data:")) return href;
    try {
        return new URL(href, cssUrl).href;
    } catch {
        return href;
    }
}

function extractFontFaceBlocks(cssText: string): string[] {
    const blocks: string[] = [];
    const regex = /@font-face\s*\{([^}]+)\}/g;
    let match = regex.exec(cssText);
    while (match) {
        blocks.push(match[1]!);
        match = regex.exec(cssText);
    }
    return blocks;
}

async function inlineFontFaceBlock(
    block: string,
    cssUrl: string
): Promise<string> {
    try {
        const urlMatch = block.match(/url\(([^)]+)\)/);
        if (!urlMatch) return `@font-face { ${block} }`;
        const rawUrl = urlMatch[1]!.replace(/['"]/g, "");
        const absoluteUrl = resolveFontUrl(rawUrl, cssUrl);
        if (!absoluteUrl) return "";
        const dataUrl = await fetchAsDataUrl(absoluteUrl);
        const inlined = block.replace(urlMatch[0], `url(${dataUrl})`);
        return `@font-face { ${inlined} }`;
    } catch {
        return "";
    }
}

export async function buildEmbeddedExportFontCss(): Promise<string> {
    if (fontCssCache.has(GOOGLE_FONTS_STYLESHEET)) {
        return fontCssCache.get(GOOGLE_FONTS_STYLESHEET)!;
    }

    try {
        const response = await fetch(GOOGLE_FONTS_STYLESHEET);
        if (!response.ok) {
            return "";
        }
        const cssText = await response.text();
        const blocks = extractFontFaceBlocks(cssText);
        const inlined = await Promise.all(
            blocks.map((block) =>
                inlineFontFaceBlock(block, GOOGLE_FONTS_STYLESHEET)
            )
        );
        const css = inlined.filter(Boolean).join("\n");
        fontCssCache.set(GOOGLE_FONTS_STYLESHEET, css);
        return css;
    } catch {
        return "";
    }
}

export function primaryFontFamily(fontFamily: string | null | undefined): string {
    if (!fontFamily) return "";
    const first = fontFamily.split(",")[0]?.trim() ?? "";
    return first.replace(/^['"]|['"]$/g, "");
}

export async function ensureFontsForSvg(svg: SVGSVGElement): Promise<void> {
    await document.fonts.ready;
    const seen = new Set<string>();
    const loads: Promise<FontFace[] | undefined>[] = [];

    for (const el of svg.querySelectorAll("text, tspan")) {
        const family = primaryFontFamily(
            el.getAttribute("font-family") ||
                (el as SVGTextElement).style?.fontFamily
        );
        if (!family) continue;

        const weight = el.getAttribute("font-weight") || "400";
        const style = el.getAttribute("font-style") || "normal";
        const sizeAttr = el.getAttribute("font-size") || "16";
        const size = parseFloat(sizeAttr) || 16;
        const key = `${style}|${weight}|${size}|${family}`;
        if (seen.has(key)) continue;
        seen.add(key);

        loads.push(
            document.fonts
                .load(`${style} ${weight} ${size}px "${family}"`)
                .catch(() => undefined)
        );
    }

    await Promise.all(loads);
    await document.fonts.ready;
}