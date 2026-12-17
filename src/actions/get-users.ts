import "server-only";

import prisma from "@/lib/prisma";
import { verifySession } from "@/lib/dal";

// -------------------------- TODO -------------------------- //
// Adicionar paginação com número de itens por página e número da página
// Adicionar variável para que o usuário escolha a ordenação (asc ou desc)
// Adicionar filtro por nome ou email
export const getUsers = async () => {
  await verifySession();

  try {
    const users = await prisma.user.findMany({
      omit: {
        password: true,
      },
      include: {
        authorizations: {
          where: {
            isDeleted: false,
          },
          select: {
            id: true, // Apenas para mostrar o número de autorizações, não precisa de mais detalhes aqui
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!users) {
      return [];
    }

    return users;
  } catch (error) {
    console.error("Erro ao buscar usuários:", error);
    return [];
  }
};
