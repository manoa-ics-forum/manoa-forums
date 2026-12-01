'use client';

import { useActionState } from 'react';
import { editPost, type PostActionState } from '@/lib/dbActions';
import styles from './page.module.css';

// Changed to lowercase tags because they are lowercase in the schema.prisma
const tags = ['campus', 'classes', 'events', 'financial', 'important', 'other', 'resources', 'sports'];
const initialState: PostActionState = {};

const EditPostForm = ({
  post,
}: {
  post: { id: number; title: string; content: string; category: string };
}) => {
  const [state, formAction, isPending] = useActionState(
    editPost.bind(null, post.id),
    initialState,
  );

return (
    <main className={styles.page}>
      <form action={formAction}>
        <section className={styles.editor} aria-label="Edit forum post">
          <div className={styles.titleRow}>
            <label className={styles.titleField}>
              <span className={styles.visuallyHidden}>Title</span>
              <input
                name="title"
                defaultValue={post.title}
                aria-required="true"
                placeholder="TITLE"
                type="text"
              />
              <span className={styles.required} aria-hidden="true">*</span>
            </label>
            <label className={styles.tagPicker}>
              <span className={styles.visuallyHidden}>Choose a tag</span>
              <select name="category" defaultValue={post.category}>
                <option value="" disabled>
                  ADD TAG</option>
                {tags.map((tag) => (
                  <option key={tag} value={tag.toLowerCase()}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={styles.visuallyHidden} htmlFor="post-body">
            Post body
          </label>
          <textarea
            name="content"
            className={styles.bodyField}
            id="post-body"
            defaultValue={post.content}
            placeholder="..."
          />
          <div className={styles.actions}>
            <button className={styles.postButton} type="submit" disabled={isPending}>
              {isPending ? 'SAVING...' : 'SAVE CHANGES'}
            </button>
          </div>
          {state.error && <p role="alert">{state.error}</p>}
        </section>
      </form>
    </main>
  );
};

export default EditPostForm;