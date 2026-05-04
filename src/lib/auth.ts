import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import type { Role } from "./permissions";

/**
 * NextAuth yapılandırması.
 *
 * Session stratejisi: JWT. Kullanıcı bilgileri (companyId, role vs.) JWT
 * payload'ında taşınır; her istekte DB okuması yok.
 *
 * JWT ↔ session akışı:
 *   1. Kullanıcı login olur    → authorize() User döndürür
 *   2. jwt callback'i çalışır  → custom alanları token'a yazarız
 *   3. session callback'i      → token'dan session.user'a aktarır
 *
 * Custom alanların TypeScript tipleri `src/types/index.ts`'de declare edilmiş.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Şifre", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });
        if (!user) return null;

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        // Schema'da companyId nullable; ama UI tüm flow'larda dolu varsayar.
        // Şirketsiz kullanıcı DB'de tutuluyorsa login'i reddediyoruz ki downstream
        // kod her yerde `companyId` string beklesin.
        if (!user.companyId) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          companyName: user.companyName,
          companyId: user.companyId,
          role: user.role as Role,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    // Login anında user → token (ilk sefer dolu gelir, refresh'lerde user yok).
    async jwt({ token, user }) {
      if (user) {
        token.companyName = user.companyName;
        token.companyId = user.companyId;
        token.role = user.role;
      }
      return token;
    },
    // Her getServerSession/useSession çağrısında token → session.user.
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.companyName = token.companyName ?? "";
        session.user.companyId = token.companyId ?? "";
        session.user.role = (token.role ?? "OWNER") as Role;
      }
      return session;
    },
  },
};
