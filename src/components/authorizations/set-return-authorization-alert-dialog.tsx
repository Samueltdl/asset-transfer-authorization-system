import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Undo2Icon } from "lucide-react";
import { useTransition } from "react";
import { AuthorizationWithRelations } from "@/types";
import { toast } from "sonner";
import { setReturn } from "@/actions/set-authorization-status";

export function SetReturnAuthorizationAlertDialog({
  authorization,
  open,
  onOpenChange,
}: {
  authorization: AuthorizationWithRelations;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isReturning, startReturnTransition] = useTransition();

  const handleReturn = () => {
    startReturnTransition(async () => {
      const result = await setReturn(authorization.id);
      if (result.error) toast.error("Erro", { description: result.error });
      else
        toast.success("Devolvido", {
          description: "A devolução foi registada com sucesso.",
        });
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Undo2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>Registrar devolução?</AlertDialogTitle>
          <AlertDialogDescription>
            Essa ação marcará a autorização como devolvida!
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="cursor-pointer" variant="outline">
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleReturn}
            disabled={isReturning}
            className="cursor-pointer"
            variant="default"
          >
            Confirmar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
