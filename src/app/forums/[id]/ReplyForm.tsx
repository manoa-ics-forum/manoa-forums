'use client';

import { useActionState, useState } from 'react';
import { createComment, type CommentActionState } from '@/lib/dbActions';
import styles from './page.module.css';

const initialState: CommentActionState = {};

type ReplyFormProps = {
  postId: number;
  commentId: number;
  authorName: string;
};

const ReplyForm = ({ postId, commentId, authorName }: ReplyFormProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    createComment.bind(null, postId, commentId),
    initialState,
  );

  return (
    <div className={styles.replyContainer}>
      <button
        className={styles.replyButton}
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? 'Cancel reply' : 'Reply'}
      </button>
      {isOpen && (
        <form className={styles.replyForm} action={formAction}>
          <label className={styles.replyLabel} htmlFor={`reply-${commentId}`}>
            Reply to {authorName}
          </label>
          <textarea
            className={styles.replyInput}
            id={`reply-${commentId}`}
            name="content"
            maxLength={2000}
            required
            rows={3}
          />
          {state.error && <p className={styles.formError} role="alert">{state.error}</p>}
          {state.success && <p className={styles.formSuccess} role="status">{state.success}</p>}
          <button className={styles.submitReply} type="submit" disabled={isPending}>
            {isPending ? 'Posting...' : 'Post reply'}
          </button>
        </form>
      )}
    </div>
  );
};

export default ReplyForm;
