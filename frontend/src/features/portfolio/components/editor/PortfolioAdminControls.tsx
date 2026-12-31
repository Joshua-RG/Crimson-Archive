"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuthLock } from "@/features/auth-lock";
import { ConfirmDeleteDialog } from "@/features/cv/components/editor/ConfirmDeleteDialog";
import { ProjectEditorModal } from "@/features/portfolio/components/editor/ProjectEditorModal";
import type { ProjectItem } from "@/features/portfolio/types";
import { deleteProject } from "@/lib/api-client";

export function PortfolioAddTrigger() {
  const { isAdmin } = useAuthLock();
  const [open, setOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        <span>[ AGREGAR PROYECTO ]</span>
      </Button>
      {open ? <ProjectEditorModal open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}

export function ProjectItemControls({ project }: { project: ProjectItem }) {
  const { isAdmin, notify } = useAuthLock();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3 w-3" />
          <span>[ EDITAR ]</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteOpen(true)}>
          <Trash2 className="h-3 w-3" />
          <span>[ ELIMINAR ]</span>
        </Button>
      </div>
      {editOpen ? (
        <ProjectEditorModal open={editOpen} onOpenChange={setEditOpen} project={project} />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR PROYECTO"
        itemName={project.title.es}
        onConfirm={async () => {
          await deleteProject(project.id);
          router.refresh();
          notify("Proyecto eliminado del portfolio.");
        }}
      />
    </>
  );
}
