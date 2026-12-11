'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent } from 'react';
import { errorMessage, fieldMessages } from '@/components/budget/field-errors';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { uploadAirlineLogo } from '@/lib/api/airline';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png'];

/**
 * The airline logo (FLT-01, GEN-08): one JPG or PNG up to 5 MB, replacing the
 * current one. The type and size are checked here first for a quick message;
 * the backend checks the real file format and size again and its message is
 * shown if it refuses.
 */
export function LogoUpload({
  airlineId,
  airlineName,
  logoUrl,
}: {
  airlineId: string;
  airlineName: string;
  logoUrl: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      setError('Choose a JPG or PNG image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The image must be 5 MB or smaller.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await uploadAirlineLogo(airlineId, file);
      toast.show('Logo updated.', 'success');
      router.refresh();
    } catch (failure) {
      setError(fieldMessages(failure).images ?? errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-4">
      {logoUrl ? (
        // Served by the backend's upload helper; its host differs per
        // environment, so it is shown as is rather than through the optimizer.
        <Image
          src={logoUrl}
          alt={`${airlineName} logo`}
          width={96}
          height={96}
          unoptimized
          className="h-24 w-24 rounded-md border border-border object-contain"
        />
      ) : (
        <div className="flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-border text-xs text-ink-muted">
          No logo
        </div>
      )}
      <div>
        <input
          ref={input}
          id="airline-logo"
          type="file"
          accept="image/jpeg,image/png"
          aria-label="Airline logo file"
          tabIndex={-1}
          className="sr-only"
          onChange={(e) => void onChange(e)}
        />
        <Button variant="secondary" busy={busy} onClick={() => input.current?.click()}>
          {logoUrl ? 'Replace logo' : 'Upload logo'}
        </Button>
        <p className="mt-1 text-xs text-ink-muted">One JPG or PNG, up to 5 MB.</p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
