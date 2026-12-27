import { getServerSession, type NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { prisma } from '@/lib/prisma';
import { ADMINS, hasRole, TEAM } from '@/lib/roles';
import { IS_ADMIN_ONLY, IS_SHOP_ONLY } from '@/lib/site';
import bcrypt from 'bcrypt';

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
  },
  providers: [
    // Google makes an account for anyone, so the admin website does not have it.
    ...(!IS_ADMIN_ONLY && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'admin@raagaartspace.com' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Please enter an email and password');
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        });

        if (!user) {
          throw new Error('No user found with this email');
        }

        if (!user.password) {
          throw new Error(
            IS_ADMIN_ONLY
              ? 'This account has no password yet. Choose "Forgot password?" to make one.'
              : 'Please log in using your Google account'
          );
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.password);

        if (!isPasswordValid) {
          throw new Error('Incorrect password');
        }

        if (IS_ADMIN_ONLY && !hasRole(user.role, TEAM)) {
          throw new Error('This account cannot open the admin');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        if (!user.email) return false;

        const existing = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
        });

        if (!existing) {
          await prisma.user.create({
            data: {
              email: user.email.toLowerCase(),
              name: user.name || 'Google User',
              role: 'USER',
              password: '',
            },
          });
        }
      }
      return true;
    },
    async jwt({ token }) {
      if (token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email.toLowerCase() },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.id = dbUser.id;
        } else {
          token.role = 'USER';
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
  pages: {
    signIn: IS_ADMIN_ONLY ? '/admin/login' : '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * The session of someone with one of these roles, or null for everyone else.
 * A website that is only the shop has no work for the team, so there it is always null.
 */
export async function getSessionOf(roles: readonly string[]) {
  if (IS_SHOP_ONLY) return null;
  const session = await getServerSession(authOptions);
  return hasRole(session?.user?.role, roles) ? session : null;
}

/** The signed-in admin's session, or null for everyone else. */
export const getAdminSession = () => getSessionOf(ADMINS);
