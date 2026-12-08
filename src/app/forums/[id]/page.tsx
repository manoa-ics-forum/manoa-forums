import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';
import { auth } from '@/lib/auth';
import UserFlair from '@/components/UserFlair';
import CommentForm from './CommentForm';
import DeleteCommentButton from './DeleteCommentButton';
import DeletePostButton from './DeletePostButton';
import VoteControls from './VoteControls';
import styles from './page.module.css';

type PostPageProps = {
  params: Promise<{ id: string }>;
};

const PostPage = async ({ params }: PostPageProps) => {
  const { id } = await params;
  const postId = Number(id);

  if (!Number.isInteger(postId) || postId < 1) {
    notFound();
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      author: {
        select: { username: true, flair: true, flairColor: true },
      },
      comments: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: {
          author: {
            select: { username: true, flair: true, flairColor: true },
          },
        },
      },
    },
  });

  if (!post) {
    notFound();
  }

  const session = await auth();
  const signedInUser = session?.user?.email
    ? await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { id: true, role: true }, // Fetch role as well for admin specific actions
      })
    : null;
  const userVote = session?.user?.email
    ? await prisma.vote.findFirst({
        where: {
          postId,
          user: { email: session.user.email },
        },
        select: { value: true },
      })
    : null;

  return (
    <main className={styles.page}>
      <article className={styles.post}>
        <Link className={styles.backLink} href="/forums">
          &larr; Back to forums
        </Link>

        <div className={styles.postMeta}>
          {post.author ? (
            <>
              <Link
                className={styles.author}
                href={`/profile/${encodeURIComponent(post.author.username)}`}
              >
                {post.author.username}
              </Link>
              <UserFlair color={post.author.flairColor} flair={post.author.flair} />
            </>
          ) : (
            <span className={styles.author}>Deleted user</span>
          )}
          <span className={`${styles.category} ${styles[post.category]}`}>
            {post.category}
          </span>
        </div>

        <h1 className={styles.title}>{post.title}</h1>

        <VoteControls
          postId={postId}
          initialVote={(userVote?.value === 1 || userVote?.value === -1) ? userVote.value : 0}
          initialVoteCount={post.totalVotes}
          signedIn={Boolean(session?.user?.email)}
        />
        {(post.authorId === signedInUser?.id || signedInUser?.role === Role.ADMIN) && (
          <div>
            <Link className={styles.backLink} href={`/forums/${postId}/edit`}>
              Edit post
            </Link>
            <DeletePostButton postId={postId} />
          </div>
        )}

        <p className={styles.content}>{post.content}</p>
      </article>

      <section className={styles.discussion} aria-labelledby="discussion-heading">
        <h2 id="discussion-heading">Discussion</h2>
        {post.comments.length === 0 ? (
          <p className={styles.emptyDiscussion}>No comments yet. Start the discussion.</p>
        ) : (
          <ol className={styles.commentList}>
            {post.comments.map((comment) => (
              <li className={styles.comment} key={comment.id}>
                <div className={styles.commentMeta}>
                  {comment.author ? (
                    <>
                      <Link
                        className={styles.commentAuthor}
                        href={`/profile/${encodeURIComponent(comment.author.username)}`}
                      >
                        {comment.author.username}
                      </Link>
                      <UserFlair
                        color={comment.author.flairColor}
                        flair={comment.author.flair}
                      />
                    </>
                  ) : (
                    <span className={styles.commentAuthor}>Deleted user</span>
                  )}
                  <time dateTime={comment.createdAt.toISOString()}>
                    {comment.createdAt.toLocaleString()}
                  </time>
                </div>
                <p className={styles.commentContent}>{comment.content}</p>
                {(comment.authorId === signedInUser?.id || signedInUser?.role === Role.ADMIN) && (
                  <DeleteCommentButton postId={postId} commentId={comment.id} />
                )}
              </li>
            ))}
          </ol>
        )}

        {session?.user?.email ? (
          <CommentForm postId={postId} />
        ) : (
          <p className={styles.signInPrompt}>
            <Link href="/auth/signin">Sign in</Link> to leave a comment.
          </p>
        )}
      </section>
    </main>
  );
};

export default PostPage;
