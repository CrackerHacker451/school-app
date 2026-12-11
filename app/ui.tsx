"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X, Inbox } from "lucide-react";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current!.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      aria-labelledby="dialog-title"
    >
      <div className="modalhead">
        <h2 id="dialog-title">{title}</h2>
        <button className="iconbtn" onClick={close} aria-label="Close dialog">
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={26} />
      <p>{children}</p>
    </div>
  );
}
export function Label({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{text}</span>
      {children}
    </label>
  );
}
export function ErrorLine({ msg }: { msg: string }) {
  return msg ? (
    <p className="error" role="alert">
      {msg}
    </p>
  ) : null;
}
export function badge(t: string) {
  return (
    <span className={"badge " + t.toLowerCase().replace(/\s+/g, "-")}>{t}</span>
  );
}
export function download(name: string, rows: (string | number)[][]) {
  const content = rows
    .map((row) =>
      row
        .map((v) => {
          let x = String(v);
          if (/^[=+@\-\t\r]/.test(x)) x = "'" + x;
          return '"' + x.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
