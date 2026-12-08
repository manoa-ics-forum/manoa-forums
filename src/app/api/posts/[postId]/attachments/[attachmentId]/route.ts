import { prisma } from '@/lib/prisma';
import { isValidStoredImage } from '@/lib/postAttachments';

type AttachmentRouteContext = {
  params: Promise<{ postId: string; attachmentId: string }>;
};

export async function GET(_request: Request, { params }: AttachmentRouteContext) {
  const { postId: postIdValue, attachmentId: attachmentIdValue } = await params;
  const postId = Number(postIdValue);
  const attachmentId = Number(attachmentIdValue);
  if (
    !Number.isInteger(postId)
    || postId < 1
    || !Number.isInteger(attachmentId)
    || attachmentId < 1
  ) {
    return new Response('Image not found', { status: 404 });
  }

  const attachment = await prisma.postAttachment.findFirst({
    where: { id: attachmentId, postId },
    select: { contentType: true, imageData: true },
  });
  if (!attachment) {
    return new Response('Image not found', { status: 404 });
  }

  if (!isValidStoredImage(attachment.contentType, attachment.imageData)) {
    console.error(`Post attachment ${attachmentId} contains invalid image data.`);
    return new Response('Image unavailable', { status: 500 });
  }

  return new Response(new Uint8Array(Buffer.from(attachment.imageData, 'base64')), {
    headers: {
      'Cache-Control': 'public, max-age=3600',
      'Content-Type': attachment.contentType,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
