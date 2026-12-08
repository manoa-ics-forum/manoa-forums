
import NextAuth, { type DefaultSession } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { prisma } from './prisma';
import bcrypt from 'bcrypt';

const getSessionImage = (image: unknown) =>
  typeof image === 'string' && !image.startsWith('data:')
    ? image
    : undefined;

declare module 'next-auth' {
  interface Session {
    user: {
      role?: string;
    } & DefaultSession['user'];
  }
}

// Export v5 handlers and helpers
export const { auth, signIn, signOut, handlers } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email or Username', type: 'text', placeholder: 'john@foo.com or JohnDober' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (
          !credentials ||
          typeof credentials.email !== 'string' ||
          typeof credentials.password !== 'string'
        ) {
          return null;
        }

        const identifier = credentials.email.trim();
        if (!identifier) return null;

        const user = await prisma.user.findUnique({
          where: { email: identifier.toLowerCase() },
        }) ?? await prisma.user.findUnique({
          where: { username: identifier },
        });
        if (!user || typeof user.password !== 'string') return null;
        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;
        // Return user object for session
        return {
          id: user.id.toString(),
          email: user.email,
          name: user.username,
          image: getSessionImage(user.profileImage),
          role: user.role,
        };
      },
    }),
  ],
  pages: {
    signIn: '/auth/signin',
    signOut: '/auth/signout',
  },
  callbacks: {
    session({ session, token }) {
      return {
        ...session,
        user: {
          ...session.user,
          name: token.name ?? session.user.name,
          image:
            getSessionImage(token.picture)
            ?? getSessionImage(session.user.image)
            ?? '/defaultProfiles/1.png',
          role: (token as { role?: string }).role,
        },
      };
    },
    async jwt({ token, user, trigger }) {
      // user is type: { id?: string; email?: string; name?: string; role?: string }
      if (typeof token.picture === 'string' && token.picture.startsWith('data:')) {
        delete token.picture;
      }
      if (user && typeof (user as { role?: string }).role === 'string') {
        token.role = (user as { role?: string }).role;
      }
      if (user && typeof user.name === 'string') {
        token.name = user.name;
      }
      if (user && typeof user.image === 'string') {
        token.picture = getSessionImage(user.image) ?? '/defaultProfiles/1.png';
      }
      if (token.email && (trigger === 'update' || token.name === token.email || !token.picture)) {
        const userRecord = await prisma.user.findUnique({
          where: { email: token.email },
          select: { username: true, profileImage: true },
        });
        if (userRecord) {
          token.name = userRecord.username;
          token.picture =
            getSessionImage(userRecord.profileImage)
            ?? '/defaultProfiles/1.png';
        }
      }
      return token;
    },
  },
});
