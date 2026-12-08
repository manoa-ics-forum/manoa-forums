'use client';

import { useActionState, useEffect, useState } from 'react';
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
        <ReplyFormFields
          postId={postId}
          commentId={commentId}
          authorName={authorName}
          onSuccess={setIsOpen}
        />
      )}
    </div>
  );
};

type ReplyFormFieldsProps = ReplyFormProps & {
  onSuccess: (isOpen: boolean) => void;
};

const ReplyFormFields = ({ postId, commentId, authorName, onSuccess }: ReplyFormFieldsProps) => {
  const [state, formAction, isPending] = useActionState(
    createComment.bind(null, postId, commentId),
    initialState,
  );

  useEffect(() => {
    if (state.success) {
      onSuccess(false);
    }
  }, [onSuccess, state.success]);

  return (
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
  );
};

export default ReplyForm;
