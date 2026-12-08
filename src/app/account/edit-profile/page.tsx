import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import DeleteAccountForm from './DeleteAccountForm';
import EditProfileForm from './EditProfileForm';

const EditProfilePage = async () => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    redirect('/auth/signin');
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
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
  if (!user) {
    notFound();
  }

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <section className="card shadow-sm border-0">
            <header
              className="card-header text-white py-3"
              style={{ backgroundColor: '#075338' }}
            >
              <h1 className="h3 mb-0">Edit Profile</h1>
            </header>
            <div className="card-body p-4">
              <EditProfileForm
                username={user.username}
                profileImage={user.profileImage}
                flair={user.flair}
                flairColor={user.flairColor}
                bio={user.bio}
                major={user.major}
                graduationYear={user.graduationYear}
                location={user.location}
                website={user.website}
              />
            </div>
            <footer className="card-footer bg-white">
              <Link href={`/profile/${encodeURIComponent(user.username)}`}>
                View public profile
              </Link>
            </footer>
          </section>
          <DeleteAccountForm />
        </div>
      </div>
    </main>
  );
};

export default EditProfilePage;
