"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Eye,
  CircleChevronDown,
  PrinterIcon,
  PencilIcon,
  Undo2Icon,
  TrashIcon,
} from "lucide-react";
import { AuthorizationWithRelations } from "@/types";
import { AuthorizationDetailsDialog } from "./authorization-details-dialog";
import { setApproved } from "@/actions/set-authorization-status";
import { UpdateAuthorizationForm } from "./update-authorization-form";
import { DeleteAuthorizationAlertDialog } from "./delete-authorization-alert-dialog";
import { SetReturnAuthorizationAlertDialog } from "./set-return-authorization-alert-dialog";

type AuthorizationDialogType = "details" | "return" | "edit" | "delete" | null;

export function DropdownMenuAuthorizationActions({
  authorization,
  currentUserId,
  currentUserRole,
}: {
  authorization: AuthorizationWithRelations;
  currentUserId: number;
  currentUserRole: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDialog, setActiveDialog] =
    useState<AuthorizationDialogType>(null);
  const [isPrinting, startPrintTransition] = useTransition();

  const canModify =
    currentUserRole === "ADMIN" || authorization.userId === currentUserId;

  const openDialog = (dialog: Exclude<AuthorizationDialogType, null>) => {
    setMenuOpen(false);
    setActiveDialog(dialog);
  };

  const handlePrint = () => {
    setMenuOpen(false);
    startPrintTransition(async () => {
      if (authorization.authorizationStatus === "PENDING") {
        const result = await setApproved(authorization.id);
        if (result.error) {
          toast.error("Erro ao aprovar autorização.");
        } else {
          // Redireciona para a página de impressão
          window.open(`/print-authorization/${authorization.id}`, "_blank");
          toast.success("Autorização aprovada e pronta para impressão!");
        }
      } else {
        // Redireciona para a página de impressão
        window.open(`/print-authorization/${authorization.id}`, "_blank");
      }
    });
  };

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="cursor-pointer">
            <CircleChevronDown className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuItem
              className="cursor-pointer"
              onSelect={() => openDialog("details")}
            >
              <Eye />
              Ver Detalhes
            </DropdownMenuItem>
            {authorization.authorizationStatus !== "REJECTED" && (
              <DropdownMenuItem
                className="cursor-pointer"
                onSelect={handlePrint}
                disabled={isPrinting}
              >
                <PrinterIcon />
                Imprimir Termo
              </DropdownMenuItem>
            )}
            {authorization.authorizationStatus === "APPROVED" && (
              <DropdownMenuItem
                className="cursor-pointer"
                onSelect={() => openDialog("return")}
              >
                <Undo2Icon />
                Registrar Devolução
              </DropdownMenuItem>
            )}
            {canModify && (
              <DropdownMenuItem
                className="cursor-pointer"
                onSelect={() => openDialog("edit")}
              >
                <PencilIcon />
                Editar
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          {canModify && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  className="cursor-pointer"
                  onSelect={() => openDialog("delete")}
                >
                  <TrashIcon />
                  Deletar
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AuthorizationDetailsDialog
        authorization={authorization}
        open={activeDialog === "details"}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />

      {authorization.authorizationStatus === "APPROVED" && (
        <SetReturnAuthorizationAlertDialog
          authorization={authorization}
          open={activeDialog === "return"}
          onOpenChange={(open) => !open && setActiveDialog(null)}
        />
      )}

      {canModify && (
        <UpdateAuthorizationForm
          authorization={authorization}
          open={activeDialog === "edit"}
          onOpenChange={(open) => !open && setActiveDialog(null)}
        />
      )}

      {canModify && (
        <DeleteAuthorizationAlertDialog
          authorization={authorization}
          open={activeDialog === "delete"}
          onOpenChange={(open) => !open && setActiveDialog(null)}
        />
      )}
    </>
  );
}
