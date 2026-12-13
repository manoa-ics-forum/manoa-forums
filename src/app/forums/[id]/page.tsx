import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';
import { auth } from '@/lib/auth';
import UserFlair from '@/components/UserFlair';
import CommentItem from './CommentItem'; // New: Check CommentItem.tsx for why
import CommentForm from './CommentForm';
// import EditCommentForm from './EditCommentForm'; | Possibly not needed - imported in CommentItem.tsx
// import DeleteCommentButton from './DeleteCommentButton'; | Possibly not needed - imported in CommentItem.tsx 
import DeletePostButton from './DeletePostButton';
// import ReplyForm from './ReplyForm'; | Possibly not needed - imported in CommentItem.tsx 
import VoteControls from './VoteControls';
import PostImageSlideshow from './PostImageSlideshow';
import styles from './page.module.css';
import { formatPostDateTitle, formatRelativePostDate } from '@/lib/postDate';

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
        select: { username: true, profileImage: true, flair: true, flairColor: true },
      },
      comments: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: {
          author: {
            select: { username: true, profileImage: true, flair: true, flairColor: true },
          },
        },
      },
      attachments: {
        select: { id: true, fileName: true },
        orderBy: { id: 'asc' },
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

  type CommentNode = (typeof post.comments)[number] & { replies: CommentNode[] };

  const commentNodes: CommentNode[] = post.comments.map((comment) => ({
    ...comment,
    replies: [],
  }));
  const commentsById = new Map(commentNodes.map((comment) => [comment.id, comment]));
  const rootComments: CommentNode[] = [];

  for (const comment of commentNodes) {
    if (comment.parentId !== null) {
      commentsById.get(comment.parentId)?.replies.push(comment);
    } else {
      rootComments.push(comment);
    }
  }

  {/*
  const renderComment = (comment: CommentNode, depth: number = 0) => (
    <li
      className={`${styles.comment} ${depth > 0 ? styles.replyComment : ''}`}
      key={comment.id}
    >
      <div className={styles.commentMeta}>
        <Image
          alt=""
          className={styles.commentAvatar}
          height={36}
          src={comment.author?.profileImage ?? '/defaultProfiles/1.png'}
          unoptimized={comment.author?.profileImage?.startsWith('data:') ?? false}
          width={36}
        />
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
        <time
          dateTime={comment.createdAt.toISOString()}
          title={formatPostDateTitle(comment.createdAt)}
        >
          {formatRelativePostDate(comment.createdAt)}
        </time>
      </div>
      {signedInUser?.role === Role.ADMIN ? (
        <EditCommentForm
          key={`${comment.id}-${comment.content}`}
          postId={postId}
          commentId={comment.id}
          content={comment.content}
        />
      ) : (
        <p className={styles.commentContent}>{comment.content}</p>
      )}
      <div className={styles.commentActions}>
        {session?.user?.email ? (
          <ReplyForm
            postId={postId}
            commentId={comment.id}
            authorName={comment.author?.username ?? 'Deleted user'}
          />
        ) : (
          <Link className={styles.replyLink} href="/auth/signin">
            Reply
          </Link>
        )}
        {(comment.authorId === signedInUser?.id || signedInUser?.role === Role.ADMIN) && (
          <DeleteCommentButton postId={postId} commentId={comment.id} />
        )}
      </div>
      {comment.replies.length > 0 && (
        <ol className={styles.replyList}>
          {comment.replies.map((reply) => renderComment(reply, depth + 1))}
        </ol>
      )}
    </li>
  );
  */}
  // New: uses CommentItem here instead of renderComment
  // Functionality should be the same
  <ol className={styles.commentList}>
    {rootComments.map((comment) => (
      <CommentItem
        key={comment.id}
        postId={postId}
        comment={comment}
        signedInUser={signedInUser}
        session={session}
      />
    ))}
  </ol>

  return (
    <main className={styles.page}>
      <article className={styles.post}>
        <Link className={styles.backLink} href="/forums">
          &larr; Back to forums
        </Link>

        <div className={styles.postMeta}>
          <Image
            alt=""
            className={styles.authorAvatar}
            height={36}
            src={post.author?.profileImage ?? '/defaultProfiles/1.png'}
            unoptimized={post.author?.profileImage?.startsWith('data:') ?? false}
            width={36}
          />
          <div className={styles.postCreator} aria-label="Post creator">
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
          </div>
          <span className={`${styles.category} ${styles[post.category]}`}>
            {post.category}
          </span>
          <time
            className="post-timestamp"
            dateTime={post.createdAt.toISOString()}
            title={formatPostDateTitle(post.createdAt)}
          >
            {formatRelativePostDate(post.createdAt)}
          </time>
        </div>

        <h1 className={styles.title}>{post.title}</h1>

        <div className={styles.postToolbar}>
          <VoteControls
            postId={postId}
            initialVote={(userVote?.value === 1 || userVote?.value === -1) ? userVote.value : 0}
            initialVoteCount={post.totalVotes}
            signedIn={Boolean(session?.user?.email)}
          />
          {(post.authorId === signedInUser?.id || signedInUser?.role === Role.ADMIN) && (
            <div className={styles.postActions}>
              <Link className={styles.editPostButton} href={`/forums/${postId}/edit`}>
                Edit post
              </Link>
              <DeletePostButton postId={postId} />
            </div>
          )}
        </div>

        <p className={styles.content}>{post.content}</p>
        <PostImageSlideshow postId={postId} attachments={post.attachments} />
      </article>

      <section className={styles.discussion} aria-labelledby="discussion-heading">
        <h2 id="discussion-heading">
          Discussion ({post.comments.length} {post.comments.length === 1 ? 'comment' : 'comments'})
        </h2>
        {post.comments.length === 0 ? (
          <p className={styles.emptyDiscussion}>No comments yet. Start the discussion.</p>
        ) : (
          // New: Uses CommentItem instead of renderComment
          <ol className={styles.commentList}>
            {rootComments.map((comment) => (
              <CommentItem
                key={comment.id}
                postId={postId}
                comment={comment}
                signedInUser={signedInUser}
                session={session}
              />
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
