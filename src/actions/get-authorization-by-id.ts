import "server-only";

import prisma from "@/lib/prisma";
import { verifySession } from "@/lib/dal";

export const getAuthorizationById = async (id: number) => {
  await verifySession();

  try {
    const authorization = await prisma.authorization.findFirst({
      where: { id, isDeleted: false },
      include: {
        items: true,
        user: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!authorization) {
      return null;
    }

    return authorization;
  } catch (error) {
    console.error("Erro ao buscar autorização:", error);
    return null;
  }
};
