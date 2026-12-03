'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { updateUsername, type ProfileActionState } from '@/lib/dbActions';

const initialState: ProfileActionState = {};

const EditProfileForm = ({ username }: { username: string }) => {
  const [state, formAction, isPending] = useActionState(updateUsername, initialState);
  const [sessionUpdateError, setSessionUpdateError] = useState(false);
  const handledSuccessState = useRef<ProfileActionState | null>(null);
  const { update } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!state.success || handledSuccessState.current === state) return;
    handledSuccessState.current = state;

    void update()
      .then(() => router.refresh())
      .catch((error: unknown) => {
        console.error('Failed to refresh the session after updating the profile:', error);
        setSessionUpdateError(true);
      });
  }, [router, state, update]);

  return (
    <form
      action={formAction}
      onSubmit={() => setSessionUpdateError(false)}
    >
      <div className="mb-3">
        <label className="form-label fw-bold" htmlFor="profile-username">
          Username
        </label>
        <input
          autoComplete="username"
          className="form-control"
          defaultValue={username}
          id="profile-username"
          maxLength={30}
          minLength={3}
          name="username"
          pattern="[A-Za-z0-9_]{3,30}"
          required
          type="text"
        />
        <div className="form-text">
          Use 3-30 letters, numbers, or underscores. This name is visible on your profile, posts, and comments.
        </div>
      </div>

      {state.error && <p className="alert alert-danger" role="alert">{state.error}</p>}
      {state.success && <p className="alert alert-success" role="status">{state.success}</p>}
      {sessionUpdateError && (
        <p className="alert alert-warning" role="alert">
          Your username was saved, but the navigation could not refresh. Reload the page to see the update.
        </p>
      )}

      <div className="d-flex flex-wrap gap-2">
        <button className="btn btn-success" disabled={isPending} type="submit">
          {isPending ? 'Saving...' : 'Save Changes'}
        </button>
        <Link className="btn btn-outline-secondary" href="/profile">
          Cancel
        </Link>
      </div>
    </form>
  );
};

export default EditProfileForm;
