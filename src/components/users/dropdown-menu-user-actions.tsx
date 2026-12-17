"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PencilIcon, Eye, CircleChevronDown } from "lucide-react";
import { UserWithRelations } from "@/types";
import { UpdateUserForm } from "./update-user-form";
import { Dialog } from "../ui/dialog";
import { UserDetailsDialog } from "./user-details-dialog";

type UserDialogType = "details" | "edit" | null;

export function DropdownMenuUserActions({
  user,
  currentUserRole,
}: {
  user: UserWithRelations;
  currentUserRole: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDialog, setActiveDialog] = useState<UserDialogType>(null);

  const openDialog = (dialog: Exclude<UserDialogType, null>) => {
    setMenuOpen(false);
    setActiveDialog(dialog);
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
            {currentUserRole === "ADMIN" && (
              <DropdownMenuItem
                className="cursor-pointer"
                onSelect={() => openDialog("edit")}
              >
                <PencilIcon />
                Editar
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <UserDetailsDialog
        user={user}
        open={activeDialog === "details"}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />

      {currentUserRole === "ADMIN" && (
        <Dialog
          open={activeDialog === "edit"}
          onOpenChange={(open) => !open && setActiveDialog(null)}
        >
          <UpdateUserForm
            user={user}
            setOpen={(open) => !open && setActiveDialog(null)}
          />
        </Dialog>
      )}
    </>
  );
}
