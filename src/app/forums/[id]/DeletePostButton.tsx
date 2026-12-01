'use client';

import { useActionState } from 'react';
import { deletePost, type PostActionState } from '@/lib/dbActions';
import styles from './page.module.css';

const initialState: PostActionState = {};

const DeletePostButton = ({
  postId,
}: {
  postId: number;
}) => {
  const [state, formAction, isPending] = useActionState(
    deletePost.bind(null, postId),
    initialState,
  );

  return (
    <form action={formAction}>
      <button className={styles.deletePost} type="submit" disabled={isPending}>
        {isPending ? 'Deleting...' : 'Delete forum post'}
      </button>
      {state.error && <p className={styles.formError} role="alert">{state.error}</p>}
    </form>
  );
};

export default DeletePostButton;
