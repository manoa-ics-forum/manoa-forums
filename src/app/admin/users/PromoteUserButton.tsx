'use client';

import { useActionState } from 'react';
import { promoteUserToAdmin, type ProfileActionState } from '@/lib/dbActions';

const initialState: ProfileActionState = {};

const PromoteUserButton = ({ userId }: { userId: number }) => {
  const [state, formAction, isPending] = useActionState(
    promoteUserToAdmin.bind(null, userId),
    initialState,
  );

  return (
    <div>
      <form action={formAction}>
        <button className="btn btn-outline-success btn-sm" disabled={isPending} type="submit">
          {isPending ? 'Granting...' : 'Make admin'}
        </button>
      </form>
      {state.error && <p className="text-danger small mb-0 mt-1" role="alert">{state.error}</p>}
      {state.success && <p className="text-success small mb-0 mt-1" role="status">{state.success}</p>}
    </div>
  );
};

export default PromoteUserButton;
