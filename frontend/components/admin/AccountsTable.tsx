'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, fieldInputClassName } from '@/components/ui/FormField';
import { useToast } from '@/components/ui/Toast';
import { ApiRequestError } from '@/lib/api';
import {
  reactivateAccount,
  resetPassword,
  setProviderActive,
  suspendAccount,
} from '@/lib/api/admin';
import { accountStatusBadge, formatDate, roleLabel } from '@/lib/format';
import type { ProviderSummary, ProviderType } from '@/lib/types/admin';
import type { CurrentUser } from '@/lib/types/common';

/** One account and, for a moderator, the provider they manage. */
export interface AccountRow {
  account: CurrentUser;
  provider: ProviderSummary | null;
}

type Action =
  | { kind: 'suspend'; row: AccountRow }
  | { kind: 'reactivate'; row: AccountRow }
  | { kind: 'reset'; row: AccountRow }
  | { kind: 'provider'; row: AccountRow; active: boolean };

function providerTypeOf(account: CurrentUser): ProviderType | null {
  if (account.role === 'airline_moderator') return 'airline';
  if (account.role === 'hotel_moderator') return 'hotel';
  return null;
}

const linkButton = 'text-sm text-brand-700 hover:underline';

/**
 * ACC-14 to 16, ACC-07a: the account list with its actions. Every action asks
 * first (GEN-03); the backend refuses what is not allowed (an admin account, a
 * wrong state) and its message is shown in the dialog. The page re-reads the
 * list from the server after each change.
 */
export function AccountsTable({ rows }: { rows: AccountRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | undefined>();

  function close() {
    setAction(null);
    setError(null);
    setTempPassword('');
    setPasswordError(undefined);
  }

  async function confirm() {
    if (!action) return;
    setBusy(true);
    setError(null);
    setPasswordError(undefined);
    const { account } = action.row;
    try {
      let done: string;
      if (action.kind === 'suspend') {
        await suspendAccount(account.id);
        done = `${account.name} was suspended.`;
      } else if (action.kind === 'reactivate') {
        await reactivateAccount(account.id);
        done = `${account.name} was reactivated.`;
      } else if (action.kind === 'reset') {
        await resetPassword(account.id, { temporaryPassword: tempPassword });
        done = `Temporary password set. ${account.name} must change it at next login.`;
      } else {
        const type = providerTypeOf(account);
        const providerId = account.providerId;
        if (!type || !providerId) throw new Error('No provider');
        const state = await setProviderActive(type, providerId, action.active);
        done = !state.changed
          ? `${state.name} was already ${state.active ? 'active' : 'deactivated'}.`
          : `${state.name} was ${state.active ? 'reactivated' : 'deactivated'}.`;
      }
      toast.show(done, 'success');
      close();
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiRequestError) {
        const field = caught.fieldErrors.find(
          (e) => e.field === 'temporaryPassword',
        );
        if (field?.messages[0]) setPasswordError(field.messages[0]);
        else setError(caught.message);
      } else {
        setError(
          'Could not reach the server. Check your connection and try again.',
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<AccountRow>[] = [
    {
      header: 'Name',
      cell: ({ account }) => (
        <>
          <span className="font-medium text-ink">{account.name}</span>
          <span className="block text-xs text-ink-muted">{account.email}</span>
        </>
      ),
    },
    {
      header: 'Role',
      cell: ({ account, provider }) => (
        <>
          {roleLabel(account.role)}
          {providerTypeOf(account) && (
            <span className="block text-xs text-ink-muted">
              {provider
                ? `${provider.name}${provider.isActive ? '' : ' (deactivated)'}`
                : 'Provider not found'}
            </span>
          )}
        </>
      ),
    },
    {
      header: 'Status',
      cell: ({ account }) => {
        const { label, tone } = accountStatusBadge(account.status);
        return <Badge tone={tone}>{label}</Badge>;
      },
    },
    {
      header: 'Registered',
      cell: ({ account }) => formatDate(account.createdAt),
    },
    {
      header: 'Actions',
      cell: (row) => {
        const { account, provider } = row;
        // The backend refuses every action on an admin account.
        if (account.role === 'admin') {
          return <span className="text-ink-muted">—</span>;
        }
        const type = providerTypeOf(account);
        return (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {account.status === 'active' && (
              <button
                type="button"
                className={linkButton}
                onClick={() => setAction({ kind: 'suspend', row })}
              >
                Suspend
              </button>
            )}
            {account.status === 'suspended' && (
              <button
                type="button"
                className={linkButton}
                onClick={() => setAction({ kind: 'reactivate', row })}
              >
                Reactivate
              </button>
            )}
            <button
              type="button"
              className={linkButton}
              onClick={() => setAction({ kind: 'reset', row })}
            >
              Reset password
            </button>
            {type && provider && (
              <button
                type="button"
                className={linkButton}
                onClick={() =>
                  setAction({
                    kind: 'provider',
                    row,
                    active: !provider.isActive,
                  })
                }
              >
                {provider.isActive ? `Deactivate ${type}` : `Reactivate ${type}`}
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const target = action?.row.account;
  const dialog = (() => {
    if (!action || !target) return null;
    switch (action.kind) {
      case 'suspend':
        return {
          title: `Suspend ${target.name}?`,
          confirmLabel: 'Yes, suspend',
          body: 'They are signed out at once and cannot log in until reactivated. Their bookings stay valid.',
        };
      case 'reactivate':
        return {
          title: `Reactivate ${target.name}?`,
          confirmLabel: 'Yes, reactivate',
          body: 'They can log in again.',
        };
      case 'reset':
        return {
          title: `Reset password for ${target.name}?`,
          confirmLabel: 'Set temporary password',
          body: 'They are signed out everywhere and must choose a new password at next login. Give them the temporary password yourself.',
        };
      default: {
        const name = action.row.provider?.name ?? 'this provider';
        return action.active
          ? {
              title: `Reactivate ${name}?`,
              confirmLabel: 'Yes, reactivate',
              body: 'It appears in search again and can be booked.',
            }
          : {
              title: `Deactivate ${name}?`,
              confirmLabel: 'Yes, deactivate',
              body: 'It is hidden from search and cannot be booked. Existing confirmed bookings stay valid, and its moderators and the travellers with confirmed bookings are notified.',
            };
      }
    }
  })();

  return (
    <>
      <DataTable
        columns={columns}
        rows={rows}
        keyFor={({ account }) => account.id}
        empty={
          <EmptyState
            title="No accounts match"
            message="Try a different search or clear the filters."
          />
        }
      />
      <ConfirmDialog
        open={dialog !== null}
        title={dialog?.title ?? ''}
        confirmLabel={dialog?.confirmLabel}
        confirmVariant={
          action?.kind === 'reactivate' ||
          (action?.kind === 'provider' && action.active) ||
          action?.kind === 'reset'
            ? 'primary'
            : 'danger'
        }
        busy={busy}
        onConfirm={confirm}
        onCancel={close}
      >
        <p>{dialog?.body}</p>
        {action?.kind === 'reset' && (
          <div className="mt-3">
            <FormField
              label="Temporary password"
              htmlFor="temporaryPassword"
              hint="At least 8 characters, with a letter and a number."
              error={passwordError}
            >
              <input
                id="temporaryPassword"
                type="text"
                autoComplete="off"
                className={fieldInputClassName}
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
              />
            </FormField>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-danger">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
