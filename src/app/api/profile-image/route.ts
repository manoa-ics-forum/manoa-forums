import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return new Response('Unauthorized', { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { profileImage: true },
  });
  if (!user) {
    return new Response('User not found', { status: 404 });
  }

  if (/^\/defaultProfiles\/(?:[1-6]|john|admin)\.png$/.test(user.profileImage)) {
    return Response.redirect(new URL(user.profileImage, request.url));
  }

  const image = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/]+=*)$/i.exec(
    user.profileImage,
  );
  if (!image) {
    console.error('Stored profile image has an unsupported format.');
    return new Response('Profile image unavailable', { status: 500 });
  }

  return new Response(new Uint8Array(Buffer.from(image[2], 'base64')), {
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': image[1],
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
