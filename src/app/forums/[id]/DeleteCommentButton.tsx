'use client';

import { useActionState } from 'react';
import { deleteComment, type CommentActionState } from '@/lib/dbActions';
import styles from './page.module.css';

const initialState: CommentActionState = {};

const DeleteCommentButton = ({
  postId,
  commentId,
}: {
  postId: number;
  commentId: number;
}) => {
  const [state, formAction, isPending] = useActionState(
    deleteComment.bind(null, postId, commentId),
    initialState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm('Delete this comment? This cannot be undone.')) {
          event.preventDefault();
        }
      }}
    >
      <button className={styles.deleteComment} type="submit" disabled={isPending}>
        {isPending ? 'Deleting...' : 'Delete comment'}
      </button>
      {state.error && <p className={styles.formError} role="alert">{state.error}</p>}
    </form>
  );
};

export default DeleteCommentButton;
