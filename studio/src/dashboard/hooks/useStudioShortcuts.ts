import { useEffect } from "react";

type ShortcutHandlers = {
  onToggleCommandPalette: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onBack?: () => void;
};

export function useStudioShortcuts({
  onToggleCommandPalette,
  onOpenSettings,
  onToggleSidebar,
  onSave,
  onUndo,
  onRedo,
  onBack,
}: ShortcutHandlers) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const tag = (e.target as HTMLElement)?.tagName;
      if (((e.metaKey && e.key === "[") || (e.altKey && e.key === "ArrowLeft")) && onBack) {
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          onBack();
        }
      } else if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onToggleCommandPalette();
      } else if (mod && e.key === ",") {
        e.preventDefault();
        onOpenSettings();
      } else if (mod && e.key === "\\") {
        e.preventDefault();
        onToggleSidebar();
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          onRedo();
        }
      } else if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          onUndo();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggleCommandPalette, onOpenSettings, onToggleSidebar, onSave, onUndo, onRedo, onBack]);
}
