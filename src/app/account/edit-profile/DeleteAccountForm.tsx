'use client';

import { useActionState } from 'react';
import { deleteAccount, type DeleteAccountActionState } from '@/lib/dbActions';

const initialState: DeleteAccountActionState = {};

const DeleteAccountForm = () => {
  const [state, formAction, isPending] = useActionState(deleteAccount, initialState);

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
          <button className="btn btn-danger" disabled={isPending} type="submit">
            {isPending ? 'Deleting account...' : 'Permanently Delete Account'}
          </button>
        </form>
      </div>
    </section>
  );
};

export default DeleteAccountForm;
