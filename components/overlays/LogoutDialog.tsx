"use client";

import { LogOut } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { pick } from "@/lib/utils";

export function LogoutDialog() {
  const { config, lang, t, closeLogout, logout } = useStore();
  const copy = config.profile.logout;

  return (
    <Dialog onClose={closeLogout} labelledBy="logout-dialog-title" className="s-confirm-modal">
      <div className="s-confirm-icon s-confirm-icon--danger" aria-hidden="true">
        <LogOut size={24} strokeWidth={1.9} />
      </div>
      <h2 id="logout-dialog-title" className="s-confirm-title">
        {pick(copy.confirmTitle, lang)}
      </h2>
      <p className="s-confirm-text">{pick(copy.confirmText, lang)}</p>
      <div className="s-confirm-actions">
        <button type="button" className="s-btn s-btn--ghost" onClick={closeLogout}>
          {t("common.cancel")}
        </button>
        <button type="button" className="s-btn s-btn--danger" onClick={logout}>
          <LogOut size={17} aria-hidden="true" />
          {pick(copy.label, lang)}
        </button>
      </div>
    </Dialog>
  );
}
