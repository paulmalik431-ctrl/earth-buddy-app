/**
 * NotificationPermissionGate — watches the mining state and pops the
 * notification permission card after the user starts mining for the
 * first time. Honors 24h snooze and never re-prompts after grant/deny.
 */
import { useEffect, useRef } from "react";
import { useMiningState } from "@/contexts/MiningContext";
import { useAuthSession } from "@/hooks/useAuthSession";
import {
  isSnoozed,
  usePermissionGate,
  wasGranted,
} from "@/hooks/usePermissionGate";
import { PermissionSheet } from "@/components/permissions/PermissionSheet";

const FIRST_MINE_KEY = "ecoapp.first_mining_prompted.v1";

export const NotificationPermissionGate = () => {
  const { userId } = useAuthSession();
  const { isMining } = useMiningState();
  const gate = usePermissionGate("notifications");
  const triggeredRef = useRef(false);

  useEffect(() => {
    if (!userId || !isMining || triggeredRef.current) return;
    if (localStorage.getItem(FIRST_MINE_KEY) === "1") return;
    if (wasGranted("notifications") || isSnoozed("notifications")) {
      try { localStorage.setItem(FIRST_MINE_KEY, "1"); } catch {}
      return;
    }
    triggeredRef.current = true;
    // Tiny delay so the user sees the mining session start before the modal
    const t = setTimeout(() => {
      try { localStorage.setItem(FIRST_MINE_KEY, "1"); } catch {}
      void gate.request();
    }, 1500);
    return () => clearTimeout(t);
  }, [userId, isMining, gate]);

  return (
    <PermissionSheet
      kind="notifications"
      open={gate.isOpen}
      status={gate.status}
      isAsking={gate.isAsking}
      onAllow={gate.allow}
      onSnooze={gate.snooze}
      onDismiss={gate.dismiss}
    />
  );
};
