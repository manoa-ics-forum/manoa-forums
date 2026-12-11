'use client';

import { useState } from 'react';
import PostComponent from '@/components/Post';
import styles from '@/app/forums/page.module.css';
import type { Post, Vote } from '@prisma/client';

type SearchablePost = {
  post: Post;
  user: {
    id: number;
    username: string;
    profileImage: string;
    flair: string;
    flairColor: string;
  } | null;
  userVotedPost: { votes: Vote[]; email: string };
  createdAt: string;
  relativeCreatedAt: string;
  attachmentCount: number;
  commentCount: number;
};

type SearchablePostListProps = {
  posts: SearchablePost[];
};

const relevanceScore = (post: Post, query: string) => {
  const title = post.title.toLowerCase();
  const content = post.content.toLowerCase();
  const category = post.category.toLowerCase();
  let score = 0;

  if (title.includes(query)) score += 100;
  if (content.includes(query)) score += 40;
  if (category.includes(query)) score += 80;

  for (const term of query.split(/\s+/)) {
    if (title.includes(term)) score += 20;
    if (content.includes(term)) score += 5;
    if (category.includes(term)) score += 12;
  }

  return score;
};

const SearchablePostList = ({ posts }: SearchablePostListProps) => {
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const sortedPosts = posts
    .map((item, index) => ({
      item,
      index,
      score: normalizedQuery ? relevanceScore(item.post, normalizedQuery) : 0,
    }))
    .filter(({ score }) => !normalizedQuery || score > 0)
    .sort((left, right) => right.score - left.score || left.index - right.index);

  return (
    <>
      <div className={styles.searchContainer}>
        <label className={styles.searchLabel} htmlFor="forum-search">
          Search forum posts
        </label>
        <div className={styles.searchInputWrapper}>
          <svg
            aria-hidden="true"
            className={styles.searchIcon}
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
            <path d="m16 16 4.2 4.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          </svg>
          <input
            className={styles.searchInput}
            id="forum-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles, content, or categories"
            type="search"
            value={query}
          />
        </div>
      </div>
      <section className={styles.postList} aria-label="Forum posts">
        {sortedPosts.map(({ item }) => (
          <PostComponent
            post={item.post}
            user={item.user}
            userVotedPost={item.userVotedPost}
            createdAt={item.createdAt}
            relativeCreatedAt={item.relativeCreatedAt}
            attachmentCount={item.attachmentCount}
            commentCount={item.commentCount}
            key={item.post.id}
          />
        ))}
      </section>
    </>
  );
};

export default SearchablePostList;
