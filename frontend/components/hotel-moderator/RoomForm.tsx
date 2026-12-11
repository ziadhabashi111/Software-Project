'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { createRoom, updateRoom } from '@/lib/api/hotels';
import type {
  CreateRoomInput,
  ModeratorRoom,
  UpdateRoomInput,
} from '@/lib/types/hotels';
import { errorMessage, fieldMessages } from './shared';

const whole = (v: string) => Number.isInteger(Number(v)) && v !== '';

/**
 * HTL-03 (create) and HTL-05 (edit): a room's type, beds, occupancy and price.
 * The room number or name is chosen once and cannot change.
 */
export function RoomForm({
  hotelId,
  room,
  onDone,
}: {
  hotelId: string;
  /** Edit this room; omit to add a new one. */
  room?: ModeratorRoom;
  onDone: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const prefix = room ? `room-${room.id}` : 'new-room';
  const [name, setName] = useState(room?.name ?? '');
  const [type, setType] = useState(room?.type ?? '');
  const [beds, setBeds] = useState(room ? String(room.beds) : '1');
  const [occupancy, setOccupancy] = useState(room ? String(room.maxOccupancy) : '2');
  const [price, setPrice] = useState(room ? String(room.pricePerNight) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function check(): Record<string, string> {
    const found: Record<string, string> = {};
    if (!room && !name.trim()) found.name = 'Give the room a number or name.';
    if (!whole(beds) || Number(beds) < 1 || Number(beds) > 20) {
      found.beds = 'Between 1 and 20 beds.';
    }
    if (!whole(occupancy) || Number(occupancy) < 1 || Number(occupancy) > 20) {
      found.maxOccupancy = 'Between 1 and 20 guests.';
    }
    const p = Number(price);
    if (price === '' || Number.isNaN(p) || p <= 0) {
      found.pricePerNight = 'The price must be above 0.';
    } else if (Math.round(p * 100) !== p * 100) {
      found.pricePerNight = 'Use at most 2 decimal places.';
    }
    return found;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const found = check();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      if (room) {
        const input: UpdateRoomInput = {
          beds: Number(beds),
          maxOccupancy: Number(occupancy),
          pricePerNight: Number(price),
        };
        if (type.trim() !== (room.type ?? '')) input.type = type.trim();
        await updateRoom(hotelId, room.id, input);
        toast.show(`Room ${room.name} saved.`, 'success');
      } else {
        const input: CreateRoomInput = {
          name: name.trim(),
          beds: Number(beds),
          maxOccupancy: Number(occupancy),
          pricePerNight: Number(price),
          ...(type.trim() ? { type: type.trim() } : {}),
        };
        await createRoom(hotelId, input);
        toast.show(
          `Room ${input.name} added. Give it availability so it can be booked.`,
          'success',
        );
      }
      router.refresh();
      onDone();
    } catch (error) {
      const fields = fieldMessages(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        {!room && (
          <FormField
            label="Room number or name"
            htmlFor={`${prefix}-name`}
            error={errors.name}
            hint="Unique in your hotel; it cannot be changed later."
            required
          >
            <input
              id={`${prefix}-name`}
              className={fieldInputClassName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoComplete="off"
              required
            />
          </FormField>
        )}
        <FormField label="Type" htmlFor={`${prefix}-type`} error={errors.type} hint="For example Double or Suite">
          <input
            id={`${prefix}-type`}
            className={fieldInputClassName}
            value={type}
            onChange={(e) => setType(e.target.value)}
            maxLength={40}
            autoComplete="off"
          />
        </FormField>
        <FormField label="Beds" htmlFor={`${prefix}-beds`} error={errors.beds} required>
          <input
            id={`${prefix}-beds`}
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            step={1}
            className={fieldInputClassName}
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            required
          />
        </FormField>
        <FormField
          label="Maximum guests"
          htmlFor={`${prefix}-occupancy`}
          error={errors.maxOccupancy}
          required
        >
          <input
            id={`${prefix}-occupancy`}
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            step={1}
            className={fieldInputClassName}
            value={occupancy}
            onChange={(e) => setOccupancy(e.target.value)}
            required
          />
        </FormField>
        <FormField
          label="Price per night (USD)"
          htmlFor={`${prefix}-price`}
          error={errors.pricePerNight}
          hint={room ? 'Existing reservations keep the price they were made at.' : undefined}
          required
        >
          <input
            id={`${prefix}-price`}
            type="number"
            inputMode="decimal"
            min={0.01}
            step={0.01}
            className={fieldInputClassName}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </FormField>
      </div>
      {formError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" busy={busy}>
          {room ? 'Save room' : 'Add room'}
        </Button>
        <Button variant="secondary" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}