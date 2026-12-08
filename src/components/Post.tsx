'use client';
import styles from '@/app/forums/page.module.css';
import Image from 'next/image';
import Link from 'next/link';
import UserFlair from '@/components/UserFlair';
import { Post, Vote } from '@prisma/client';
import { useState } from 'react';
import { votePost } from '@/lib/dbActions';
import { formatPostDateTitle } from '@/lib/postDate';

const categoryIcons: Record<Post['category'], string> = {
    campus: '/campusTag.png',
    classes: '/classTag.png',
    events: '/eventTag.png',
    financial: '/financialTag.png',
    important: '/importantTag.png',
    other: '/otherTag.png',
    resources: '/resourcesTag.png',
    sports: '/sportsTag.png',
};

type PostComponentProps = {
    post: Post;
    user: {id: number, username: string, profileImage: string, flair: string, flairColor: string} | null;
    userVotedPost: {votes: Vote[], email: string};
    createdAt: string;
    relativeCreatedAt: string;
    attachmentCount: number;
    commentCount: number;
};

const PostComponent = ({post, user, userVotedPost, createdAt, relativeCreatedAt, attachmentCount, commentCount}: PostComponentProps) => {
    const [voteTotal, setPostValue] = useState(post.totalVotes);
    const [userVote, setuserVote] = useState<-1 | 0 | 1>(
        (userVotedPost?.votes.find(votedPost => votedPost.postId === post.id)?.value ?? 0) as -1 | 0 | 1
    );

    const setVote = (voteVal: -1 | 1) => {
        const nextVote = userVote === voteVal ? 0 : voteVal;
        const changeInVote = nextVote - userVote;

        setuserVote(nextVote);
        setPostValue(current => current + changeInVote);
        void votePost(post.id, voteVal).catch(() => {
            setPostValue(post.totalVotes);
            setuserVote(
                (userVotedPost?.votes.find(votedPost => votedPost.postId === post.id)?.value ?? 0) as -1 | 0 | 1
            );
        });
    };

    return (
    <article
        className={styles.post}>
        <Image
        className={styles.categoryIcon}
        src={categoryIcons[post.category]}
        alt=""
        width={120}
        height={120}
        />
        <div className={styles.postContent}>
            <Link
                aria-label={`Read post: ${post.title}`}
                className={styles.postSummary}
                href={`/forums/${post.id}`}
            >
            <span className={styles.postMeta}>
                <Image
                    alt=""
                    className={styles.authorAvatar}
                    height={32}
                    src={user?.profileImage ?? '/defaultProfiles/1.png'}
                    unoptimized={user?.profileImage?.startsWith('data:') ?? false}
                    width={32}
                />
                {user ? (
                    <>
                        <Link
                            className={styles.author}
                            href={`/profile/${encodeURIComponent(user.username)}`}
                        >
                            {user.username}
                        </Link>
                        <UserFlair color={user.flairColor} flair={user.flair} />
                    </>
                ) : (
                    <span className={styles.author}>Deleted user</span>
                )}
                <span className={`${styles.category} ${styles[post.category]}`}>
                    {post.category}
                </span>
                <time
                    className="post-timestamp"
                    dateTime={createdAt}
                    title={formatPostDateTitle(new Date(createdAt))}
                >
                    {relativeCreatedAt}
                </time>
            </span>
            <span className={styles.title}>{post.title}</span>
            <span className={styles.excerpt}>{post.content}</span>
            {attachmentCount > 0 && (
                <span className={styles.attachmentIndicator}>
                    {attachmentCount} {attachmentCount === 1 ? 'image' : 'images'} attached
                </span>
            )}
            <span className={styles.commentCount}>
                {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
            </span>
        </Link>
        <div className={styles.votes}>
            <button
            aria-label="Upvote"
            className={styles.voteButton}
            onClick={() => setVote(1)}
            type="button"
            >
            <svg
                aria-hidden="true"
                className={`${styles.voteArrow} ${(userVote === 1) ? styles.filled : ''}`}
                viewBox="0 0 24 24"
            >
                <path d="M12 3 3.5 11h5v10h7V11h5L12 3Z" />
            </svg>
            </button>
            <span className={styles.voteCount}>
                {voteTotal}
            </span>
            <button
            aria-label="Downvote"
            className={styles.voteButton}
            onClick={() => setVote(-1)}
            type="button"
            >
            <svg
                aria-hidden="true"
                className={`${styles.voteArrow} ${styles.downArrow} ${(userVote === -1) ? styles.filled : ''}`}
                viewBox="0 0 24 24"
            >
                <path d="M12 3 3.5 11h5v10h7V11h5L12 3Z" />
            </svg>
            </button>
        </div>
        </div>
    </article>
    );
}

export default PostComponent;   
