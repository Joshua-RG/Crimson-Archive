"use client";

import { Navbar } from "@/components/hud";
import { useAuthLock } from "@/features/auth-lock/AuthLockContext";

export function AppNavbar() {
  const { isAdmin, openUnlockModal, lock } = useAuthLock();

  function handleLockToggle() {
    if (isAdmin) {
      void lock();
    } else {
      openUnlockModal();
    }
  }

  return <Navbar isAdmin={isAdmin} onLockClick={handleLockToggle} />;
}
