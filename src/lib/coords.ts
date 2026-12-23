export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PageDimensions {
  width: number;
  height: number;
}

/**
 * Konversi koordinat kanvas layar (origin kiri-atas, satuan px)
 * ke koordinat asli PDF (origin kiri-bawah, satuan pt 72 DPI).
 */
export function screenRectToPdfRect(
  screenRect: RectBox,
  canvasSize: PageDimensions,
  pdfPageSize: PageDimensions,
): RectBox {
  if (canvasSize.width <= 0 || canvasSize.height <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const scaleX = pdfPageSize.width / canvasSize.width;
  const scaleY = pdfPageSize.height / canvasSize.height;

  const pdfWidth = screenRect.width * scaleX;
  const pdfHeight = screenRect.height * scaleY;
  const pdfX = screenRect.x * scaleX;
  const pdfY = pdfPageSize.height - (screenRect.y + screenRect.height) * scaleY;

  return {
    x: roundCoord(pdfX),
    y: roundCoord(pdfY),
    width: roundCoord(pdfWidth),
    height: roundCoord(pdfHeight),
  };
}

/**
 * Konversi koordinat asli PDF (origin kiri-bawah, pt)
 * kembali ke koordinat kanvas layar (origin kiri-atas, px).
 */
export function pdfRectToScreenRect(
  pdfRect: RectBox,
  canvasSize: PageDimensions,
  pdfPageSize: PageDimensions,
): RectBox {
  if (pdfPageSize.width <= 0 || pdfPageSize.height <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const scaleX = canvasSize.width / pdfPageSize.width;
  const scaleY = canvasSize.height / pdfPageSize.height;

  const screenWidth = pdfRect.width * scaleX;
  const screenHeight = pdfRect.height * scaleY;
  const screenX = pdfRect.x * scaleX;
  const screenY = (pdfPageSize.height - pdfRect.y - pdfRect.height) * scaleY;

  return {
    x: roundCoord(screenX),
    y: roundCoord(screenY),
    width: roundCoord(screenWidth),
    height: roundCoord(screenHeight),
  };
}

export function clampRectToBounds(rect: RectBox, bounds: PageDimensions): RectBox {
  const width = Math.max(24, Math.min(rect.width, bounds.width));
  const height = Math.max(24, Math.min(rect.height, bounds.height));
  const x = Math.max(0, Math.min(rect.x, bounds.width - width));
  const y = Math.max(0, Math.min(rect.y, bounds.height - height));

  return {
    x: roundCoord(x),
    y: roundCoord(y),
    width: roundCoord(width),
    height: roundCoord(height),
  };
}

export function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatPdfCoordsLabel(rect: RectBox): string {
  return `X:${Math.round(rect.x)}pt  Y:${Math.round(rect.y)}pt  ${Math.round(rect.width)}x${Math.round(rect.height)}pt`;
}
