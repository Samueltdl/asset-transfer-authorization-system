import { verifySession } from "@/lib/dal";
import { redirect } from "next/navigation";

export default async function RootPage() {
  await verifySession();
  redirect("/dashboard");
}
