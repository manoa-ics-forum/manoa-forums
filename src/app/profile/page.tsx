import Link from 'next/link';
import Image from 'next/image';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const ProfilePage = async () => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    redirect('/auth/signin');
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { username: true, email: true, profileImage: true },
  });
  if (!user) {
    notFound();
  }

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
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
                <h1 className="h3 mb-0">My Profile</h1>
                <p className="mb-0">{user.username}</p>
              </div>
            </header>
            <div className="card-body p-4">
              <dl className="row mb-0">
                <dt className="col-sm-4">Username</dt>
                <dd className="col-sm-8">{user.username}</dd>
                <dt className="col-sm-4">Email</dt>
                <dd className="col-sm-8 mb-0">{user.email}</dd>
              </dl>
            </div>
            <footer className="card-footer bg-white text-end">
              <Link className="btn btn-success" href="/account/edit-profile">
                Edit Profile
              </Link>
            </footer>
          </section>
        </div>
      </div>
    </main>
  );
};

export default ProfilePage;
