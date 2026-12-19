"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { IMAGE_ACCEPT } from "@/lib/validation/image";
import { validateScreenshots } from "@/lib/support-screenshots";
import { CheckCircle2, X } from "lucide-react";
import { submitReport } from "@/app/(dashboard)/support-actions";

const field = "mt-1.5 block w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm font-normal outline-brand-primary";
const primary = "rounded-xl bg-brand-primary px-5 py-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60";

export default function ReportProblem({ children, className }: { children: ReactNode; className: string }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const requestId = useRef("");
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [files, setFiles] = useState<File[]>([]);
  const [checking, setChecking] = useState(false);
  const busy = pending || checking;

  async function addFiles(selected: File[]) {
    setChecking(true);
    try {
      const next = [...files, ...selected];
      const result = await validateScreenshots(next);
      setError(result.error ?? "");
      if (result.images) setFiles(next);
    } catch {
      setError("Couldn’t read the selected image. Please choose another.");
    } finally {
      setChecking(false);
    }
  }

  function send(form: FormData) {
    requestId.current ||= crypto.randomUUID();
    form.set("id", requestId.current);
    form.set("path", path);
    for (const file of files) form.append("screenshots", file);
    setError("");
    startTransition(async () => {
      try {
        const result = await submitReport(form);
        if (result.receipt) {
          setFiles([]);
          setReceipt(result.receipt);
        }
        else setError(result.error ?? "Please try again.");
      } catch {
        setError("Connection interrupted. Retry to confirm your report.");
      }
    });
  }

  return <>
    <button type="button" className={className} onClick={() => dialog.current?.showModal()}>{children}</button>
    <dialog ref={dialog} aria-label="After Five help center"
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      onClose={() => { setReceipt(""); setError(""); setFiles([]); requestId.current = ""; }}
      className="m-auto max-h-[90dvh] w-[min(32rem,calc(100%-2rem))] rounded-2xl bg-white p-6 text-left text-brand-primary shadow-xl backdrop:bg-slate-950/40">
      {receipt ? <div role="status" className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto text-emerald-700" size={38} />
        <h2 className="text-xl font-bold">Report submitted</h2>
        <p className="text-sm text-text-secondary">The After Five team received your report. Your reference is <strong>#{receipt}</strong>.</p>
        <button type="button" className={primary} onClick={() => dialog.current?.close()}>Done</button>
      </div> : <form onSubmit={(event) => {
        event.preventDefault();
        send(new FormData(event.currentTarget));
      }} onChange={() => { requestId.current = ""; }} className="space-y-4 text-sm font-semibold">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Report a problem</h2>
          <button type="button" aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()} className="rounded-lg p-2 hover:bg-brand-selected"><X size={18} /></button>
        </div>
        <fieldset disabled={busy} className="space-y-4">
          <label className="block">Category
            <select name="category" className={field}><option>App issue</option><option>Complaint</option><option>Other</option></select>
          </label>
          <label className="block">Subject
            <input name="subject" required maxLength={120} placeholder="Briefly summarize the problem" className={field} />
          </label>
          <label className="block">Details
            <textarea name="description" required rows={5} maxLength={4000} placeholder="What happened? Include any steps or error messages that might help." className={field} />
          </label>
          <label className="block">Screenshots <span className="font-normal text-text-secondary">(optional)</span>
            <input type="file" multiple accept={IMAGE_ACCEPT} disabled={files.length >= 3}
              className="mt-2 block w-full text-xs font-normal file:mr-3 file:rounded-lg file:bg-brand-selected file:px-3 file:py-2 file:font-semibold file:text-brand-primary disabled:opacity-50"
              onChange={(event) => {
                const selected = Array.from(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
                void addFiles(selected);
              }} />
            <span className="mt-1 block text-xs font-normal text-text-secondary">Up to 3 JPG, PNG or WebP images · 3 MB each · 4 MB total</span>
          </label>
          {files.map((file, index) => <Screenshot key={index} file={file} remove={() => {
            requestId.current = "";
            setFiles(files.filter((_, i) => i !== index));
            setError("");
          }} />)}
        </fieldset>
        <p className="text-xs font-normal leading-relaxed text-text-secondary">Your name, account email, role and current page will go to the After Five support team. Leave out passwords and sign-in codes.</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className="rounded-xl border border-brand-border px-4 hover:bg-brand-selected">Cancel</button>
          <button disabled={busy} className={primary}>{pending ? "Submitting…" : "Submit report"}</button>
        </div>
      </form>}
    </dialog>
  </>;
}

function Screenshot({ file, remove }: { file: File; remove: () => void }) {
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const canvas = preview.current;
      if (!canvas) return;
      const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      const context = canvas.getContext("2d");
      context?.clearRect(0, 0, canvas.width, canvas.height);
      context?.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    };
    image.src = url;
    return () => {
      image.onload = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  return <div className="flex items-center gap-3 rounded-xl border border-brand-border p-2">
    <canvas ref={preview} width={144} height={96} aria-hidden="true" className="h-12 w-18 rounded-md" />
    <span className="min-w-0 flex-1 truncate text-xs">{file.name}</span>
    <button type="button" onClick={remove} aria-label={"Remove " + file.name} className="rounded-lg p-2 hover:bg-brand-selected"><X size={16} /></button>
  </div>;
}
