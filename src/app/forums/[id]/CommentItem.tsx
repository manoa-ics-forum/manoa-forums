import Image from "next/image";
import Link from "next/link";
import type { Session } from "next-auth";
import { Role } from "@prisma/client";
import { formatPostDateTitle, formatRelativePostDate } from '@/lib/postDate';
import DeleteCommentButton from "./DeleteCommentButton";
import ReplyForm from "./ReplyForm";
import EditCommentForm from "./EditCommentForm";
import UserFlair from "@/components/UserFlair";
import styles from './page.module.css'

// Commented out to make reversing changes easy
// The old CommentNode type wasn't working so there's a new one speciifcally for this component
/*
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
*/

type CommentNode = {
    id: number;
    content: string;
    createdAt: Date;
    authorId: number;
    parentId: number | null;
    author: {
        username: string;
        profileImage: string;
        flair: string;
        flairColor: string;
    } | null;
    replies: CommentNode[];
}

const CommentItem = ({
  postId,
  comment,
  signedInUser,
  session,
  depth = 0,
}: {
  postId: number;
  comment: CommentNode;
  signedInUser: { id: number; role: Role } | null;
  depth?: number;
  session: Session | null;
}) => {
    return (
    <li
      className={`${styles.comment} ${depth > 0 ? styles.replyComment : ''}`}
      // key={comment.id} | Not needed since the .map happens in /forums/{id}/page.tsx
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
      <p className={styles.commentContent}>{comment.content}</p>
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
      </div>
      {
        // Had to change because no more renderComment 
        // Base functionality is the same, but instead of using renderComment it uses CommentItem
        // Commented out to make reverting changes easy
      }
      {/*
      {comment.replies.length > 0 && (
              <ol className={styles.replyList}>
                {comment.replies.map((reply) => renderComment(reply, depth + 1))}
              </ol>
            )}
      */}      
      {comment.replies.length > 0 && (
        <ol className={styles.replyList}>
            {comment.replies.map((reply) => (
            <CommentItem
                key={reply.id}
                postId={postId}
                comment={reply}
                signedInUser={signedInUser}
                session={session}
                depth={depth + 1}
            />
            ))}
        </ol>
        )}
    </li>
  );
};

export default CommentItem;