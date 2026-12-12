
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';
import { Lock } from 'react-bootstrap-icons';
import DeleteAccountForm from './DeleteAccountForm';
import EditProfileForm from './EditProfileForm';

type EditProfilePageProps = {
  searchParams: Promise<{ username?: string }>;
};

const EditProfilePage = async ({ searchParams }: EditProfilePageProps) => {
  const { username } = await searchParams;
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    redirect('/auth/signin');
  }

  const currentUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });
  if (!currentUser) {
    redirect('/auth/signin');
  }
  if (username && currentUser.role !== Role.ADMIN) {
    redirect('/not-authorized');
  }

  const targetUser = username
    ? await prisma.user.findUnique({
        where: { username },
        select: {
          id: true,
          username: true,
          profileImage: true,
          flair: true,
          flairColor: true,
          bio: true,
          major: true,
          graduationYear: true,
          location: true,
          website: true,
        },
      })
    : await prisma.user.findUnique({
        where: { id: currentUser.id },
        select: {
          id: true,
          username: true,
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

  if (!targetUser) {
    notFound();
  }

  const isOwnProfile = targetUser.id === currentUser.id;
  const profileLink = `/profile/${encodeURIComponent(targetUser.username)}`;

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <section className="card shadow-sm border-0">
            <header
              className="card-header text-white py-3"
              style={{ backgroundColor: '#075338' }}
            >
              <h1 className="h3 mb-0">{isOwnProfile ? 'Edit Profile' : `Edit ${targetUser.username}'s Profile`}</h1>
            </header>
            <div className="card-body p-4">
              <EditProfileForm
                userId={targetUser.id}
                isOwnProfile={isOwnProfile}
                username={targetUser.username}
                profileImage={targetUser.profileImage}
                flair={targetUser.flair}
                flairColor={targetUser.flairColor}
                bio={targetUser.bio}
                major={targetUser.major}
                graduationYear={targetUser.graduationYear}
                location={targetUser.location}
                website={targetUser.website}
              />
            </div>
            <footer className="card-footer bg-white">
              <Link href={profileLink}>View public profile</Link>
            </footer>
          </section>

          {isOwnProfile && (
            <section className="card shadow-sm border-0 mt-4">
              <header
                className="card-header text-white py-3"
                style={{ backgroundColor: '#075338' }}
              >
                <h2 className="h5 mb-0">Account Security</h2>
              </header>
              <div className="card-body p-4">
                <p className="text-muted">
                  Update your account password.
                </p>
                <Link
                  id="edit-profile-change-password"
                  href="/auth/change-password"
                  className="btn btn-success d-inline-flex align-items-center gap-2"
                >
                  <Lock aria-hidden="true" />
                  Change Password
                </Link>
              </div>
            </section>
          )}

          {isOwnProfile && <DeleteAccountForm />}
        </div>
      </div>
    </main>
  );
};

export default EditProfilePage;
