import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import type { AccountStatus, Role } from "@/generated/prisma/client";

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  accountStatus: AccountStatus;
}

export type DalAuthResult =
  | { user: AuthenticatedUser; error?: never }
  | { user?: never; error: string };

export const getCurrentUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const session = await auth();
    const rawId = session?.user?.id;

    if (!rawId) {
      return null;
    }

    const userId = Number(rawId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        accountStatus: true,
      },
    });

    if (!user || user.accountStatus !== "ACTIVE") {
      return null;
    }

    return user;
  },
);

export async function verifySession(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    const session = await auth();
    redirect(session?.user?.id ? "/login?expired=1" : "/login");
  }

  return user;
}

export async function requireAuth(): Promise<DalAuthResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Não autorizado. Faça login novamente." };
  }

  return { user };
}

export async function requireAdmin(
  forbiddenMessage: string = "Não autorizado. Apenas administradores podem realizar esta ação.",
): Promise<DalAuthResult> {
  const authResult = await requireAuth();
  if (!authResult.user) {
    return { error: authResult.error };
  }

  if (authResult.user.role !== "ADMIN") {
    return { error: forbiddenMessage };
  }

  return authResult;
}
