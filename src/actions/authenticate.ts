"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { headers } from "next/headers";

export type AuthState =
  | {
      message: string;
      timestamp: number;
    }
  | undefined;

async function getSafeRedirectPath(
  rawRedirect: FormDataEntryValue | null,
): Promise<string> {
  if (typeof rawRedirect !== "string") {
    return "/dashboard";
  }

  const trimmed = rawRedirect.trim();
  if (!trimmed) {
    return "/dashboard";
  }

  let candidatePath: string | null = null;

  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("\\")
  ) {
    candidatePath = trimmed;
  } else {
    try {
      const parsedUrl = new URL(trimmed);
      const requestHeaders = await headers();
      const currentHost =
        requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");

      if (currentHost && parsedUrl.host === currentHost) {
        candidatePath = `${parsedUrl.pathname}${parsedUrl.search}`;
      }
    } catch {
      return "/dashboard";
    }
  }

  if (
    !candidatePath ||
    !candidatePath.startsWith("/") ||
    candidatePath.startsWith("//") ||
    candidatePath.includes("\\") ||
    candidatePath === "/login" ||
    candidatePath.startsWith("/login?")
  ) {
    return "/dashboard";
  }

  return candidatePath;
}

export async function authenticate(prevState: AuthState, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const redirectTo = await getSafeRedirectPath(formData.get("redirectTo"));

  if (!email || !password) {
    return {
      message: "Informe seu e-mail e senha.",
      timestamp: Date.now(),
    };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return {
            message: "E-mail ou senha incorretos.",
            timestamp: Date.now(),
          };
        case "CallbackRouteError":
          return {
            message: "Erro na verificação das credenciais.",
            timestamp: Date.now(),
          };
        default:
          return {
            message: "Ocorreu um erro ao tentar entrar.",
            timestamp: Date.now(),
          };
      }
    }
    throw error;
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
