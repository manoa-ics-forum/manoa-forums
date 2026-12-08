import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';
import UserFlair from '@/components/UserFlair';
import styles from './page.module.css';

type PublicProfilePageProps = {
  params: Promise<{ username: string }>;
};

const PublicProfilePage = async ({ params }: PublicProfilePageProps) => {
  const { username } = await params;
  const session = await auth();
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      email: true,
      username: true,
      profileImage: true,
      flair: true,
      flairColor: true,
      bio: true,
      major: true,
      graduationYear: true,
      location: true,
      website: true,
      posts: {
        orderBy: { id: 'desc' },
        select: {
          id: true,
          title: true,
          category: true,
          totalVotes: true,
        },
      },
    },
  });

  if (!user) {
    notFound();
  }

  const isOwnProfile = session?.user?.email === user.email;
  const isAdmin = session?.user?.role === Role.ADMIN;
  const totalVotes = user.posts.reduce((total, post) => total + post.totalVotes, 0);

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <section className={styles.profile} aria-labelledby="profile-name">
          <header className={styles.profileHeader}>
            <div className={styles.identity}>
              <Image
                alt={`${user.username}'s profile picture`}
                className={styles.avatar}
                height={104}
                src={user.profileImage}
                unoptimized={user.profileImage.startsWith('data:')}
                width={104}
              />
              <div className={styles.identityText}>
                <h1 className={styles.username} id="profile-name">{user.username}</h1>
                <UserFlair color={user.flairColor} flair={user.flair} />
                {(user.major || user.graduationYear) && (
                  <p className={styles.profileDetails}>
                    {[user.major, user.graduationYear?.toString()].filter(Boolean).join(' · ')}
                  </p>
                )}
                {user.location && <p className={styles.profileMeta}>{user.location}</p>}
              </div>
            </div>
            <div className={styles.stats} aria-label="Profile statistics">
              <div className={styles.stat}>
                <span className={styles.statValue}>{user.posts.length}</span>
                <span className={styles.statLabel}>Posts</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{totalVotes}</span>
                <span className={styles.statLabel}>Votes received</span>
              </div>
            </div>
            {(isOwnProfile || isAdmin) && (
              <Link
                className={styles.editProfile}
                href={isOwnProfile
                  ? '/account/edit-profile'
                  : `/account/edit-profile?username=${encodeURIComponent(user.username)}`}
              >
                Edit Profile
              </Link>
            )}
          </header>
          {(user.bio || user.website) && (
            <section className={styles.about} aria-label="About">
              {user.bio && <p className={styles.bio}>{user.bio}</p>}
              {user.website && (
                <a
                  className={styles.website}
                  href={user.website}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {user.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </section>
          )}
          <section className={styles.postsSection} aria-labelledby="posts-heading">
            <div className={styles.sectionHeading}>
              <h2 className={styles.sectionTitle} id="posts-heading">Posts</h2>
              <span className={styles.postCount}>
                {user.posts.length} {user.posts.length === 1 ? 'post' : 'posts'}
              </span>
            </div>
            {user.posts.length === 0 ? (
              <p className={styles.emptyState}>This user has not created any posts yet.</p>
            ) : (
              <ul className={styles.postList}>
                {user.posts.map((post) => (
                  <li className={styles.postItem} key={post.id}>
                    <Link className={styles.postLink} href={`/forums/${post.id}`}>
                      <span className={styles.postTitle}>{post.title}</span>
                      <span className={styles.postDetails}>
                        <span className={styles.category}>{post.category}</span>
                        <span className={styles.votes}>
                          {post.totalVotes} {post.totalVotes === 1 ? 'vote' : 'votes'}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </div>
    </main>
  );
};

export default PublicProfilePage;
