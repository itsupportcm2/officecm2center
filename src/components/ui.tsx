import { AlertTriangle, CheckCircle2, Inbox, X } from 'lucide-react'
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Item, TransactionType } from '../types'

export const stockStatus=(item:Pick<Item,'quantity'|'minStock'>)=>item.quantity===0?'หมด':item.quantity<=item.minStock?'ใกล้หมด':'ปกติ'
export function StatusBadge({item}:{item:Pick<Item,'quantity'|'minStock'>}){const s=stockStatus(item);return <span className={`status status-${s==='ปกติ'?'normal':s==='ใกล้หมด'?'low':'out'}`}>{s}</span>}
export function TxBadge({type}:{type:TransactionType}){const labels={IN:'รับเข้า',OUT:'เบิกออก',ADJUST:'ปรับยอด',TRANSFER:'โอนย้าย'};return <span className={`tx tx-${type.toLowerCase()}`}>{labels[type]}</span>}
export function Empty({text='ไม่พบข้อมูล'}:{text?:string}){
  return (
    <div className="empty">
      <div className="empty-mark">
        <Inbox size={26} />
      </div>
      <p>{text}</p>
    </div>
  )
}
export function Modal({
  title,
  children,
  onClose,
  className,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const titleId = useId();

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog
      ?.querySelector<HTMLElement>(
        'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)',
      )
      ?.focus({ preventScroll: true });
    return () => previous?.focus({ preventScroll: true });
  }, []);

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = [
      ...dialogRef.current.querySelectorAll<HTMLElement>(
        'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled),a[href]',
      ),
    ];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable.at(-1)!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const content = (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        ref={dialogRef}
        className={`modal${className ? ` ${className}` : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={keyDown}
      >
        <header>
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="ปิด"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(content, document.body)
    : content;
}
export function Confirm({
  title,
  detail,
  confirmLabel = "ยืนยัน",
  cancelLabel = "ยกเลิก",
  danger = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  detail: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="modal-body">
        <p className="muted" style={{ whiteSpace: "pre-line" }}>{detail}</p>
      </div>
      <div className="modal-actions">
        <button className="btn secondary" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button className={`btn ${danger ? "danger" : "primary"}`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
export function Toast({ message, kind }: { message: string; kind?: "success" | "error" }) {
  const isError = kind
    ? kind === "error"
    : /(ไม่สำเร็จ|ผิดพลาด|ไม่ถูกต้อง|กรุณา|ห้าม|ต้อง|ไม่พบ|เกิน|ขัดข้อง|ปฏิเสธ|ยังไม่มี|ไม่สามารถ)/.test(
        message,
      );
  const toastNode = (
    <div className={`toast ${isError ? "toast-error" : "toast-success"}`} role="status">
      {isError ? <AlertTriangle size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
      <span>{message}</span>
    </div>
  );
  return typeof document !== "undefined"
    ? createPortal(toastNode, document.body)
    : toastNode;
}

const SKELETON_WIDTHS = ["42%", "78%", "62%", "50%", "70%", "46%", "66%", "54%"] as const;

export function TableSkeleton({ rows = 6, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, rIdx) => (
        <tr key={`skeleton-row-${rIdx}`} className="skeleton-row" aria-hidden="true">
          {Array.from({ length: columns }, (__, cIdx) => (
            <td key={`skeleton-cell-${rIdx}-${cIdx}`}>
              <span
                className="skeleton-bar"
                style={{ width: SKELETON_WIDTHS[(rIdx + cIdx) % SKELETON_WIDTHS.length] }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function PanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="panel-skeleton" role="status" aria-label="กำลังโหลดข้อมูล">
      {Array.from({ length: rows }, (_, idx) => (
        <div key={`panel-skeleton-${idx}`} className="panel-skeleton-row">
          <span
            className="skeleton-bar"
            style={{ width: SKELETON_WIDTHS[idx % SKELETON_WIDTHS.length] }}
          />
          <span
            className="skeleton-bar"
            style={{ width: SKELETON_WIDTHS[(idx + 3) % SKELETON_WIDTHS.length] }}
          />
        </div>
      ))}
    </div>
  );
}
