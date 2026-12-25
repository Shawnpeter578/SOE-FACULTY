"use client";

import { useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type PointerEvent } from "react";
import { Camera, LockKeyhole, PenLine, RotateCcw, RotateCw, Upload } from "lucide-react";
import { inkContrast, readSignaturePhoto, traceSignature } from "@/lib/signature-photo";
import { IMAGE_ACCEPT } from "@/lib/validation/image";
import { saveProfilePreferences, type PreferencesState } from "@/app/(dashboard)/profile-preferences-actions";
import { createClient } from "@/lib/supabase/client";
import { workplaceFields, type WorkplaceDetails } from "@/lib/profile-preferences";
import { SIGNATURE_GRID_MAX, signatureStrokes, type SavedSignature, type SignaturePoint, type SignatureStroke } from "@/lib/profile-signature";
import { ProfileFormFooter, ProfileFormMessage, profileInputClass, profilePrimaryButtonClass, profileSecondaryButtonClass } from "./profile-form-controls";
import { paintSignature } from "./signature-mark";

const initial: PreferencesState = { success: false, message: "" };
const emptyStrokes: SignatureStroke[] = [];
const sectionHeading = "text-lg font-bold tracking-tight text-brand-primary";
const fieldLabel = "block min-w-0 text-sm font-semibold text-text-primary";

export function PasswordSettings() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [state, setState] = useState<PreferencesState>(initial);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState(initial);
    if (newPassword.length < 8) {
      setState({ success: false, message: "Your new password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setState({ success: false, message: "The passwords do not match." });
      return;
    }

    setPending(true);
    const { error } = await createClient().auth.updateUser({ password: newPassword });
    setPending(false);
    if (error) {
      setState({ success: false, message: "Could not update your password. Please try again." });
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    setState({ success: true, message: "Password updated successfully." });
  }

  return (
    <section aria-labelledby="password-title" className="border-t border-brand-border pt-5">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-selected text-brand-primary">
          <LockKeyhole size={18} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 id="password-title" className={sectionHeading}>Password</h3>
          <p className="mt-1 text-sm text-text-secondary">Choose a new password for your DayzMark account. You must be signed in to make this change.</p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-4 max-w-xl space-y-4" aria-busy={pending}>
        <label className={fieldLabel}>
          <span className="mb-1.5 block">New password</span>
          <input type="password" name="new-password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.currentTarget.value)} className={profileInputClass} disabled={pending} />
        </label>
        <label className={fieldLabel}>
          <span className="mb-1.5 block">Confirm new password</span>
          <input type="password" name="confirm-password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.currentTarget.value)} className={profileInputClass} disabled={pending} />
        </label>
        <div className="flex flex-wrap items-center gap-3 border-t border-brand-border pt-4">
          <button type="submit" disabled={pending || !newPassword || !confirmPassword} className={profilePrimaryButtonClass}>{pending ? "Updating…" : "Update password"}</button>
          <ProfileFormMessage state={state} />
        </div>
      </form>
    </section>
  );
}

function PreferencesUnavailable({ missingMigration }: { missingMigration: boolean }) {
  return (
    <p role="status" className="mt-3 rounded-lg border border-brand-border bg-brand-canvas px-3 py-2.5 text-sm text-text-secondary">
      {missingMigration ? "Workplace details and e-signatures need the latest After Five database update." : "Profile settings could not be loaded. Refresh to try again."}
    </p>
  );
}

export function WorkplaceSettings({ values, available, missingMigration }: { values: WorkplaceDetails; available: boolean; missingMigration: boolean }) {
  const [draft, setDraft] = useState<Partial<WorkplaceDetails>>({});
  const [state, submit, pending] = useActionState(async (previous: PreferencesState, data: FormData) => {
    const result = await saveProfilePreferences(previous, data);
    if (result.success) setDraft({});
    return result;
  }, initial);
  const dirty = workplaceFields.some(({ name }) => draft[name] !== undefined && draft[name] !== values[name]);
  return (
    <section>
      <h3 className={sectionHeading}>Workplace details</h3>
      {!available ? <PreferencesUnavailable missingMigration={missingMigration} /> : <form action={submit} className="mt-4" aria-busy={pending}>
        <input type="hidden" name="action" value="save_workplace" />
        <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
          {workplaceFields.map(({ name, label, maxLength }) => {
            const input = { name, maxLength, value: draft[name] ?? values[name], className: profileInputClass };
            const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              const value = event.currentTarget.value;
              setDraft((current) => ({ ...current, [name]: value }));
            };
            return (
              <label key={name} className={`${fieldLabel} ${name === "bio" ? "sm:col-span-2" : ""}`}>
                <span className="mb-1.5 block">{label}</span>
                {name === "bio" ? <textarea {...input} rows={4} onChange={onChange} className={`${profileInputClass} resize-y`} />
                  : <input {...input} onChange={onChange} />}
              </label>
            );
          })}
        </fieldset>
        <ProfileFormFooter state={state} dirty={dirty} pending={pending} onDiscard={() => setDraft({})} saveLabel="Save workplace details" />
      </form>}
    </section>
  );
}

export function SignatureSettings({ saved, role, available, missingMigration }: {
  saved: SavedSignature | null; role: "FACULTY" | "DEAN"; available: boolean; missingMigration: boolean;
}) {
  const [drawnDraft, setDrawnDraft] = useState<SignatureStroke[] | null>(null);
  const [upload, setUpload] = useState(false);
  const [photo, setPhoto] = useState<ReturnType<typeof inkContrast> | null>(null);
  const [sensitivity, setSensitivity] = useState(55);
  const [rotation, setRotation] = useState(0);
  const [reading, setReading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const drawing = useRef<HTMLCanvasElement>(null);
  const removalDialog = useRef<HTMLDialogElement>(null);
  const activeStroke = useRef<{ pointer: number; points: SignatureStroke } | null>(null);
  const savedDrawing = saved?.value;
  const savedStrokes = useMemo(() => savedDrawing ? signatureStrokes(savedDrawing) : [], [savedDrawing]);
  const traced = useMemo(() => photo && upload ? traceSignature(photo, 110 - sensitivity, rotation) : null, [photo, upload, sensitivity, rotation]);
  const strokes = upload ? traced ?? emptyStrokes : drawnDraft ?? savedStrokes;
  const [state, submit, pending] = useActionState(async (previous: PreferencesState, data: FormData) => {
    const result = await saveProfilePreferences(previous, data);
    if (result.success) {
      setDrawnDraft(null);
      setUpload(false);
      setPhoto(null);
      setPhotoError("");
      removalDialog.current?.close();
    }
    return result;
  }, initial);
  const pointCount = strokes.reduce((count, stroke) => count + stroke.length, 0);
  const value = strokes.map((stroke) => stroke.map((point) => point.join(",")).join(" ")).join("|");
  const matchesSaved = value === savedDrawing;
  const showSaved = matchesSaved || (upload && !traced);
  const busy = reading || pending;

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setReading(true);
    setPhoto(null);
    setPhotoError("");
    try {
      setPhoto(inkContrast(await readSignaturePhoto(file)));
      setSensitivity(55);
      setRotation(0);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Couldn’t read this photo.");
    } finally {
      setReading(false);
    }
  }

  useEffect(() => {
    if (drawing.current) paintSignature(drawing.current, strokes);
  }, [available, strokes]);

  function position(event: PointerEvent<HTMLCanvasElement>): SignaturePoint {
    const bounds = event.currentTarget.getBoundingClientRect();
    const scale = (value: number, size: number) => Math.max(0, Math.min(SIGNATURE_GRID_MAX, Math.round(value / size * SIGNATURE_GRID_MAX)));
    return [scale(event.clientX - bounds.left, bounds.width), scale(event.clientY - bounds.top, bounds.height)];
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (upload || pending || activeStroke.current || event.button !== 0 || pointCount >= 1799) return;
    activeStroke.current = { pointer: event.pointerId, points: [position(event)] };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = activeStroke.current;
    if (!stroke || stroke.pointer !== event.pointerId || pointCount + stroke.points.length >= 1800) return;
    const point = position(event);
    const [x, y] = stroke.points[stroke.points.length - 1];
    if (Math.abs(point[0] - x) + Math.abs(point[1] - y) < 3) return;
    stroke.points.push(point);
    paintSignature(event.currentTarget, [...strokes, stroke.points]);
  }

  function end(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = activeStroke.current;
    if (!stroke || stroke.pointer !== event.pointerId) return;
    activeStroke.current = null;
    if (stroke.points.length > 1) setDrawnDraft((previous) => [...(previous ?? savedStrokes), stroke.points]);
  }

  return (
    <section aria-labelledby="esig-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="esig-title" className={sectionHeading}>E-signature</h3>
        {saved && <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${showSaved ? "bg-success-bg text-emerald-800" : "bg-warning-bg text-amber-900"}`}>{showSaved ? "Saved" : "Unsaved changes"}</span>}
      </div>
      {!available ? <PreferencesUnavailable missingMigration={missingMigration} /> : (
        <>
          <p className="mt-1.5 text-sm text-text-secondary">{role === "DEAN" ? "Attach your saved signature when you approve a request." : "Use your saved signature when you sign a request letter."}</p>
          <form action={submit} className="mt-4 space-y-4" aria-busy={pending}>
            <input type="hidden" name="action" value="save_signature" />
            <input type="hidden" name="kind" value="drawn" />
            <input type="hidden" name="signature" value={value} />
            <div className="max-w-xl">
              <div role="group" aria-label="Signature method" className="mb-4 grid grid-cols-2 rounded-xl bg-brand-canvas p-1">
                <button type="button" aria-pressed={!upload} disabled={busy} onClick={() => setUpload(false)}
                  className={`${profileSecondaryButtonClass} gap-2 aria-pressed:bg-white aria-pressed:shadow-sm`}><PenLine size={16} />Draw</button>
                <button type="button" aria-pressed={upload} disabled={busy} onClick={() => setUpload(true)}
                  className={`${profileSecondaryButtonClass} gap-2 aria-pressed:bg-white aria-pressed:shadow-sm`}><Upload size={16} />Upload photo</button>
              </div>
              {upload ? <>
                <p className="text-sm text-text-secondary">Sign blank white paper in dark ink. Crop the photo close to your signature, leaving a little space around the edges.</p>
                <input ref={picker} type="file" accept={IMAGE_ACCEPT} hidden onChange={choosePhoto} />
                <input ref={camera} type="file" accept={IMAGE_ACCEPT} capture="environment" hidden onChange={choosePhoto} />
                <div className="my-3 flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={() => picker.current?.click()} className={`${profileSecondaryButtonClass} gap-2 border border-brand-border`}><Upload size={16} />{photo ? "Replace photo" : "Choose photo"}</button>
                  <button type="button" disabled={busy} onClick={() => camera.current?.click()} className={`${profileSecondaryButtonClass} gap-2 border border-brand-border [@media(pointer:fine)]:hidden`}><Camera size={16} />Take photo</button>
                </div>
                <p className="mb-3 text-xs leading-relaxed text-text-secondary">JPG, PNG or WebP · Up to 10 MB. Only the ink shown in the preview is saved. The original photo stays on your device.</p>
                {reading && <p role="status" className="my-2 text-sm">Preparing preview…</p>}
                {photoError && <p role="alert" className="my-2 text-sm text-red-700">{photoError}</p>}
                {photo && <p className="mb-2 text-sm font-semibold text-brand-primary">Signature preview</p>}
              </> : <p className="mb-2 text-sm text-text-secondary">Draw your signature with a mouse, touchscreen or stylus.</p>}
              <div hidden={upload && !photo} className="relative rounded-lg border border-brand-border bg-white">
                {!upload && <span className="pointer-events-none absolute inset-x-4 bottom-[27%] border-b border-dashed border-brand-border" aria-hidden="true" />}
                <canvas ref={drawing} width={800} height={240} aria-label={upload ? "Signature preview" : "Signature drawing area"} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} className={`relative block aspect-[10/3] w-full ${upload ? "" : "cursor-crosshair touch-none"}`} />
                {upload && photo && !traced && <p role="alert" className="absolute inset-0 grid place-content-center px-3 text-center text-xs text-amber-900">No clear signature found. Adjust the ink sensitivity or try a closer photo.</p>}
              </div>
              {upload && photo && <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="flex min-w-36 flex-1 flex-col gap-1 text-xs font-semibold text-brand-primary">Ink sensitivity
                  <input type="range" min={5} max={100} value={sensitivity} disabled={busy} onChange={e => setSensitivity(e.target.valueAsNumber)} className="accent-brand-primary" />
                </label>
                <button type="button" disabled={busy} onClick={() => setRotation(r => (r + 1) % 4)} className={`${profileSecondaryButtonClass} gap-1.5`}><RotateCw size={15} />Rotate</button>
              </div>}
              {!upload && <div className="mt-1 flex justify-end gap-1">
                <button type="button" disabled={pending || !strokes.length} onClick={() => setDrawnDraft(strokes.slice(0, -1))} className={`${profileSecondaryButtonClass} gap-1.5`}><RotateCcw size={14} aria-hidden="true" />Undo stroke</button>
                <button type="button" disabled={pending || !strokes.length} onClick={() => setDrawnDraft([])} className={profileSecondaryButtonClass}>Clear</button>
              </div>}
            </div>
            {(!state.success || (!upload && !drawnDraft)) && <ProfileFormMessage state={state} />}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-brand-border pt-4">
              {saved && <button type="button" disabled={busy} onClick={() => removalDialog.current?.showModal()} className={`${profileSecondaryButtonClass} mr-auto text-red-700`}>Remove signature</button>}
              <button type="submit" className={profilePrimaryButtonClass} disabled={busy || !value || matchesSaved}>{pending ? "Saving…" : "Save signature"}</button>
            </div>
          </form>
          <dialog
            ref={removalDialog}
            aria-labelledby="remove-esig-title"
            onCancel={(event) => { if (pending) event.preventDefault(); }}
            className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-dialog border border-brand-border bg-brand-surface p-5 text-text-primary shadow-xl backdrop:bg-brand-hover/35 sm:p-6"
          >
            <h4 id="remove-esig-title" className={sectionHeading}>Remove saved e-signature?</h4>
            <p className="mt-2 text-sm text-text-secondary">Previously signed records keep the signature already applied. You can set up a new one here anytime.</p>
            <form action={submit} className="mt-5 space-y-3">
              <input type="hidden" name="action" value="remove_signature" />
              {!state.success && <ProfileFormMessage state={state} />}
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" autoFocus disabled={pending} className={profileSecondaryButtonClass} onClick={() => removalDialog.current?.close()}>Cancel</button>
                <button type="submit" disabled={pending} className="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800 disabled:opacity-50">Remove signature</button>
              </div>
            </form>
          </dialog>
        </>
      )}
    </section>
  );
}
