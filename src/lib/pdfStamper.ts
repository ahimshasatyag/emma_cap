import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import type { StampPlacementItem } from '@/features/documents/types/document.types';
import { formatStampDynamicDate } from '@/features/stamps/types/stamp.types';
import {
  DOCUMENT_TEMPLATE_CATEGORY_LABELS,
  type DocumentTemplate,
} from '@/features/templates/types/template.types';
import { ensureGoogleFontReady, formatCanvasFontFamily } from '@/lib/googleFonts';

function fitCanvasFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  fontStack: string,
  desiredPx: number,
  minPx: number,
  maxWidth: number,
): number {
  let size = desiredPx;
  ctx.font = `${weight} ${size}px ${fontStack}`;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth && measured > 0) {
    size = Math.max(minPx, Math.floor(size * (maxWidth / measured)));
  }
  return size;
}

function wrapIntoTwoBalancedLines(text: string): [string, string] | null {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;

  let bestSplit = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const left = words.slice(0, i).join(' ');
    const right = words.slice(i).join(' ');
    const diff = Math.abs(left.length - right.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i;
    }
  }

  return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
}

async function renderStampToPngBytes(
  item: StampPlacementItem,
): Promise<Uint8Array | null> {
  if (typeof document === 'undefined') return null;

  await Promise.all([
    ensureGoogleFontReady(item.organizationFontFamily),
    ensureGoogleFontReady(item.nameFontFamily),
    ensureGoogleFontReady(item.subtitleFontFamily),
  ]);

  const scale = 4;
  const pxW = Math.max(128, Math.round(item.pdfRect.width * scale));
  const pxH = Math.max(96, Math.round(item.pdfRect.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, pxW, pxH);
  ctx.globalAlpha = item.opacity;
  ctx.strokeStyle = item.inkColor;
  ctx.fillStyle = item.inkColor;

  const cx = pxW / 2;
  const cy = pxH / 2;
  const pad = 4 * scale;

  if (item.shape === 'circle' || item.shape === 'oval') {
    const rx = Math.max(8, pxW / 2 - pad);
    const ry = Math.max(8, pxH / 2 - pad);

    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1 * scale;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(4, rx - 4 * scale), Math.max(4, ry - 4 * scale), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.shape !== 'none') {
    ctx.lineWidth = 2.2 * scale;
    ctx.strokeRect(pad, pad, pxW - pad * 2, pxH - pad * 2);

    const innerPad = pad + 3.8 * scale;
    ctx.lineWidth = 0.95 * scale;
    ctx.strokeRect(innerPad, innerPad, pxW - innerPad * 2, pxH - innerPad * 2);
  }

  const orgFontStack = formatCanvasFontFamily(item.organizationFontFamily);
  const nameFontStack = formatCanvasFontFamily(item.nameFontFamily);
  const subFontStack = formatCanvasFontFamily(item.subtitleFontFamily);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const isCurved = item.shape === 'circle' || item.shape === 'oval';
  const isFrameless = item.shape === 'none';
  const innerW = isFrameless ? pxW - 6 * scale : pxW - pad * 4.4;
  const innerH = isFrameless ? pxH - 6 * scale : pxH - pad * 4.4;
  const mainMaxWidth = Math.max(40, innerW * (isCurved ? 0.84 : 0.92));
  const metaMaxWidth = Math.max(36, innerW * (isCurved ? 0.7 : 0.9));

  const baseWidth = item.shape === 'circle' ? 124 : 158;
  const boxScale = Math.max(0.65, Math.min(2.4, item.pdfRect.width / baseWidth));
  const desiredTitlePx = Math.round((item.nameFontSize ?? 12) * boxScale * scale);
  const minTitlePx = Math.round(6 * scale);
  const desiredOrgPx = Math.round((item.organizationFontSize ?? 9) * boxScale * scale);
  const desiredSubPx = Math.round((item.subtitleFontSize ?? 9) * boxScale * scale);
  const minMetaPx = Math.round(5.5 * scale);

  const orgLine = (item.organizationLine ?? '').trim().toUpperCase().slice(0, 36);
  const mainTitle = (item.label || 'CAP RESMI').trim().toUpperCase().slice(0, 36);
  const subtitleText = (item.subtitleLine ?? '').trim().toUpperCase().slice(0, 36);
  const rawDynamic = formatStampDynamicDate(item.dynamicText).toUpperCase().slice(0, 36);
  const dynamicDateText = rawDynamic && rawDynamic !== subtitleText ? rawDynamic : '';

  // Pilih 1 baris atau 2 baris seimbang agar judul cap besar dan mudah dibaca
  let titleLines: string[] = [mainTitle];
  let titleSize = fitCanvasFontSize(
    ctx,
    mainTitle,
    700,
    nameFontStack,
    desiredTitlePx,
    minTitlePx,
    mainMaxWidth,
  );

  if (titleSize < desiredTitlePx * 0.82) {
    const split = wrapIntoTwoBalancedLines(mainTitle);
    if (split) {
      const twoLineDesired = Math.round(desiredTitlePx * 0.92);
      const fit1 = fitCanvasFontSize(
        ctx,
        split[0],
        700,
        nameFontStack,
        twoLineDesired,
        minTitlePx,
        mainMaxWidth,
      );
      const fit2 = fitCanvasFontSize(
        ctx,
        split[1],
        700,
        nameFontStack,
        twoLineDesired,
        minTitlePx,
        mainMaxWidth,
      );
      const twoLineSize = Math.min(fit1, fit2);
      if (twoLineSize > titleSize * 1.12) {
        titleLines = [split[0], split[1]];
        titleSize = twoLineSize;
      }
    }
  }

  const orgSize = orgLine
    ? fitCanvasFontSize(ctx, orgLine, 600, orgFontStack, desiredOrgPx, minMetaPx, metaMaxWidth)
    : 0;
  const subSize = subtitleText
    ? fitCanvasFontSize(ctx, subtitleText, 600, subFontStack, desiredSubPx, minMetaPx, metaMaxWidth)
    : 0;
  const dynamicDesiredPx = Math.max(minMetaPx, Math.round(desiredSubPx * 0.92));
  const dynamicSize = dynamicDateText
    ? fitCanvasFontSize(
        ctx,
        dynamicDateText,
        600,
        subFontStack,
        dynamicDesiredPx,
        minMetaPx,
        metaMaxWidth,
      )
    : 0;

  interface RenderRow {
    text: string;
    font: string;
    size: number;
    maxWidth: number;
    gapAfter: number;
  }

  const hasBottomRows = Boolean(subtitleText || dynamicDateText);
  const rows: RenderRow[] = [];
  if (orgLine) {
    rows.push({
      text: orgLine,
      font: `600 ${orgSize}px ${orgFontStack}`,
      size: orgSize,
      maxWidth: metaMaxWidth,
      gapAfter: Math.round(titleSize * 0.34),
    });
  }
  titleLines.forEach((line, idx) => {
    const isLastTitle = idx === titleLines.length - 1;
    rows.push({
      text: line,
      font: `700 ${titleSize}px ${nameFontStack}`,
      size: titleSize,
      maxWidth: mainMaxWidth,
      gapAfter: isLastTitle
        ? hasBottomRows
          ? Math.round(titleSize * 0.34)
          : 0
        : Math.round(titleSize * 0.16),
    });
  });
  if (subtitleText) {
    rows.push({
      text: subtitleText,
      font: `600 ${subSize}px ${subFontStack}`,
      size: subSize,
      maxWidth: metaMaxWidth,
      gapAfter: dynamicDateText ? Math.round(subSize * 0.24) : 0,
    });
  }
  if (dynamicDateText) {
    rows.push({
      text: dynamicDateText,
      font: `600 ${dynamicSize}px ${subFontStack}`,
      size: dynamicSize,
      maxWidth: metaMaxWidth,
      gapAfter: 0,
    });
  }

  const totalHeight = rows.reduce((acc, row) => acc + row.size + row.gapAfter, 0);
  const verticalScale = totalHeight > innerH * 0.88 ? (innerH * 0.88) / totalHeight : 1;

  let cursorY = cy - (totalHeight * verticalScale) / 2;
  for (const row of rows) {
    const scaledSize = Math.max(minMetaPx, Math.round(row.size * verticalScale));
    const fontWithScaledSize = row.font.replace(/\d+px/, `${scaledSize}px`);
    ctx.font = fontWithScaledSize;
    ctx.fillText(row.text, cx, cursorY + scaledSize / 2, row.maxWidth);
    cursorY += (row.size + row.gapAfter) * verticalScale;
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), 'image/png'),
  );
  if (!blob) return null;

  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.62, 0.04, 0.06];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

/**
 * Membuat contoh dokumen PDF 2 halaman langsung di browser menggunakan pdf-lib
 * sehingga pengguna dapat menguji alur cap & verifikasi tanpa perlu mengunggah berkas eksternal.
 */
export async function createSampleOfficialPdfBytes(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page1 = pdfDoc.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page1.getSize();

  // Garis kop surat resmi
  page1.drawRectangle({
    x: 56,
    y: height - 92,
    width: width - 112,
    height: 3,
    color: rgb(0.62, 0.043, 0.059),
  });
  page1.drawRectangle({
    x: 56,
    y: height - 97,
    width: width - 112,
    height: 1,
    color: rgb(0.369, 0.129, 0.161),
  });

  page1.drawText('DOKUMEN CONTOH PENGUJIAN EMMA_CAP', {
    x: 56,
    y: height - 68,
    size: 14,
    font: fontBold,
    color: rgb(0.24, 0.11, 0.125),
  });

  page1.drawText('Lembar Pengesahan Internal (Halaman 1 dari 2)', {
    x: 56,
    y: height - 84,
    size: 9.5,
    font: fontRegular,
    color: rgb(0.35, 0.18, 0.2),
  });

  const bodyLines = [
    'Nomor Referensi : CONTOH-PDF-A4-01',
    'Perihal         : Uji Penempatan Cap Digital & Verifikasi dokumen',
    '',
    'Dokumen ini dibuat secara lokal oleh browser menggunakan pdf-lib untuk',
    'menguji penempatan cap digital, konversi koordinat layar ke satuan poin PDF,',
    'penyematan tanda verifikasi QR, serta pengecekan kode dokumen secara lokal.',
    '',
    'Silakan pilih cap dari panel alat di sebelah kanan, seret atau sesuaikan',
    'ukuran dan rotasinya di area tanda tangan di bawah, lalu klik Finalisasi',
    'Dokumen untuk menghasilkan berkas PDF bercap yang siap diunduh dan diverifikasi.',
  ];

  let cursorY = height - 138;
  for (const line of bodyLines) {
    page1.drawText(line, {
      x: 56,
      y: cursorY,
      size: 10.5,
      font: line.startsWith('Nomor') || line.startsWith('Perihal') ? fontBold : fontRegular,
      color: rgb(0.18, 0.18, 0.18),
    });
    cursorY -= 18;
  }

  // Kotak panduan area pembubuhan cap
  page1.drawRectangle({
    x: 56,
    y: 120,
    width: 220,
    height: 140,
    borderColor: rgb(0.75, 0.65, 0.66),
    borderWidth: 1,
    color: rgb(0.98, 0.98, 0.98),
  });
  page1.drawText('Area Pembubuhan Cap', {
    x: 72,
    y: 242,
    size: 9,
    font: fontBold,
    color: rgb(0.45, 0.24, 0.26),
  });

  page1.drawRectangle({
    x: 340,
    y: 120,
    width: 199,
    height: 140,
    borderColor: rgb(0.75, 0.65, 0.66),
    borderWidth: 1,
    color: rgb(0.98, 0.98, 0.98),
  });
  page1.drawText('Area QR Verifikasi', {
    x: 356,
    y: 242,
    size: 9,
    font: fontBold,
    color: rgb(0.45, 0.24, 0.26),
  });

  // Halaman 2
  const page2 = pdfDoc.addPage([595.28, 841.89]);
  page2.drawText('LAMPIRAN PENGUJIAN MULTI-HALAMAN (HALAMAN 2 DARI 2)', {
    x: 56,
    y: height - 72,
    size: 12,
    font: fontBold,
    color: rgb(0.24, 0.11, 0.125),
  });
  page2.drawText(
    'Gunakan panel thumbnail di sisi kiri kanvas untuk berpindah halaman dan menempatkan cap per halaman.',
    {
      x: 56,
      y: height - 102,
      size: 10,
      font: fontRegular,
      color: rgb(0.2, 0.2, 0.2),
    },
  );

  return pdfDoc.save();
}

/**
 * Membuat lembar PDF A4 siap cap berdasarkan metadata dan jumlah halaman DocumentTemplate.
 */
export async function createTemplatePdfBytes(
  template: DocumentTemplate,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = template.pageWidth > 0 ? template.pageWidth : 595.28;
  const pageHeight = template.pageHeight > 0 ? template.pageHeight : 841.89;
  const totalPages = Math.max(
    1,
    ...template.slots.map((slot) => Math.max(1, Math.round(slot.pageNumber))),
  );
  const categoryLabel = DOCUMENT_TEMPLATE_CATEGORY_LABELS[template.category];
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
  }).format(new Date());

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    page.drawRectangle({
      x: 56,
      y: pageHeight - 92,
      width: pageWidth - 112,
      height: 3,
      color: rgb(0.62, 0.043, 0.059),
    });
    page.drawRectangle({
      x: 56,
      y: pageHeight - 97,
      width: pageWidth - 112,
      height: 1,
      color: rgb(0.369, 0.129, 0.161),
    });

    page.drawText(template.name.toUpperCase().slice(0, 60), {
      x: 56,
      y: pageHeight - 68,
      size: 14,
      font: fontBold,
      color: rgb(0.24, 0.11, 0.125),
    });

    page.drawText(
      `${categoryLabel} | Kode ${template.code} | Halaman ${pageNum} dari ${totalPages}`,
      {
        x: 56,
        y: pageHeight - 84,
        size: 9.5,
        font: fontRegular,
        color: rgb(0.35, 0.18, 0.2),
      },
    );

    if (pageNum === 1) {
      const infoLines = [
        `Jenis Dokumen  : ${categoryLabel}`,
        `Kode Template  : ${template.code}`,
        `Tanggal Dibuat : ${todayLabel}`,
        '',
        template.description ||
          'Lembar kerja A4 ini disiapkan sesuai tata letak posisi cap yang tersimpan pada template.',
      ];

      let cursorY = pageHeight - 134;
      for (const line of infoLines) {
        page.drawText(line.slice(0, 88), {
          x: 56,
          y: cursorY,
          size: 10,
          font: line.includes(':') ? fontBold : fontRegular,
          color: rgb(0.2, 0.2, 0.2),
        });
        cursorY -= 18;
      }
    }
  }

  return pdfDoc.save();
}

/**
 * Menyematkan elemen cap dan kotak token QR ke dokumen PDF asli menggunakan pdf-lib.
 */
export async function embedStampsIntoPdf(
  sourceBytes: Uint8Array,
  placements: StampPlacementItem[],
  verifyToken: string,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(sourceBytes);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const pages = pdfDoc.getPages();

  for (const item of placements) {
    const pageIndex = Math.max(0, Math.min(item.pageNumber - 1, pages.length - 1));
    const page = pages[pageIndex];
    if (!page) continue;

    const { x, y, width, height } = item.pdfRect;
    const [r, g, b] = hexToRgbTuple(item.inkColor);
    const ink = rgb(r, g, b);
    const rot = degrees(-item.rotation);

    if (item.kind === 'qr') {
      page.drawRectangle({
        x,
        y,
        width,
        height,
        borderColor: rgb(0.24, 0.11, 0.125),
        borderWidth: 1.4,
        color: rgb(1, 1, 1),
        opacity: 0.96,
        rotate: rot,
      });

      const innerPad = 6;
      const cell = Math.max(3, Math.min((width - innerPad * 2) / 9, (height - innerPad * 2 - 14) / 9));
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 7; col++) {
          const seed = (verifyToken.charCodeAt((row * 7 + col) % verifyToken.length) + row * 3 + col * 5) % 2;
          const isFinder = (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
          if (isFinder || seed === 0) {
            page.drawRectangle({
              x: x + innerPad + col * cell,
              y: y + height - innerPad - (row + 1) * cell,
              width: cell - 0.5,
              height: cell - 0.5,
              color: rgb(0.12, 0.12, 0.12),
            });
          }
        }
      }

      page.drawText(`VERIFIKASI: ${verifyToken.slice(0, 12)}`, {
        x: x + 4,
        y: y + 4,
        size: Math.max(5.5, Math.min(7.5, width / 18)),
        font: fontMono,
        color: rgb(0.24, 0.11, 0.125),
      });
    } else {
      const pngBytes = await renderStampToPngBytes(item);
      if (pngBytes) {
        const embeddedImage = await pdfDoc.embedPng(pngBytes);
        const rad = (-item.rotation * Math.PI) / 180;
        const centerX = x + width / 2;
        const centerY = y + height / 2;
        const drawX = centerX - (width / 2) * Math.cos(rad) + (height / 2) * Math.sin(rad);
        const drawY = centerY - (width / 2) * Math.sin(rad) - (height / 2) * Math.cos(rad);
        page.drawImage(embeddedImage, {
          x: drawX,
          y: drawY,
          width,
          height,
          rotate: rot,
        });
        continue;
      }

      const centerX = x + width / 2;
      const centerY = y + height / 2;

      if (item.shape === 'circle' || item.shape === 'oval') {
        const xScale = width / 2;
        const yScale = height / 2;
        page.drawEllipse({
          x: centerX,
          y: centerY,
          xScale,
          yScale,
          borderColor: ink,
          borderWidth: 2,
          borderOpacity: item.opacity,
        });
        page.drawEllipse({
          x: centerX,
          y: centerY,
          xScale: Math.max(4, xScale - 5),
          yScale: Math.max(4, yScale - 5),
          borderColor: ink,
          borderWidth: 0.9,
          borderOpacity: item.opacity,
        });
      } else if (item.shape !== 'none') {
        page.drawRectangle({
          x,
          y,
          width,
          height,
          borderColor: ink,
          borderWidth: 2,
          borderOpacity: item.opacity,
          rotate: rot,
        });
        page.drawRectangle({
          x: x + 3.5,
          y: y + 3.5,
          width: Math.max(4, width - 7),
          height: Math.max(4, height - 7),
          borderColor: ink,
          borderWidth: 0.8,
          borderOpacity: item.opacity,
          rotate: rot,
        });
      }

      if (item.organizationLine) {
        const orgLine = item.organizationLine.toUpperCase().slice(0, 28);
        const orgSize = Math.max(6, Math.min(8, width / 16));
        const orgWidth = fontBold.widthOfTextAtSize(orgLine, orgSize);
        page.drawText(orgLine, {
          x: centerX - orgWidth / 2,
          y: centerY + 13,
          size: orgSize,
          font: fontBold,
          color: ink,
          opacity: item.opacity,
        });
      }

      const mainTitle = (item.label || 'CAP RESMI').toUpperCase().slice(0, 26);
      const titleSize = Math.max(7, Math.min(11, width / 12));
      const titleWidth = fontBold.widthOfTextAtSize(mainTitle, titleSize);
      page.drawText(mainTitle, {
        x: centerX - titleWidth / 2,
        y: centerY + 3,
        size: titleSize,
        font: fontBold,
        color: ink,
        opacity: item.opacity,
      });

      const subText = (item.subtitleLine?.trim() || '').slice(0, 28);
      const dynText = formatStampDynamicDate(item.dynamicText).slice(0, 28);
      const bottomParts = [subText, dynText && dynText !== subText ? dynText : ''].filter(Boolean);
      bottomParts.forEach((line, idx) => {
        const subSize = Math.max(6, Math.min(8.5, width / 15));
        const subWidth = fontMono.widthOfTextAtSize(line, subSize);
        page.drawText(line, {
          x: centerX - subWidth / 2,
          y: centerY - 10 - idx * 9,
          size: subSize,
          font: fontMono,
          color: ink,
          opacity: item.opacity,
        });
      });
    }
  }

  return pdfDoc.save();
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
