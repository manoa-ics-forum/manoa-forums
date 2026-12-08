export const MAX_POST_ATTACHMENTS = 4;
export const MAX_POST_ATTACHMENT_SIZE = 2 * 1024 * 1024;
export const MAX_POST_ATTACHMENT_TOTAL_SIZE = 2 * 1024 * 1024;
export const MAX_SOURCE_IMAGE_SIZE = 20 * 1024 * 1024;
export const POST_ATTACHMENT_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export type PostAttachmentInput = {
  fileName: string;
  contentType: (typeof POST_ATTACHMENT_TYPES)[number];
  imageData: string;
};

export const isPostAttachmentType = (
  value: string,
): value is PostAttachmentInput['contentType'] =>
  POST_ATTACHMENT_TYPES.some((contentType) => contentType === value);
