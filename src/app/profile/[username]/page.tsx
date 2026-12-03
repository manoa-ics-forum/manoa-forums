import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';

type PublicProfilePageProps = {
  params: Promise<{ username: string }>;
};

const PublicProfilePage = async ({ params }: PublicProfilePageProps) => {
  const { username } = await params;
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      username: true,
      profileImage: true,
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

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-7">
          <section className="card shadow-sm border-0">
            <header
              className="card-header d-flex align-items-center gap-3 text-white py-3"
              style={{ backgroundColor: '#075338' }}
            >
              <Image
                alt={`${user.username}'s profile picture`}
                className="rounded-circle border border-3 border-light"
                height={80}
                src={user.profileImage}
                style={{ objectFit: 'cover' }}
                unoptimized={user.profileImage.startsWith('data:')}
                width={80}
              />
              <div>
                <p className="mb-1">Public profile</p>
                <h1 className="h3 mb-0">{user.username}</h1>
              </div>
            </header>
            <div className="card-body p-4">
              <h2 className="h4">Posts</h2>
              {user.posts.length === 0 ? (
                <p className="text-muted mb-0">This user has not created any posts yet.</p>
              ) : (
                <ul className="list-group list-group-flush">
                  {user.posts.map((post) => (
                    <li
                      className="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2 px-0"
                      key={post.id}
                    >
                      <Link href={`/forums/${post.id}`}>{post.title}</Link>
                      <span className="badge text-bg-secondary">
                        {post.category} - {post.totalVotes} votes
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default PublicProfilePage;
