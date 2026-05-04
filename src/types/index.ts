import "next-auth";
import type { Role } from "@/lib/permissions";

/**
 * NextAuth modül genişletmesi.
 *
 * `User`         = CredentialsProvider.authorize() dönüşü. JWT callback'inde
 *                  burayı okuyoruz, bu yüzden custom alanların tipli olması şart.
 * `Session.user` = Client tarafında `useSession()` ile okunan nesne.
 * `JWT`          = session ile user arasındaki köprü.
 *
 * Tek bir yerde tutuyoruz ki `as any` cast'i lazım olmasın.
 */
declare module "next-auth" {
  interface User {
    id: string;
    email: string;
    name: string;
    companyName: string;
    companyId: string;
    role: Role;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      companyName: string;
      companyId: string;
      role: Role;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    companyName?: string;
    companyId?: string;
    role?: Role;
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}
