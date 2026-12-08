import Link from 'next/link';
import Image from 'next/image';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import UserFlair from '@/components/UserFlair';

const ProfilePage = async () => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    redirect('/auth/signin');
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      username: true,
      email: true,
      profileImage: true,
      flair: true,
      flairColor: true,
      bio: true,
      major: true,
      graduationYear: true,
      location: true,
      website: true,
    },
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
                {user.flair && (
                  <>
                    <dt className="col-sm-4">User flair</dt>
                    <dd className="col-sm-8">
                      <UserFlair color={user.flairColor} flair={user.flair} />
                    </dd>
                  </>
                )}
                <dt className="col-sm-4">Email</dt>
                <dd className="col-sm-8">{user.email}</dd>
                {user.bio && (
                  <>
                    <dt className="col-sm-4">Bio</dt>
                    <dd className="col-sm-8 text-break">{user.bio}</dd>
                  </>
                )}
                {user.major && (
                  <>
                    <dt className="col-sm-4">Major</dt>
                    <dd className="col-sm-8">{user.major}</dd>
                  </>
                )}
                {user.graduationYear && (
                  <>
                    <dt className="col-sm-4">Graduation year</dt>
                    <dd className="col-sm-8">{user.graduationYear}</dd>
                  </>
                )}
                {user.location && (
                  <>
                    <dt className="col-sm-4">Location</dt>
                    <dd className="col-sm-8">{user.location}</dd>
                  </>
                )}
                {user.website && (
                  <>
                    <dt className="col-sm-4">Website</dt>
                    <dd className="col-sm-8 mb-0 text-break">
                      <a href={user.website} rel="noopener noreferrer" target="_blank">
                        {user.website}
                      </a>
                    </dd>
                  </>
                )}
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
