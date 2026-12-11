'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  addActivity,
  addActivityImages,
  deleteActivity,
  deleteActivityImage,
  updateActivity,
} from '@/lib/api/itineraries';
import { formatMoney } from '@/lib/format';
import {
  MAX_ACTIVITY_IMAGES,
  MAX_IMAGE_BYTES,
  type ActivityView,
  type CreateActivityRequest,
} from '@/lib/types/itineraries';

interface Fields {
  name: string;
  description: string;
  time: string;
  cost: string;
  currency: string;
}

const EMPTY: Fields = {
  name: '',
  description: '',
  time: '',
  cost: '',
  currency: '',
};

function toFields(a: ActivityView): Fields {
  return {
    name: a.name,
    description: a.description ?? '',
    time: a.time ?? '',
    cost: a.cost != null ? String(a.cost) : '',
    currency: a.currency ?? '',
  };
}

/** Turn the form into a create body, or a string error for a bad cost. */
function toBody(f: Fields): CreateActivityRequest | string {
  const body: CreateActivityRequest = { name: f.name.trim() };
  if (f.description.trim()) body.description = f.description.trim();
  if (f.time) body.time = f.time;
  if (f.cost.trim()) {
    const cost = Number(f.cost);
    if (Number.isNaN(cost) || cost < 0) return 'Cost must be a positive number.';
    body.cost = cost;
    if (!f.currency.trim()) return 'Give the currency of the cost.';
  }
  if (f.currency.trim()) body.currency = f.currency.trim().toUpperCase();
  return body;
}

/** The activities of one day (ITN-09, ITN-10, ITN-12). */
export function ActivityList({
  itineraryId,
  dayId,
  activities,
  reload,
}: {
  itineraryId: string;
  dayId: string;
  activities: ActivityView[];
  reload: () => Promise<void>;
}) {
  const [adding, setAdding] = useState<Fields | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="mt-3 space-y-2">
      {activities.length === 0 && (
        <p className="text-sm text-ink-muted">No activities yet.</p>
      )}
      {activities.map((activity) =>
        editingId === activity.id ? (
          <ActivityForm
            key={activity.id}
            initial={toFields(activity)}
            submitLabel="Save"
            onCancel={() => setEditingId(null)}
            onSubmit={async (f) => {
              await updateActivity(activity.id, {
                name: f.name.trim(),
                description: f.description.trim() || null,
                time: f.time || null,
                cost: f.cost.trim() ? Number(f.cost) : null,
                currency: f.currency.trim()
                  ? f.currency.trim().toUpperCase()
                  : null,
              });
              await reload();
              setEditingId(null);
            }}
          />
        ) : (
          <ActivityRow
            key={activity.id}
            activity={activity}
            reload={reload}
            onEdit={() => setEditingId(activity.id)}
          />
        ),
      )}

      {adding ? (
        <ActivityForm
          initial={adding}
          submitLabel="Add activity"
          onCancel={() => setAdding(null)}
          onSubmit={async (f) => {
            const body = toBody(f);
            if (typeof body === 'string') throw new Error(body);
            await addActivity(itineraryId, dayId, body);
            await reload();
            setAdding(null);
          }}
        />
      ) : (
        <button
          type="button"
          className="text-sm text-brand-700 hover:underline"
          onClick={() => setAdding(EMPTY)}
        >
          + Add activity
        </button>
      )}
    </div>
  );
}

/** One read-only activity with its images and edit/delete controls. */
function ActivityRow({
  activity,
  reload,
  onEdit,
}: {
  activity: ActivityView;
  reload: () => Promise<void>;
  onEdit: () => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    setError(null);
    if (!files || files.length === 0) return;
    const chosen = Array.from(files);
    const room = MAX_ACTIVITY_IMAGES - activity.images.length;
    if (chosen.length > room) {
      setError(`At most ${MAX_ACTIVITY_IMAGES} images per activity.`);
      return;
    }
    const bad = chosen.find(
      (f) =>
        f.size > MAX_IMAGE_BYTES ||
        !['image/jpeg', 'image/png'].includes(f.type),
    );
    if (bad) {
      setError('Each image must be a JPG or PNG under 5 MB.');
      return;
    }
    setBusy(true);
    try {
      await addActivityImages(activity.id, chosen);
      await reload();
      toast.show('Images added.', 'success');
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not upload the images.',
      );
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function removeImage(imageId: string) {
    setBusy(true);
    setError(null);
    try {
      await deleteActivityImage(activity.id, imageId);
      await reload();
    } catch {
      setError('Could not remove the image.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteActivity(activity.id);
      await reload();
      toast.show('Activity deleted.', 'success');
    } catch {
      setError('Could not delete the activity.');
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="font-medium text-ink">{activity.name}</span>
          {activity.time && (
            <span className="ml-2 text-xs text-ink-muted">{activity.time}</span>
          )}
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            className="text-sm text-brand-700 hover:underline"
            onClick={onEdit}
          >
            Edit
          </button>
          <button
            type="button"
            className="text-sm text-danger hover:underline"
            onClick={() => setConfirming(true)}
          >
            Delete
          </button>
        </div>
      </div>
      {activity.description && (
        <p className="mt-1 text-sm text-ink-muted">{activity.description}</p>
      )}
      {activity.cost != null && (
        <p className="mt-1 text-sm text-ink">
          {formatMoney(activity.cost, activity.currency)}
        </p>
      )}

      {activity.images.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {activity.images.map((image) => (
            <li key={image.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt=""
                className="h-16 w-16 rounded-md border border-border object-cover"
              />
              <button
                type="button"
                disabled={busy}
                aria-label="Remove image"
                className="absolute -right-1 -top-1 rounded-full bg-danger px-1.5 text-xs text-white"
                onClick={() => removeImage(image.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-2">
        <input
          ref={fileRef}
          type="file"
          aria-label={`Add images to ${activity.name}`}
          accept="image/jpeg,image/png"
          multiple
          disabled={busy || activity.images.length >= MAX_ACTIVITY_IMAGES}
          className="text-xs text-ink-muted"
          onChange={(e) => onFiles(e.target.files)}
        />
        {activity.images.length >= MAX_ACTIVITY_IMAGES && (
          <span className="ml-2 text-xs text-ink-muted">Image limit reached.</span>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirming}
        title={`Delete "${activity.name}"?`}
        confirmLabel="Yes, delete"
        busy={busy}
        onConfirm={remove}
        onCancel={() => {
          if (!busy) setConfirming(false);
        }}
      >
        <p>This removes the activity and its images.</p>
      </ConfirmDialog>
    </div>
  );
}

/** The add/edit form for an activity. */
function ActivityForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: Fields;
  submitLabel: string;
  onSubmit: (f: Fields) => Promise<void>;
  onCancel: () => void;
}) {
  const [f, setF] = useState<Fields>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Fields, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit() {
    setErrors({});
    setFormError(null);
    if (!f.name.trim()) {
      setErrors({ name: 'Give the activity a name.' });
      return;
    }
    setBusy(true);
    try {
      await onSubmit(f);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fields: Record<string, string> = {};
        for (const item of error.fieldErrors) {
          if (item.messages[0]) fields[item.field] = item.messages[0];
        }
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setFormError(error.message);
      } else {
        setFormError(
          error instanceof Error ? error.message : 'Could not save the activity.',
        );
      }
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-brand-700/30 bg-surface p-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Name" htmlFor="act-name" required error={errors.name}>
          <input
            id="act-name"
            type="text"
            maxLength={100}
            className={fieldInputClassName}
            value={f.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </FormField>
        <FormField label="Time" htmlFor="act-time" hint="HH:mm" error={errors.time}>
          <input
            id="act-time"
            type="time"
            className={fieldInputClassName}
            value={f.time}
            onChange={(e) => set('time', e.target.value)}
          />
        </FormField>
        <FormField label="Cost" htmlFor="act-cost" error={errors.cost}>
          <input
            id="act-cost"
            type="number"
            min={0}
            step="0.01"
            className={fieldInputClassName}
            value={f.cost}
            onChange={(e) => set('cost', e.target.value)}
          />
        </FormField>
        <FormField
          label="Currency"
          htmlFor="act-currency"
          hint="Needed when there is a cost, e.g. USD"
          error={errors.currency}
        >
          <input
            id="act-currency"
            type="text"
            maxLength={3}
            className={fieldInputClassName}
            value={f.currency}
            onChange={(e) => set('currency', e.target.value.toUpperCase())}
          />
        </FormField>
      </div>
      <FormField label="Description" htmlFor="act-desc" error={errors.description}>
        <textarea
          id="act-desc"
          rows={2}
          maxLength={1000}
          className={fieldInputClassName}
          value={f.description}
          onChange={(e) => set('description', e.target.value)}
        />
      </FormField>
      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button busy={busy} onClick={submit}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
