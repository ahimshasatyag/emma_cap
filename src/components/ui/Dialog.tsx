import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

type DialogDirection = 'top' | 'bottom' | 'left' | 'right';

interface DialogContextValue {
  open: boolean;
  onClose: () => void;
  titleId: string;
  descriptionId: string;
}

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialogContext() {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('Komponen Dialog harus dipakai di dalam <Dialog>.');
  }
  return ctx;
}

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const onOpenChangeRef = useRef(onOpenChange);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  const value = useMemo<DialogContextValue>(
    () => ({
      open,
      onClose: () => onOpenChangeRef.current(false),
      titleId,
      descriptionId,
    }),
    [open, titleId, descriptionId],
  );

  return <DialogContext.Provider value={value}>{children}</DialogContext.Provider>;
}

const enterClassMap: Record<DialogDirection, string> = {
  top: 'dialog-content-enter-top',
  bottom: 'dialog-content-enter-bottom',
  left: 'dialog-content-enter-left',
  right: 'dialog-content-enter-right',
};

export interface DialogContentProps extends ComponentProps<'div'> {
  from?: DialogDirection;
  showCloseButton?: boolean;
}

export function DialogContent({
  className,
  children,
  from = 'top',
  showCloseButton = true,
  ...props
}: DialogContentProps) {
  const { open, onClose, titleId, descriptionId } = useDialogContext();
  const popupRef = useRef<HTMLDivElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    previousActiveRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const popup = popupRef.current;
      if (!popup) return;
      if (document.activeElement && popup.contains(document.activeElement)) return;
      const primaryField = popup.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
      );
      const fallbackFocusable = popup.querySelector<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      (primaryField ?? fallbackFocusable ?? popup).focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousActiveRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      data-slot="dialog-portal"
      className="fixed inset-0 isolate z-50 flex items-center justify-center p-4"
    >
      <div
        data-slot="dialog-overlay"
        aria-hidden="true"
        onMouseDown={() => onClose()}
        className="dialog-overlay-enter fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-xs"
      />
      <div
        ref={popupRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        data-slot="dialog-content"
        className={cn(
          'relative z-10 grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-xl bg-surface p-4 text-sm text-on-surface ring-1 ring-border shadow-xl outline-none sm:max-w-sm',
          enterClassMap[from],
          className,
        )}
        {...props}
      >
        {children}

        {showCloseButton && (
          <button
            type="button"
            data-slot="dialog-close"
            onClick={() => onClose()}
            aria-label="Tutup dialog"
            className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X size={16} weight="bold" aria-hidden="true" />
            <span className="sr-only">Tutup</span>
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 pr-7', className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        '-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t border-border bg-elevation-1/80 p-4 sm:flex-row sm:justify-end',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<'h2'>) {
  const { titleId } = useDialogContext();
  return (
    <h2
      id={titleId}
      data-slot="dialog-title"
      className={cn('text-base leading-snug font-semibold text-on-surface', className)}
      {...props}
    />
  );
}

export function DialogDescription({ className, ...props }: ComponentProps<'p'>) {
  const { descriptionId } = useDialogContext();
  return (
    <p
      id={descriptionId}
      data-slot="dialog-description"
      className={cn('text-sm leading-relaxed text-on-surface-variant', className)}
      {...props}
    />
  );
}
