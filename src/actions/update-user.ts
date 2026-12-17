"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { updateUserSchema, UpdateUserFormValues } from "@/lib/schemas";
import { Prisma } from "@/generated/prisma/client";

export async function updateUser(id: number, values: UpdateUserFormValues) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Não autorizado. Faça login novamente." };
  }

  if (session?.user?.role !== "ADMIN") {
    return { error: "Não autorizado." };
  }

  const validatedData = updateUserSchema.safeParse(values);
  if (!validatedData.success) return { error: "Dados inválidos." };

  const validatedValues = validatedData.data;
  const normalizedEmail = validatedValues.email.trim().toLowerCase();

  try {
    // 2. Busca para validar existência e evitar sobrescrever e-mail em uso
    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true },
    });

    if (!existingUser) return { error: "Usuário não encontrado." };

    if (normalizedEmail !== existingUser.email) {
      const emailOwner = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (emailOwner && emailOwner.id !== id) {
        return { error: "Já existe outro usuário cadastrado com este e-mail." };
      }
    }

    const updateData: Prisma.UserUpdateInput = {
      email: normalizedEmail,
      name: validatedValues.name,
      role: validatedValues.role,
      accountStatus: validatedValues.accountStatus,
    };

    if (validatedValues.password && validatedValues.password.length > 0) {
      updateData.password = await hash(validatedValues.password, 10);
    }

    // Atualiza os dados do usuário
    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Já existe outro usuário cadastrado com este e-mail." };
    }
    console.error("Erro ao atualizar usuário:", error);
    return { error: "Falha ao atualizar os dados no sistema." };
  }
}
