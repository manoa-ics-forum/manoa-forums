'use client';

import { useActionState } from 'react';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { editPost, type PostActionState } from '@/lib/dbActions';
import styles from './page.module.css';
import attachmentStyles from '@/components/page.module.css';
import {
  MAX_POST_ATTACHMENTS,
  MAX_SOURCE_IMAGE_SIZE,
  POST_ATTACHMENT_TYPES,
  isPostAttachmentType,
} from '@/lib/postAttachmentTypes';
import {
  preparePostAttachments,
  type AttachmentDraft,
} from '@/lib/preparePostAttachments';

// Changed to lowercase tags because they are lowercase in the schema.prisma
const tags = ['campus', 'classes', 'events', 'financial', 'important', 'other', 'resources', 'sports'];
const initialState: PostActionState = {};

type EditablePostAttachment = {
  id: number;
  fileName: string;
  contentType: string;
  imageData: string;
};

const attachmentToDraft = (attachment: EditablePostAttachment): AttachmentDraft => {
  const { fileName, contentType, imageData } = attachment;
  if (!isPostAttachmentType(contentType)) {
    throw new Error('An existing image has an unsupported format.');
  }
  const decoded = atob(imageData);
  const bytes = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  const sourceFile = new File([bytes.buffer], fileName, { type: contentType });
  return { ...attachment, contentType, size: sourceFile.size, sourceFile };
};

const EditPostForm = ({
  post,
}: {
  post: {
    id: number;
    title: string;
    content: string;
    category: string;
    attachments: EditablePostAttachment[];
  };
}) => {
  const [state, formAction, isPending] = useActionState(
    editPost.bind(null, post.id),
    initialState,
  );
  const [attachments, setAttachments] = useState<AttachmentDraft[]>(() =>
    post.attachments.map(attachmentToDraft),
  );
  const [attachmentError, setAttachmentError] = useState('');
  const [isProcessingAttachments, setIsProcessingAttachments] = useState(false);
  const isProcessingAttachmentsRef = useRef(false);
  const nextAttachmentId = useRef(-1);

  const addImages = async (files: File[]) => {
    if (isProcessingAttachmentsRef.current) {
      setAttachmentError('Wait for the current images to finish processing.');
      return;
    }

    isProcessingAttachmentsRef.current = true;
    setIsProcessingAttachments(true);
    setAttachmentError('');
    const usableFiles: File[] = [];
    try {
      for (const file of files) {
        if (!isPostAttachmentType(file.type)) {
          setAttachmentError('Choose PNG, JPEG, or WebP images.');
          continue;
        }
        if (file.size > MAX_SOURCE_IMAGE_SIZE) {
          setAttachmentError('Each original image must be 20 MB or smaller.');
          continue;
        }
        usableFiles.push(file);
      }

      const availableCount = MAX_POST_ATTACHMENTS - attachments.length;
      const filesToAdd = usableFiles.slice(0, Math.max(0, availableCount));
      if (filesToAdd.length < usableFiles.length) {
        setAttachmentError(`Posts can include up to ${MAX_POST_ATTACHMENTS} images.`);
      }
      if (filesToAdd.length === 0) return;

      const sources = [
        ...attachments.map(({ id, sourceFile }) => ({ id, file: sourceFile })),
        ...filesToAdd.map((file) => ({ id: nextAttachmentId.current--, file })),
      ];
      setAttachments(await preparePostAttachments(sources));
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : 'Could not process the selected images.');
    } finally {
      isProcessingAttachmentsRef.current = false;
      setIsProcessingAttachments(false);
    }
  };

  const removeAttachment = async (attachmentId: number) => {
    if (isProcessingAttachmentsRef.current) return;

    isProcessingAttachmentsRef.current = true;
    setIsProcessingAttachments(true);
    setAttachmentError('');
    try {
      const sources = attachments
        .filter(({ id }) => id !== attachmentId)
        .map(({ id, sourceFile }) => ({ id, file: sourceFile }));
      setAttachments(await preparePostAttachments(sources));
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : 'Could not update the selected images.');
    } finally {
      isProcessingAttachmentsRef.current = false;
      setIsProcessingAttachments(false);
    }
  };

  const attachmentData = JSON.stringify(
    attachments.map(({ fileName, contentType, imageData }) => ({ fileName, contentType, imageData })),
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
            onPaste={(event) => {
              const pastedImages = Array.from(event.clipboardData.items)
                .filter((item) => item.kind === 'file')
                .map((item) => item.getAsFile())
                .filter((file): file is File => file !== null);
              if (pastedImages.length > 0) {
                event.preventDefault();
                void addImages(pastedImages);
              }
            }}
          />
          <input name="attachments" type="hidden" value={attachmentData} />
          <section className={attachmentStyles.attachmentSection} aria-labelledby="edit-attachments-label">
            <div className={attachmentStyles.attachmentHeader}>
              <div>
                <h2 id="edit-attachments-label">Images</h2>
                <p>Add or remove images. Images are compressed to fit 2 MB total; originals may be up to 20 MB each.</p>
              </div>
              <label className={attachmentStyles.attachmentPicker}>
                Add images
                <input
                  accept={POST_ATTACHMENT_TYPES.join(',')}
                  disabled={isProcessingAttachments || isPending}
                  multiple
                  onChange={(event) => {
                    void addImages(Array.from(event.currentTarget.files ?? []));
                    event.currentTarget.value = '';
                  }}
                  type="file"
                />
              </label>
            </div>
            {attachments.length > 0 && (
              <ul className={attachmentStyles.attachmentList}>
                {attachments.map((attachment) => (
                  <li className={attachmentStyles.attachmentPreview} key={attachment.id}>
                    <Image
                      alt={`Preview of ${attachment.fileName}`}
                      height={120}
                      src={`data:${attachment.contentType};base64,${attachment.imageData}`}
                      unoptimized
                      width={180}
                    />
                    <span>{attachment.fileName}</span>
                    <button
                      aria-label={`Remove ${attachment.fileName}`}
                      disabled={isProcessingAttachments || isPending}
                      onClick={() => void removeAttachment(attachment.id)}
                      type="button"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {attachmentError && <p className={attachmentStyles.fieldError} role="alert">{attachmentError}</p>}
          </section>
          <div className={styles.actions}>
            <button className={styles.postButton} type="submit" disabled={isPending || isProcessingAttachments}>
              {isProcessingAttachments ? 'OPTIMIZING IMAGES...' : isPending ? 'SAVING...' : 'SAVE CHANGES'}
            </button>
          </div>
          {state.error && <p role="alert">{state.error}</p>}
        </section>
      </form>
    </main>
  );
};

export default EditPostForm;