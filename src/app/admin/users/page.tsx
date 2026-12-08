import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Role } from '@prisma/client';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import PromoteUserButton from './PromoteUserButton';

const AdminUsersPage = async () => {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    redirect('/auth/signin');
  }

  const currentUser = await prisma.user.findUnique({
    where: { email },
    select: { role: true },
  });
  if (currentUser?.role !== Role.ADMIN) {
    redirect('/not-authorized');
  }

  const users = await prisma.user.findMany({
    orderBy: { username: 'asc' },
    select: { id: true, username: true, email: true, role: true },
  });

  return (
    <main className="container py-5">
      <h1 className="mb-4">Manage users</h1>
      <p>Admins can edit user profiles and grant admin access.</p>
      <div className="table-responsive">
        <table className="table table-striped align-middle">
          <thead>
            <tr>
              <th scope="col">Username</th>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.username}</td>
                <td>{user.email}</td>
                <td>{user.role === Role.ADMIN ? 'Admin' : 'User'}</td>
                <td className="d-flex flex-wrap gap-2">
                  <Link
                    className="btn btn-outline-primary btn-sm"
                    href={`/account/edit-profile?username=${encodeURIComponent(user.username)}`}
                  >
                    Edit profile
                  </Link>
                  {user.role === Role.USER && <PromoteUserButton userId={user.id} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
};

export default AdminUsersPage;
