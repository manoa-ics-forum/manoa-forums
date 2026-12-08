'use client';

import { useActionState } from 'react';
import { deletePost, type PostActionState } from '@/lib/dbActions';
import styles from './page.module.css';

const initialState: PostActionState = {};

const DeletePostButton = ({ postId }: { postId: number }) => {
  const [state, formAction, isPending] = useActionState(
    deletePost.bind(null, postId),
    initialState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm('Delete this post and all its comments, votes, and images? This cannot be undone.')) {
          event.preventDefault();
        }
      }}
    >
      <button className={styles.deletePostButton} type="submit" disabled={isPending}>
        {isPending ? 'Deleting...' : 'Delete post'}
      </button>
      {state.error && <p className={styles.deletePostError} role="alert">{state.error}</p>}
    </form>
  );
};

export default DeletePostButton;
