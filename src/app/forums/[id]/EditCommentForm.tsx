'use client';
/**
 * Updated December 9, 2026
 * Wrapped editCommentForm into an edit comment button so that the form isn't always displaying to the admin.
 * Added a cancel button to the editCommentForm to close the form and display the comment normally.
 */
import { useActionState, useState } from 'react';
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
  // New: Toggle state, false = show the edit button, true = show the editCommentForm
  const [isEditing, setIsEditing] = useState(false);

  const [state, formAction, isPending] = useActionState(
    editComment.bind(null, postId, commentId),
    initialState,
  );

  // New: Edit comment button, once clicked show the editCommentForm
  // Uses replyButton styling for consistency
  if (!isEditing) {
    return (
      <button className={`${styles.replyButton}`} type='button' onClick={() => setIsEditing(true)}>
        Edit comment
      </button> 
    );
  }

  return (
    // Changed: Added editCommentForm styling to form action so that it renders below the comment buttons when clicked
    <form action={formAction} className={`${styles.editCommentForm} mt-2`}> 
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
      {
        /* New: Cancel button to close the editCommentForm */
      }
      <button
        className={`${styles.cancelActionButton} mt-2`} 
        disabled={isPending} 
        type='button'
        onClick={() => setIsEditing(false)}
      >
        Cancel
      </button>
    </form>
  );
};

export default EditCommentForm;
