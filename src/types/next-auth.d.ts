import type { DefaultSession } from "next-auth";
declare module "next-auth" {
  interface Session {
    user: { id: string; role: "member" | "admin" } & DefaultSession["user"];
  }
  interface User {
    role?: "member" | "admin";
    sessionVersion?: number;
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    role?: "member" | "admin";
    sessionVersion?: number;
  }
}
