"use server";

import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/dal";
import { revalidatePath } from "next/cache";
import { authorizationSchema, AuthorizationFormValues } from "@/lib/schemas";

export async function createAuthorization(data: AuthorizationFormValues) {
  const authResult = await requireAuth();
  if (!authResult.user) {
    return { error: authResult.error };
  }

  const validatedData = authorizationSchema.safeParse(data);
  if (!validatedData.success) return { error: "Dados inválidos." };

  const validatedValues = validatedData.data;
  try {
    await prisma.authorization.create({
      data: {
        origin: validatedValues.origin,
        destination: validatedValues.destination,
        responsible: validatedValues.responsible,
        motive: validatedValues.motive,
        observations: validatedValues.observations,
        userId: authResult.user.id,
        items: {
          create: validatedValues.items,
        },
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/authorizations");
    return { success: true };
  } catch (error) {
    console.error("Erro ao cadastrar:", error);
    return { error: "Falha ao salvar a autorização no banco de dados." };
  }
}
