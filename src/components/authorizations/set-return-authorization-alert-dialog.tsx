"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Undo2Icon } from "lucide-react";
import { toast } from "sonner";
import { setReturn } from "@/actions/set-authorization-status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { formatDateInputValue } from "@/lib/date";
import {
  returnAuthorizationSchema,
  type ReturnAuthorizationFormValues,
} from "@/lib/schemas";
import { AuthorizationWithRelations } from "@/types";

function ReturnAuthorizationDialogBody({
  authorization,
  onClose,
}: {
  authorization: AuthorizationWithRelations;
  onClose: () => void;
}) {
  const [isReturning, startReturnTransition] = useTransition();

  const todayDate = formatDateInputValue();
  const createdDate = formatDateInputValue(authorization.createdAt);
  const effectiveMinDate = createdDate <= todayDate ? createdDate : todayDate;

  const form = useForm<ReturnAuthorizationFormValues>({
    resolver: zodResolver(returnAuthorizationSchema),
    defaultValues: {
      returnDate: todayDate,
    },
  });

  const onSubmit = (values: ReturnAuthorizationFormValues) => {
    if (values.returnDate > todayDate) {
      form.setError("returnDate", {
        message: "A data da devolução não pode ser posterior à data atual.",
      });
      return;
    }

    if (values.returnDate < effectiveMinDate) {
      form.setError("returnDate", {
        message:
          "A data da devolução não pode ser anterior à data da solicitação.",
      });
      return;
    }

    startReturnTransition(async () => {
      const result = await setReturn(authorization.id, values.returnDate);

      if (result.error) {
        toast.error("Erro", { description: result.error });
        return;
      }

      toast.success("Devolvido", {
        description: "A devolução foi registrada com sucesso.",
      });
      onClose();
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Undo2Icon className="h-5 w-5 text-muted-foreground" />
          Registrar devolução
        </DialogTitle>
        <DialogDescription>
          Informe a data em que o patrimônio retornou à origem.
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="returnDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Data da devolução</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    min={effectiveMinDate}
                    max={todayDate}
                    disabled={isReturning}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Preenchida por padrão com a data de hoje. Altere caso o bem
                  tenha sido devolvido em um dia anterior.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer"
              disabled={isReturning}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="cursor-pointer"
              disabled={isReturning}
            >
              {isReturning ? "Registrando..." : "Confirmar devolução"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}

export function SetReturnAuthorizationAlertDialog({
  authorization,
  open,
  onOpenChange,
}: {
  authorization: AuthorizationWithRelations;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <ReturnAuthorizationDialogBody
          authorization={authorization}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
