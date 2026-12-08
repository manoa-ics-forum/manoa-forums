import {
  MAX_POST_ATTACHMENT_TOTAL_SIZE,
  MAX_POST_ATTACHMENTS,
  MAX_SOURCE_IMAGE_SIZE,
  isPostAttachmentType,
  type PostAttachmentInput,
} from './postAttachmentTypes';
import { compressPostImage } from './compressPostImage';

export type AttachmentSource = { id: number; file: File };
export type AttachmentDraft = PostAttachmentInput & { id: number; size: number; sourceFile: File };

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

export const preparePostAttachments = async (
  sources: AttachmentSource[],
): Promise<AttachmentDraft[]> => {
  if (sources.length > MAX_POST_ATTACHMENTS) {
    throw new Error(`Posts can include up to ${MAX_POST_ATTACHMENTS} images.`);
  }

  const totalSourceSize = sources.reduce((total, source) => total + source.file.size, 0);
  let remainingBudget = MAX_POST_ATTACHMENT_TOTAL_SIZE;
  let remainingSourceSize = totalSourceSize;
  let remainingCount = sources.length;
  const minimumImageBudget = Math.min(16 * 1024, Math.floor(remainingBudget / Math.max(1, remainingCount)));
  const prepared: AttachmentDraft[] = [];

  for (const { id, file } of sources) {
    if (!isPostAttachmentType(file.type)) {
      throw new Error('Choose PNG, JPEG, or WebP images.');
    }
    if (file.size > MAX_SOURCE_IMAGE_SIZE) {
      throw new Error('Each original image must be 20 MB or smaller.');
    }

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
