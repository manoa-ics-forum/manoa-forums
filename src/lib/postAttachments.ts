import {
  MAX_POST_ATTACHMENT_SIZE,
  MAX_POST_ATTACHMENT_TOTAL_SIZE,
  MAX_POST_ATTACHMENTS,
  isPostAttachmentType,
  type PostAttachmentInput,
} from './postAttachmentTypes';

const isValidImage = (contentType: string, bytes: Buffer) => {
  if (contentType === 'image/png') {
    return bytes.length >= 8
      && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (contentType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (contentType === 'image/webp') {
    return bytes.length >= 12
      && bytes.toString('ascii', 0, 4) === 'RIFF'
      && bytes.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export const validatePostAttachments = (value: unknown): PostAttachmentInput[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_POST_ATTACHMENTS) {
    throw new Error(`Posts can include up to ${MAX_POST_ATTACHMENTS} images.`);
  }

  let totalSize = 0;
  return value.map((attachment): PostAttachmentInput => {
    if (!isRecord(attachment)) {
      throw new Error('One of the selected images is invalid.');
    }

    const { fileName, contentType, imageData } = attachment;
    if (
      typeof fileName !== 'string'
      || typeof contentType !== 'string'
      || !isPostAttachmentType(contentType)
      || typeof imageData !== 'string'
      || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(imageData)
    ) {
      throw new Error('Only PNG, JPEG, and WebP images can be attached.');
    }

    const imageBytes = Buffer.from(imageData, 'base64');
    if (
      imageBytes.length === 0
      || imageBytes.length > MAX_POST_ATTACHMENT_SIZE
      || !isValidImage(contentType, imageBytes)
    ) {
      throw new Error('An attached image is invalid or exceeds the 2 MB limit.');
    }

    totalSize += imageBytes.length;
    if (totalSize > MAX_POST_ATTACHMENT_TOTAL_SIZE) {
      throw new Error('The combined image size cannot exceed 2 MB.');
    }

    const safeFileName = fileName
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .split(/[\\/]/)
      .pop()
      ?.slice(0, 255);
    return {
      fileName: safeFileName || 'image',
      contentType,
      imageData,
    };
  });
};

export const isValidStoredImage = (contentType: string, imageData: string) => {
  if (
    !isPostAttachmentType(contentType)
    || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(imageData)
  ) {
    return false;
  }
  const bytes = Buffer.from(imageData, 'base64');
  return bytes.length > 0
    && bytes.length <= MAX_POST_ATTACHMENT_SIZE
    && isValidImage(contentType, bytes);
};
