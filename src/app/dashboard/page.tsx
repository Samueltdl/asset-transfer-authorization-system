import { SummaryCards } from "@/components/dashboard/summary-cards";
import { verifySession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await verifySession();

  return (
    <div className="flex flex-col space-y-6 px-6 pb-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral do controle de patrimônios e autorizações.
        </p>
      </div>

      <SummaryCards />
    </div>
  );
}
