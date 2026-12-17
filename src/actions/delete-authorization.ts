"use server";

import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/dal";
import { revalidatePath } from "next/cache";

export async function deleteAuthorization(id: number) {
  const authResult = await requireAuth();
  if (!authResult.user) {
    return { error: authResult.error };
  }

  try {
    const authorization = await prisma.authorization.findFirst({
      where: { id, isDeleted: false },
      select: { userId: true },
    });

    if (!authorization) {
      return { error: "Autorização não encontrada." };
    }

    // Verificar se o usuário logado é o proprietário da autorização ou um admin
    if (
      authorization.userId !== authResult.user.id &&
      authResult.user.role !== "ADMIN"
    ) {
      return { error: "Não autorizado." };
    }

    await prisma.authorization.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    // Atualiza a tabela para a linha sumir da tela
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/authorizations");
    return { success: true };
  } catch (error) {
    console.error("Erro ao deletar autorização:", error);
    return { error: "Falha ao excluir a autorização." };
  }
}
