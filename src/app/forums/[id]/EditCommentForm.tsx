'use client';

import { useActionState } from 'react';
import { editComment, type CommentActionState } from '@/lib/dbActions';
import styles from './page.module.css';

const initialState: CommentActionState = {};

const EditCommentForm = ({
  postId,
  commentId,
  content,
}: {
  postId: number;
  commentId: number;
  content: string;
}) => {
  const [state, formAction, isPending] = useActionState(
    editComment.bind(null, postId, commentId),
    initialState,
  );

  return (
    <form action={formAction} className="mt-2">
      <label className="visually-hidden" htmlFor={`edit-comment-${commentId}`}>
        Edit comment
      </label>
      <textarea
        className="form-control"
        defaultValue={content}
        id={`edit-comment-${commentId}`}
        maxLength={2000}
        name="content"
        required
        rows={3}
      />
      {state.error && <p className={styles.formError} role="alert">{state.error}</p>}
      {state.success && <p className={styles.formSuccess} role="status">{state.success}</p>}
      <button className={`${styles.editPostButton} mt-2`} disabled={isPending} type="submit">
        {isPending ? 'Saving...' : 'Save comment'}
      </button>
    </form>
  );
};

export default EditCommentForm;
