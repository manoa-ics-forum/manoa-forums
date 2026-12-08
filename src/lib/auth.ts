
import NextAuth, { type DefaultSession } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { prisma } from './prisma';
import bcrypt from 'bcrypt';

const sessionImage = (image: string) =>
  image.startsWith('data:') ? '/defaultProfiles/1.png' : image;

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
          image: sessionImage(user.profileImage),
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
          image: token.picture ?? session.user.image,
          role: (token as { role?: string }).role,
        },
      };
    },
    async jwt({ token, user, trigger }) {
      // user is type: { id?: string; email?: string; name?: string; role?: string }
      if (user && typeof (user as { role?: string }).role === 'string') {
        token.role = (user as { role?: string }).role;
      }
      if (user && typeof user.image === 'string') {
        token.picture = sessionImage(user.image);
      }
      if (token.email && (trigger === 'update' || token.name === token.email || !token.picture)) {
        const userRecord = await prisma.user.findUnique({
          where: { email: token.email },
          select: { username: true, profileImage: true },
        });
        if (userRecord) {
          token.name = userRecord.username;
          token.picture = sessionImage(userRecord.profileImage);
        }
      }
      return token;
    },
  },
});
