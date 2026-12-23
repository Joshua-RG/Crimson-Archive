"use client";

import { Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuthLock } from "@/features/auth-lock";
import { CertificationEditorModal } from "@/features/cv/components/editor/CertificationEditorModal";
import { ConfirmDeleteDialog } from "@/features/cv/components/editor/ConfirmDeleteDialog";
import { EducationEditorModal } from "@/features/cv/components/editor/EducationEditorModal";
import { ExperienceEditorModal } from "@/features/cv/components/editor/ExperienceEditorModal";
import { InterestEditorModal } from "@/features/cv/components/editor/InterestEditorModal";
import { LanguageEditorModal } from "@/features/cv/components/editor/LanguageEditorModal";
import { ProfileEditorModal } from "@/features/cv/components/editor/ProfileEditorModal";
import { SkillEditorModal } from "@/features/cv/components/editor/SkillEditorModal";
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  InterestItem,
  LanguageItem,
  ProfileData,
  SkillItem,
} from "@/features/cv/types";
import {
  deleteCertification,
  deleteEducation,
  deleteExperience,
  deleteInterest,
  deleteLanguage,
  deleteSkill,
} from "@/lib/api-client";

export function ProfileEditTrigger({
  profile,
  label = "PERFIL Y ARCHIVOS",
}: {
  profile: ProfileData;
  label?: string;
}) {
  const { isAdmin } = useAuthLock();
  const [open, setOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span>{`[ ${label} ]`}</span>
      </Button>
      {open ? <ProfileEditorModal open={open} onOpenChange={setOpen} profile={profile} /> : null}
    </>
  );
}

export function ExperienceAddTrigger() {
  const { isAdmin } = useAuthLock();
  const [open, setOpen] = useState(false);
  if (!isAdmin) {
    return null;
  }
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        <span>[ AGREGAR ]</span>
      </Button>
      {open ? <ExperienceEditorModal open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}

export function ExperienceItemControls({ experience }: { experience: ExperienceItem }) {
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
        <ExperienceEditorModal open={editOpen} onOpenChange={setEditOpen} experience={experience} />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR EXPERIENCIA"
        itemName={experience.company}
        onConfirm={async () => {
          await deleteExperience(experience.id);
          router.refresh();
          notify("Experiencia eliminada.");
        }}
      />
    </>
  );
}

export function EducationAddTrigger() {
  const { isAdmin } = useAuthLock();
  const [open, setOpen] = useState(false);
  if (!isAdmin) {
    return null;
  }
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        <span>[ AGREGAR ]</span>
      </Button>
      {open ? <EducationEditorModal open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}

export function EducationItemControls({ education }: { education: EducationItem }) {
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
        <EducationEditorModal open={editOpen} onOpenChange={setEditOpen} education={education} />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR EDUCACIÓN"
        itemName={education.institution}
        onConfirm={async () => {
          await deleteEducation(education.id);
          router.refresh();
          notify("Registro de educación eliminado.");
        }}
      />
    </>
  );
}

export function CertificationAddTrigger() {
  const { isAdmin } = useAuthLock();
  const [open, setOpen] = useState(false);
  if (!isAdmin) {
    return null;
  }
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        <span>[ AGREGAR ]</span>
      </Button>
      {open ? <CertificationEditorModal open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}

export function CertificationItemControls({ certification }: { certification: CertificationItem }) {
  const { isAdmin, notify } = useAuthLock();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-border-subtle pt-2.5">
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
        <CertificationEditorModal
          open={editOpen}
          onOpenChange={setEditOpen}
          certification={certification}
        />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR CERTIFICACIÓN"
        itemName={certification.name.es}
        onConfirm={async () => {
          await deleteCertification(certification.id);
          router.refresh();
          notify("Certificación eliminada.");
        }}
      />
    </>
  );
}

export function SkillsAndLanguagesAddTriggers() {
  const { isAdmin } = useAuthLock();
  const [skillOpen, setSkillOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setSkillOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          <span>[ HABILIDAD ]</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setLangOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          <span>[ IDIOMA ]</span>
        </Button>
      </div>
      {skillOpen ? <SkillEditorModal open={skillOpen} onOpenChange={setSkillOpen} /> : null}
      {langOpen ? <LanguageEditorModal open={langOpen} onOpenChange={setLangOpen} /> : null}
    </>
  );
}

export function SkillItemControls({ skill }: { skill: SkillItem }) {
  const { isAdmin, notify } = useAuthLock();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <span className="ml-1 inline-flex items-center gap-1 border-l border-border-subtle pl-1">
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          aria-label={`Editar ${skill.name}`}
          className="text-ink-muted transition-colors hover:text-crimson cursor-pointer"
        >
          <Pencil className="h-2.5 w-2.5" />
        </button>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          aria-label={`Eliminar ${skill.name}`}
          className="text-ink-muted transition-colors hover:text-crimson cursor-pointer"
        >
          <Trash2 className="h-2.5 w-2.5" />
        </button>
      </span>
      {editOpen ? (
        <SkillEditorModal open={editOpen} onOpenChange={setEditOpen} skill={skill} />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR HABILIDAD"
        itemName={skill.name}
        onConfirm={async () => {
          await deleteSkill(skill.id);
          router.refresh();
          notify("Habilidad eliminada.");
        }}
      />
    </>
  );
}

export function LanguageItemControls({ language }: { language: LanguageItem }) {
  const { isAdmin, notify } = useAuthLock();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          aria-label={`Editar ${language.name.es}`}
          className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] text-ink-muted transition-colors hover:bg-surface hover:text-crimson cursor-pointer"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          aria-label={`Eliminar ${language.name.es}`}
          className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] text-ink-muted transition-colors hover:bg-surface hover:text-crimson cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      {editOpen ? (
        <LanguageEditorModal open={editOpen} onOpenChange={setEditOpen} language={language} />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR IDIOMA"
        itemName={language.name.es}
        onConfirm={async () => {
          await deleteLanguage(language.id);
          router.refresh();
          notify("Idioma eliminado.");
        }}
      />
    </>
  );
}

export function InterestAddTrigger() {
  const { isAdmin } = useAuthLock();
  const [open, setOpen] = useState(false);
  if (!isAdmin) {
    return null;
  }
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" />
        <span>[ AGREGAR ]</span>
      </Button>
      {open ? <InterestEditorModal open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}

export function InterestItemControls({ interest }: { interest: InterestItem }) {
  const { isAdmin, notify } = useAuthLock();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-border-subtle pt-2.5">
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
        <InterestEditorModal open={editOpen} onOpenChange={setEditOpen} interest={interest} />
      ) : null}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="ELIMINAR INTERÉS"
        itemName={interest.title.es}
        onConfirm={async () => {
          await deleteInterest(interest.id);
          router.refresh();
          notify("Interés eliminado.");
        }}
      />
    </>
  );
}
