'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { deleteAccount, type DeleteAccountActionState } from '@/lib/dbActions';

const initialState: DeleteAccountActionState = {};

const DeleteAccountForm = () => {
  const [state, formAction, isPending] = useActionState(deleteAccount, initialState);
  const [signOutError, setSignOutError] = useState(false);
  const handledSuccess = useRef(false);

  useEffect(() => {
    if (!state.success || handledSuccess.current) return;
    handledSuccess.current = true;

    void signOut({ redirect: false })
      .then(() => window.location.assign('/auth/signup'))
      .catch((error: unknown) => {
        console.error('Account was deleted, but sign-out failed:', error);
        setSignOutError(true);
      });
  }, [state.success]);

  return (
    <section className="card border-danger mt-4">
      <header className="card-header bg-danger text-white">
        <h2 className="h5 mb-0">Delete account</h2>
      </header>
      <div className="card-body">
        <p>
          Your posts and comments will remain visible as “Deleted user.” Your votes will be removed.
          Your email address will be available for a new account. This cannot be undone.
        </p>
        <form action={formAction}>
          <div className="mb-3">
            <label className="form-label fw-bold" htmlFor="delete-account-password">
              Current password
            </label>
            <input
              autoComplete="current-password"
              className="form-control"
              id="delete-account-password"
              name="password"
              required
              type="password"
            />
          </div>
          <div className="mb-3">
            <label className="form-label fw-bold" htmlFor="delete-account-confirmation">
              Type DELETE to confirm
            </label>
            <input
              autoComplete="off"
              className="form-control"
              id="delete-account-confirmation"
              name="confirmation"
              pattern="DELETE"
              required
              type="text"
            />
          </div>
          {state.error && <p className="alert alert-danger" role="alert">{state.error}</p>}
          {signOutError && (
            <p className="alert alert-warning" role="alert">
              Your account was deleted, but sign-out failed. Please <Link href="/auth/signout">sign out</Link>.
            </p>
          )}
          <button className="btn btn-danger" disabled={isPending} type="submit">
            {isPending ? 'Deleting account...' : 'Permanently Delete Account'}
          </button>
        </form>
      </div>
    </section>
  );
};

export default DeleteAccountForm;
