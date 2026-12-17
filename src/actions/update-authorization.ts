"use server";

import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/dal";
import { revalidatePath } from "next/cache";
import { authorizationSchema, AuthorizationFormValues } from "@/lib/schemas";

export async function updateAuthorization(
  id: number,
  values: AuthorizationFormValues,
) {
  const authResult = await requireAuth();
  if (!authResult.user) {
    return { error: authResult.error };
  }

  const validatedData = authorizationSchema.safeParse(values);
  if (!validatedData.success) return { error: "Dados inválidos." };

  const validatedValues = validatedData.data;

  try {
    // 2. Busca para validar permissões
    const existingAuth = await prisma.authorization.findFirst({
      where: { id, isDeleted: false },
      select: { userId: true },
    });

    if (!existingAuth) return { error: "Autorização não encontrada." };

    const isOwner = existingAuth.userId === authResult.user.id;
    const isAdmin = authResult.user.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return {
        error:
          "Acesso negado. Apenas o criador ou Administradores podem editar.",
      };
    }

    // Atualiza os dados da autorização e recria os itens
    await prisma.authorization.update({
      where: { id },
      data: {
        origin: validatedValues.origin,
        destination: validatedValues.destination,
        responsible: validatedValues.responsible,
        motive: validatedValues.motive,
        observations: validatedValues.observations,
        authorizationStatus: "PENDING", // O status volta a ser pendente, já que a autorização foi editada
        items: {
          deleteMany: {}, // Apaga os itens antigos desta autorização
          create: validatedValues.items.map((item) => ({
            assetNumber: item.assetNumber,
            itemDescription: item.itemDescription,
            amount: item.amount,
          })),
        },
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/authorizations");
    return { success: true };
  } catch (error) {
    console.error("Erro ao atualizar autorização:", error);
    return { error: "Falha ao atualizar os dados no sistema." };
  }
}
