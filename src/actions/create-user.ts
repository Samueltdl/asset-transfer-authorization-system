"use server";

import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { hash } from "bcryptjs";
import { createUserSchema, CreateUserFormValues } from "@/lib/schemas";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";

export async function createUser(data: CreateUserFormValues) {
  const authResult = await requireAdmin(
    "Não autorizado. Apenas administradores podem cadastrar novos usuários.",
  );
  if (authResult.error) {
    return { error: authResult.error };
  }

  // Validar os dados do formulário
  const validatedData = createUserSchema.safeParse(data);
  if (!validatedData.success) {
    return { error: "Dados inválidos. Verifique os campos e tente novamente." };
  }

  const validatedValues = validatedData.data;
  const normalizedEmail = validatedValues.email.trim().toLowerCase();

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      return { error: "Já existe um usuário cadastrado com este e-mail." };
    }

    // Hash da senha antes de salvar no banco
    const hashedPassword = await hash(validatedValues.password, 10);

    await prisma.user.create({
      data: {
        name: validatedValues.name,
        email: normalizedEmail,
        password: hashedPassword,
        role: validatedValues.role || "USER", // Admin pode escolher se cria outro admin ou user
      },
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Já existe um usuário cadastrado com este e-mail." };
    }
    console.error("Erro ao cadastrar usuário:", error);
    return { error: "Erro ao cadastrar usuário." };
  }
}
