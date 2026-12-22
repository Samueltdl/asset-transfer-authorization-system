"use server";

import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/dal";
import { formatDateInputValue, parseAppDateToUTC } from "@/lib/date";
import { returnAuthorizationSchema } from "@/lib/schemas";
import { revalidatePath } from "next/cache";

async function validUser(id: number) {
  const authResult = await requireAuth();
  if (!authResult.user) {
    return { error: authResult.error };
  }

  try {
    const authorization = await prisma.authorization.findFirst({
      where: { id, isDeleted: false },
      select: {
        userId: true,
        authorizationStatus: true,
        createdAt: true,
      },
    });

    if (!authorization) {
      return { error: "Autorização não encontrada." };
    }

    return { success: true, authorization };
  } catch (error) {
    console.error("Erro ao validar usuário:", error);
    return { error: "Falha ao validar usuário." };
  }
}

// Função para registrar a devolução de uma autorização, atualizando seu status e data de retorno
export async function setReturn(id: number, returnDate: string) {
  // Verificar se o usuário é válido e tem permissão para registrar a devolução
  const validation = await validUser(id);
  if (validation.error || !validation.authorization) {
    return { error: validation.error ?? "Autorização não encontrada." };
  }

  if (validation.authorization.authorizationStatus !== "APPROVED") {
    return { error: "Apenas autorizações aprovadas podem ser devolvidas." };
  }

  const parsedDate = returnAuthorizationSchema.safeParse({ returnDate });
  if (!parsedDate.success) {
    return {
      error:
        parsedDate.error.issues[0]?.message ??
        "Informe uma data de devolução válida.",
    };
  }

  const normalizedReturnDate = parsedDate.data.returnDate;
  const todayDate = formatDateInputValue();
  const createdDate = formatDateInputValue(validation.authorization.createdAt);

  if (normalizedReturnDate > todayDate) {
    return {
      error: "A data da devolução não pode ser posterior à data atual.",
    };
  }

  if (normalizedReturnDate < createdDate) {
    return {
      error: "A data da devolução não pode ser anterior à data da solicitação.",
    };
  }

  try {
    const returnedAt = parseAppDateToUTC(normalizedReturnDate);

    // Registra a devolução atualizando o status e a data de retorno (em UTC)
    await prisma.authorization.update({
      where: { id },
      data: {
        authorizationStatus: "RETURNED",
        returnedAt,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/authorizations");
    return { success: true };
  } catch (error) {
    console.error("Erro ao registrar devolução:", error);
    return { error: "Falha ao registrar a devolução no sistema." };
  }
}

// Função para registrar a aprovação de uma autorização, atualizando seu status
export async function setApproved(id: number) {
  // Verificar se o usuário é válido e tem permissão para registrar a aprovação
  const validation = await validUser(id);
  if (validation?.error) {
    return { error: validation.error }; // Retorna o erro se a validação falhar
  }

  // Verificar se a autorização já foi rejeitada, pois não pode ser aprovada
  if (validation.authorization?.authorizationStatus === "REJECTED") {
    return { error: "Autorização rejeitada não pode ser aprovada." };
  }

  try {
    // Registra a aprovação apenas se o status atual for "PENDING", para evitar requisições desnecessárias ou mudanças de status indevidas
    if (validation.authorization?.authorizationStatus === "PENDING") {
      // Registra a aprovação atualizando o status
      await prisma.authorization.update({
        where: { id },
        data: {
          authorizationStatus: "APPROVED",
        },
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/authorizations");
    return { authorization: validation.authorization };
  } catch (error) {
    console.error("Erro ao registrar aprovação:", error);
    return { error: "Falha ao registrar a aprovação no sistema." };
  }
}
