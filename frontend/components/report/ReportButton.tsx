'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { errorMessage, fieldMessages, textareaClassName } from '@/components/blog/errors';
import { AdminModerateButtons } from '@/components/admin/AdminModerateButtons';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import { submitReport } from '@/lib/api/blog';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/routes';
import { POST_LIMITS, type ReportContentType } from '@/lib/types/blog';

const LABELS: Record<ReportContentType, string> = {
  post: 'post',
  comment: 'comment',
  review: 'review',
  itinerary: 'itinerary',
};

/**
 * Report a post, comment, review or itinerary (GEN-09). A client island, so it
 * works inside static pages. Guests are sent to login and back (ACC-10); only
 * registered users may report, once per item, and never their own content.
 * The backend enforces all of it; the UI shows its answer.
 */
export function ReportButton({
  type,
  id,
}: {
  type: ReportContentType;
  id: string;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fieldId = `report-${type}-${id}`;

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector('textarea')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        setOpen(false);
        setError(undefined);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy]);

  if (loading) return null;
  // Admins act directly instead of reporting (GEN-10).
  if (user?.role === 'admin') return <AdminModerateButtons type={type} id={id} />;
  if (user && user.role !== 'user') return null;

  function close() {
    setOpen(false);
    setError(undefined);
    triggerRef.current?.focus();
  }

  function onOpen() {
    if (!user) {
      router.push(loginHref(pathname));
      return;
    }
    setOpen(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = reason.trim();
    if (!text) {
      setError('Give a reason for the report.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await submitReport(type, id, text);
      setDone(true);
      setOpen(false);
      setReason('');
      toast.show('Thanks. An administrator will review your report.', 'success');
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'ALREADY_REPORTED') {
        setDone(true);
        setOpen(false);
        toast.show(`You have already reported this ${LABELS[type]}.`, 'info');
      } else {
        setError(fieldMessages(err).reason ?? errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <span className="text-xs text-ink-muted">Reported</span>;
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={onOpen}
        className="text-xs text-ink-muted hover:text-danger hover:underline"
      >
        Report
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onMouseDown={() => {
            if (!busy) close();
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${fieldId}-title`}
            className="w-full max-w-md rounded-lg bg-surface p-6 shadow-lg"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <h2 id={`${fieldId}-title`} className="text-lg font-semibold text-ink">
              Report this {LABELS[type]}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Tell the administrators what is wrong. You can report an item only once.
            </p>
            <form onSubmit={onSubmit} className="mt-4" noValidate>
              <FormField
                label="Reason"
                htmlFor={fieldId}
                error={error}
                hint={`Up to ${POST_LIMITS.reportReason} characters.`}
                required
              >
                <textarea
                  id={fieldId}
                  rows={4}
                  maxLength={POST_LIMITS.reportReason}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${fieldId}-error` : undefined}
                  className={textareaClassName}
                />
              </FormField>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={close} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" busy={busy}>
                  Send report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
