/*  
 *  Updated forum page 11/22/26
 *  11/22/26: For some reason, session.user.id is undefined. session.user.email is used instead. 
 *    TODO: Maybe use userId instead of email?
 */

import styles from './page.module.css';
import { prisma } from '@/lib/prisma';
import SearchablePostList from '@/components/SearchablePostList';
import { auth } from '@/lib/auth';
import { formatRelativePostDate } from '@/lib/postDate';

const ForumsPage = async () => {
  const posts = await prisma.post.findMany ({
    orderBy: [
      { totalVotes: 'desc' },
      { id: 'asc' },
    ],
    include: {
      author: {
        select: {id: true, username: true, profileImage: true, flair: true, flairColor: true},
      },
      _count: {
        select: { attachments: true, comments: true },
      },
    },
  });

  const session = await auth();
  const userEmail = session?.user.email || "";
  const signedInUser = userEmail
    ? await prisma.user.findUnique({
        where: { email: userEmail },
        select: { votes: true },
      })
    : null;

  return(
    <main className={styles.page}>
      <SearchablePostList
        posts={posts.map((post) => ({
          post,
          user: post.author,
          userVotedPost: { votes: signedInUser?.votes ?? [], email: userEmail },
          createdAt: post.createdAt.toISOString(),
          relativeCreatedAt: formatRelativePostDate(post.createdAt),
          attachmentCount: post._count.attachments,
          commentCount: post._count.comments,
        }))}
      />
    </main>
  );
};

export default ForumsPage;
