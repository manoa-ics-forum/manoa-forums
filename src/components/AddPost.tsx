'use client';
import styles from './page.module.css';
import { useForm } from 'react-hook-form';
import { useSession } from 'next-auth/react';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { createPost } from '@/lib/dbActions';
import Swal from 'sweetalert2';
import { CreatePostSchema } from '@/lib/validationSchemas';
import { yupResolver } from '@hookform/resolvers/yup';
import { redirect } from 'next/navigation';
import type { InferType } from 'yup';
import {
  MAX_POST_ATTACHMENT_TOTAL_SIZE,
  MAX_POST_ATTACHMENTS,
  MAX_SOURCE_IMAGE_SIZE,
  POST_ATTACHMENT_TYPES,
  isPostAttachmentType,
  type PostAttachmentInput,
} from '@/lib/postAttachmentTypes';
import { compressPostImage } from '@/lib/compressPostImage';

const tags = ['CAMPUS', 'CLASSES', 'EVENTS', 'FINANCIAL', 'IMPORTANT', 'OTHER', 'RESOURCES', 'SPORTS'];

type PostFormValues = InferType<typeof CreatePostSchema>;

type AttachmentSource = { id: number; file: File };
type AttachmentDraft = PostAttachmentInput & { id: number; size: number; sourceFile: File };

const readImage = (image: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result !== 'string') {
      reject(new Error('Could not read the selected image.'));
      return;
    }
    resolve(reader.result.slice(reader.result.indexOf(',') + 1));
  };
  reader.onerror = () => reject(new Error('Could not read the selected image.'));
  reader.readAsDataURL(image);
});

const prepareAttachments = async (sources: AttachmentSource[]): Promise<AttachmentDraft[]> => {
  const totalSourceSize = sources.reduce((total, source) => total + source.file.size, 0);
  let remainingBudget = MAX_POST_ATTACHMENT_TOTAL_SIZE;
  let remainingSourceSize = totalSourceSize;
  let remainingCount = sources.length;
  const minimumImageBudget = Math.min(16 * 1024, Math.floor(remainingBudget / Math.max(1, remainingCount)));
  const prepared: AttachmentDraft[] = [];

  for (const { id, file } of sources) {
    const allocation = totalSourceSize <= MAX_POST_ATTACHMENT_TOTAL_SIZE
      ? file.size
      : Math.floor(
        minimumImageBudget
        + (remainingBudget - minimumImageBudget * remainingCount)
          * (file.size / remainingSourceSize),
      );
    const compressed = await compressPostImage(file, allocation);
    const contentType = compressed.type || file.type;
    if (!isPostAttachmentType(contentType)) {
      throw new Error('The browser produced an unsupported image format.');
    }
    const imageData = await readImage(compressed);
    prepared.push({
      id,
      fileName: file.name || 'pasted-image',
      contentType,
      imageData,
      size: compressed.size,
      sourceFile: file,
    });
    remainingBudget -= compressed.size;
    remainingSourceSize -= file.size;
    remainingCount -= 1;
  }

  return prepared;
};

const AddPost = () => {  
  const { status } = useSession();
  const { register, handleSubmit, formState:{ errors } }  = useForm<PostFormValues>({
    resolver: yupResolver(CreatePostSchema),
  });
  const [attachments, setAttachments] = useState<AttachmentDraft[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingAttachments, setIsProcessingAttachments] = useState(false);
  const isProcessingAttachmentsRef = useRef(false);
  const nextAttachmentId = useRef(0);

  if (status === 'unauthenticated') redirect('/auth/signin')
  if (status === 'loading') return null;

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
        ...filesToAdd.map((file) => ({ id: nextAttachmentId.current++, file })),
      ];
      const prepared = await prepareAttachments(sources);
      setAttachments(prepared);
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
      setAttachments(await prepareAttachments(sources));
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : 'Could not update the selected images.');
    } finally {
      isProcessingAttachmentsRef.current = false;
      setIsProcessingAttachments(false);
    }
  };

  const submitPost = async (data: PostFormValues) => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await createPost({
        ...data,
        category: data.category.toLocaleLowerCase(),
        attachments: attachments.map(({ fileName, contentType, imageData }) => ({
          fileName,
          contentType,
          imageData,
        })),
      });
      await Swal.fire({
        title: 'Post Created!',
        icon: 'success',
        confirmButtonText: 'OK',
        timer: 3000,
      });
    } catch (error) {
      console.error('Failed to create post.', error);
      setSubmitError(error instanceof Error ? error.message : 'Unable to create post. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <form className={styles.editor} noValidate onSubmit={handleSubmit(submitPost)}>
        <div className={styles.titleRow}>
          <div className={styles.titleField}>
            <label className={styles.visuallyHidden} htmlFor="post-title">Title</label>
            <input
              id="post-title"
              type="text"
              {...register('title')}
              placeholder="Title"
              required
              aria-required="true"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'title-error' : undefined}
            />
            <span className={styles.required} aria-hidden="true">*</span>
          </div>
          <div className={styles.tagPicker}>
            <label className={styles.visuallyHidden} htmlFor="post-category">Category</label>
            <select
              id="post-category"
              {...register('category')}
              required
              aria-required="true"
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'category-error' : undefined}
            >
              <option value="">Add tag</option>
              {tags.map((category) =>
                <option key={category} value={category}>{category}</option>
              )}
            </select>
          </div>
        </div>
        {errors.title && <p className={styles.fieldError} id="title-error" role="alert">{errors.title.message}</p>}
        {errors.category && <p className={styles.fieldError} id="category-error" role="alert">{errors.category.message}</p>}
        <label className={styles.visuallyHidden} htmlFor="post-content">Post content</label>
        <textarea
          id="post-content"
          rows={10}
          {...register('content')}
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
          placeholder=". . ."
          className={styles.bodyField}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.content)}
          aria-describedby={errors.content ? 'content-error' : undefined}
        />
        {errors.content && <p className={styles.fieldError} id="content-error" role="alert">{errors.content.message}</p>}
        <section className={styles.attachmentSection} aria-labelledby="attachments-label">
          <div className={styles.attachmentHeader}>
            <div>
              <h2 id="attachments-label">Images</h2>
              <p>Paste an image into the post text or choose files. Images are compressed to fit 2 MB total; originals may be up to 20 MB each.</p>
            </div>
            <label className={styles.attachmentPicker}>
              Add images
              <input
                accept={POST_ATTACHMENT_TYPES.join(',')}
                disabled={isProcessingAttachments}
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
            <ul className={styles.attachmentList}>
              {attachments.map((attachment) => (
                <li className={styles.attachmentPreview} key={attachment.id}>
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
                    disabled={isProcessingAttachments}
                    onClick={() => void removeAttachment(attachment.id)}
                    type="button"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {attachmentError && <p className={styles.fieldError} role="alert">{attachmentError}</p>}
        </section>
        {submitError && <p className={styles.fieldError} role="alert">{submitError}</p>}
        <div className={styles.actions}>
          <button className={styles.postButton} disabled={isSubmitting || isProcessingAttachments} type="submit">
            {isProcessingAttachments ? 'Optimizing images...' : isSubmitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </main>
  );
}

export default AddPost;
