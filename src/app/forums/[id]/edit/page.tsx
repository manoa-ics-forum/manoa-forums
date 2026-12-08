import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Role } from '@prisma/client';
import EditPostForm from './EditPostForm';

type EditPostPageProps = { params: Promise<{ id: string }> };

const EditPostPage = async ({ params }: EditPostPageProps) => {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId < 1) notFound();

  const session = await auth();
  if (!session?.user?.email) redirect('/auth/signin');

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      title: true,
      content: true,
      category: true,
      authorId: true,
      attachments: {
        select: { id: true, fileName: true, contentType: true, imageData: true },
        orderBy: { id: 'asc' },
      },
    },
  });
  if (!post) notFound();

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, role: true },
  });
  if (!user) notFound();

  const canEdit = post.authorId === user.id || user.role === Role.ADMIN;
  if (!canEdit) notFound();

  return <EditPostForm post={post}/>;
};

export default EditPostPage;