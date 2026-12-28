import { useCallback, useMemo, useState } from 'react';
import {
  clampRectToBounds,
  pdfRectToScreenRect,
  screenRectToPdfRect,
  type PageDimensions,
  type RectBox,
} from '@/lib/coords';
import type { StampTemplate } from '@/features/stamps/types/stamp.types';
import type { DocumentTemplate } from '@/features/templates/types/template.types';
import type { StampPlacementItem } from '../types/document.types';

export function useStampPlacement(
  currentPage: number,
  pdfPageSize: PageDimensions,
  canvasSize: PageDimensions,
) {
  const [placements, setPlacements] = useState<StampPlacementItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pagePlacements = useMemo(
    () => placements.filter((item) => item.pageNumber === currentPage),
    [placements, currentPage],
  );

  const selectedPlacement = useMemo(
    () => placements.find((item) => item.id === selectedId) ?? null,
    [placements, selectedId],
  );

  const addStamp = useCallback(
    (stamp: StampTemplate, dynamicText?: string) => {
      const defaultW = stamp.shape === 'circle' ? 124 : 158;
      const defaultH =
        stamp.shape === 'circle'
          ? 124
          : stamp.shape === 'oval'
            ? 92
            : stamp.shape === 'none'
              ? 60
              : 76;
      const offset = (placements.length % 4) * 18;
      const initialPdfRect = clampRectToBounds(
        {
          x: Math.max(36, pdfPageSize.width / 2 - defaultW / 2 + offset),
          y: Math.max(60, pdfPageSize.height / 3 - defaultH / 2 + offset),
          width: defaultW,
          height: defaultH,
        },
        pdfPageSize,
      );

      const item: StampPlacementItem = {
        id: `plc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'stamp',
        pageNumber: currentPage,
        stampId: stamp.id,
        label: stamp.name,
        dynamicText: stamp.allowDynamicText ? dynamicText?.trim() : undefined,
        allowDynamicText: stamp.allowDynamicText,
        inkColor: stamp.inkColor,
        shape: stamp.shape,
        nameFontFamily: stamp.nameFontFamily,
        organizationFontFamily: stamp.organizationFontFamily,
        subtitleFontFamily: stamp.subtitleFontFamily,
        nameFontSize: stamp.nameFontSize,
        organizationFontSize: stamp.organizationFontSize,
        subtitleFontSize: stamp.subtitleFontSize,
        organizationLine: stamp.organizationLine,
        subtitleLine: stamp.subtitleLine,
        pdfRect: initialPdfRect,
        rotation: 0,
        opacity: 0.9,
      };

      setPlacements((prev) => [...prev, item]);
      setSelectedId(item.id);
    },
    [currentPage, pdfPageSize, placements.length],
  );

  const addQrBlock = useCallback(() => {
    const size = 96;
    const initialPdfRect = clampRectToBounds(
      {
        x: Math.max(36, pdfPageSize.width - size - 48),
        y: 52,
        width: size,
        height: size + 16,
      },
      pdfPageSize,
    );

    const item: StampPlacementItem = {
      id: `qr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'qr',
      pageNumber: currentPage,
      label: 'QR Verifikasi Publik',
      inkColor: '#3D1C20',
      pdfRect: initialPdfRect,
      rotation: 0,
      opacity: 1,
    };

    setPlacements((prev) => [...prev, item]);
    setSelectedId(item.id);
  }, [currentPage, pdfPageSize]);

  const updateScreenRect = useCallback(
    (id: string, nextScreenRect: RectBox) => {
      const clampedScreen = clampRectToBounds(nextScreenRect, canvasSize);
      const nextPdfRect = clampRectToBounds(
        screenRectToPdfRect(clampedScreen, canvasSize, pdfPageSize),
        pdfPageSize,
      );
      setPlacements((prev) =>
        prev.map((item) => (item.id === id ? { ...item, pdfRect: nextPdfRect } : item)),
      );
    },
    [canvasSize, pdfPageSize],
  );

  const updatePdfRect = useCallback(
    (id: string, patch: Partial<RectBox>) => {
      setPlacements((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const merged = clampRectToBounds({ ...item.pdfRect, ...patch }, pdfPageSize);
          return { ...item, pdfRect: merged };
        }),
      );
    },
    [pdfPageSize],
  );

  const updateItemProps = useCallback(
    (id: string, patch: Partial<Pick<StampPlacementItem, 'rotation' | 'opacity' | 'dynamicText'>>) => {
      setPlacements((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const removePlacement = useCallback((id: string) => {
    setPlacements((prev) => prev.filter((item) => item.id !== id));
    setSelectedId((prev) => (prev === id ? null : prev));
  }, []);

  const clearPlacements = useCallback(() => {
    setPlacements([]);
    setSelectedId(null);
  }, []);

  const applyTemplate = useCallback(
    (
      template: DocumentTemplate,
      permittedStamps: StampTemplate[],
      pageCount: number,
      dynamicText?: string,
    ): { appliedCount: number; skippedCount: number } => {
      const permittedById = new Map(permittedStamps.map((s) => [s.id, s]));
      const safePageCount = Math.max(1, pageCount);
      const scaleX = template.pageWidth > 0 ? pdfPageSize.width / template.pageWidth : 1;
      const scaleY = template.pageHeight > 0 ? pdfPageSize.height / template.pageHeight : 1;

      const nextItems: StampPlacementItem[] = [];
      let skippedCount = 0;

      template.slots.forEach((slot, idx) => {
        const stamp = permittedById.get(slot.stampId);
        if (!stamp) {
          skippedCount += 1;
          return;
        }
        const scaledRect = clampRectToBounds(
          {
            x: slot.pdfRect.x * scaleX,
            y: slot.pdfRect.y * scaleY,
            width: slot.pdfRect.width * scaleX,
            height: slot.pdfRect.height * scaleY,
          },
          pdfPageSize,
        );
        nextItems.push({
          id: `tpl-plc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          kind: 'stamp',
          pageNumber: Math.max(1, Math.min(slot.pageNumber, safePageCount)),
          stampId: stamp.id,
          label: stamp.name,
          dynamicText: stamp.allowDynamicText ? dynamicText?.trim() : undefined,
          allowDynamicText: stamp.allowDynamicText,
          inkColor: stamp.inkColor,
          shape: stamp.shape,
          nameFontFamily: stamp.nameFontFamily,
          organizationFontFamily: stamp.organizationFontFamily,
          subtitleFontFamily: stamp.subtitleFontFamily,
          nameFontSize: stamp.nameFontSize,
          organizationFontSize: stamp.organizationFontSize,
          subtitleFontSize: stamp.subtitleFontSize,
          organizationLine: stamp.organizationLine,
          subtitleLine: stamp.subtitleLine,
          pdfRect: scaledRect,
          rotation: slot.rotation,
          opacity: slot.opacity,
        });
      });

      setPlacements(nextItems);
      setSelectedId(nextItems[0]?.id ?? null);
      return { appliedCount: nextItems.length, skippedCount };
    },
    [pdfPageSize],
  );

  const getScreenRect = useCallback(
    (item: StampPlacementItem): RectBox =>
      pdfRectToScreenRect(item.pdfRect, canvasSize, pdfPageSize),
    [canvasSize, pdfPageSize],
  );

  return {
    placements,
    pagePlacements,
    selectedId,
    selectedPlacement,
    setSelectedId,
    addStamp,
    addQrBlock,
    updateScreenRect,
    updatePdfRect,
    updateItemProps,
    removePlacement,
    clearPlacements,
    applyTemplate,
    getScreenRect,
  };
}
