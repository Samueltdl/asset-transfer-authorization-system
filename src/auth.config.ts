import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const { pathname } = nextUrl;

      const isProtectedRoute =
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/print-authorization");
      const isAuthEntryRoute = pathname === "/login" || pathname === "/";
      const isExpiredRedirect = nextUrl.searchParams.get("expired") === "1";

      if (isProtectedRoute) {
        return isLoggedIn; // Redirect unauthenticated users to login page
      }

      if (isAuthEntryRoute && isLoggedIn && !isExpiredRedirect) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
