import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { notificationService } from "@/services/notificationService";
import {
  clearPushLogs,
  getLastPushInitError,
  getPushDiagnosticsSnapshot,
  getRecentPushLogs,
} from "@/services/oneSignalCore";

function maskId(id?: string | null): string {
  if (!id) return "—";
  if (id.length < 10) return "***";
  return `${id.slice(0, 4)}...${id.slice(-4)}`;
}

export const PushDiagnosticsCard = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<{ playerId?: string; pushToken?: string } | null>(null);

  const snapshot = useMemo(() => getPushDiagnosticsSnapshot(), [refreshKey]);
  const lastError = useMemo(() => getLastPushInitError(), [refreshKey]);
  const recentLogs = useMemo(() => getRecentPushLogs(30), [refreshKey]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const info = await notificationService.getSubscriptionInfo();
      setSubscriptionInfo(info);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      toast.error("Failed to refresh push status");
      console.error("[PushDiagnostics] refresh failed", e);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const copy = async () => {
    try {
      const payload = {
        snapshot,
        subscriptionInfo: subscriptionInfo
          ? { playerId: maskId(subscriptionInfo.playerId), hasPushToken: !!subscriptionInfo.pushToken }
          : null,
        lastError,
        recentLogs,
      };
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      toast.success("Diagnostics copied");
    } catch {
      toast.error("Copy failed (clipboard not available)");
    }
  };

  const resetAndReregister = async () => {
    try {
      notificationService.resetInitState();
      toast.message("Push state reset. Re-registering…");

      setIsRefreshing(true);
      const ok = await notificationService.initializeOneSignal();
      setIsRefreshing(false);

      if (ok) toast.success("Re-registration triggered");
      else toast.error("Re-registration did not complete (see diagnostics)");

      await refresh();
    } catch (e) {
      setIsRefreshing(false);
      toast.error("Reset failed");
      console.error("[PushDiagnostics] reset failed", e);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3 text-lg">
          <span>Push Diagnostics</span>
          <Badge variant={snapshot.isInWrapperApp ? "default" : "secondary"}>
            {snapshot.isInWrapperApp ? "Wrapper" : "Web"}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {snapshot.isEmulatorOrAppetize && (
          <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
            Emulator/Appetize detected — push tokens often fail here. Validate on a real Android phone.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border bg-background p-3">
            <div className="text-xs text-muted-foreground">Init state</div>
            <div className="mt-1 font-medium">{snapshot.initState}</div>
          </div>
          <div className="rounded-lg border bg-background p-3">
            <div className="text-xs text-muted-foreground">Cooldown</div>
            <div className="mt-1 font-medium">
              {snapshot.cooldownRemainingMinutes > 0
                ? `${snapshot.cooldownRemainingMinutes} min`
                : "—"}
            </div>
          </div>
          <div className="rounded-lg border bg-background p-3">
            <div className="text-xs text-muted-foreground">OneSignal ID</div>
            <div className="mt-1 font-medium">
              {maskId(subscriptionInfo?.playerId ?? snapshot.cachedPlayerId)}
            </div>
          </div>
          <div className="rounded-lg border bg-background p-3">
            <div className="text-xs text-muted-foreground">Has push token</div>
            <div className="mt-1 font-medium">{subscriptionInfo?.pushToken ? "Yes" : "No"}</div>
          </div>
        </div>

        <Separator />

        <div className="space-y-2 text-sm">
          <div className="font-medium">Bridge</div>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <div>median: {snapshot.bridge.hasMedian ? "✓" : "✗"}</div>
            <div>onesignal: {snapshot.bridge.hasOneSignal ? "✓" : "✗"}</div>
            <div>register(): {snapshot.bridge.hasRegister ? "✓" : "✗"}</div>
            <div>onesignalInfo(): {snapshot.bridge.hasInfo ? "✓" : "✗"}</div>
          </div>
        </div>

        {lastError && (
          <div className="rounded-lg border bg-muted/20 p-3 text-sm">
            <div className="text-xs text-muted-foreground">Last init error</div>
            <div className="mt-1 font-medium">{lastError.code}</div>
            <div className="mt-1 text-muted-foreground">{lastError.message}</div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={refresh} disabled={isRefreshing}>
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </Button>
          <Button variant="outline" onClick={copy}>
            Copy
          </Button>
          <Button variant="destructive" onClick={resetAndReregister} disabled={isRefreshing}>
            Reset notifications
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              clearPushLogs();
              setRefreshKey((k) => k + 1);
              toast.message("Push logs cleared");
            }}
          >
            Clear logs
          </Button>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-medium">Recent push logs</div>
          <div className="max-h-40 overflow-auto rounded-lg border bg-background p-2 text-xs text-muted-foreground">
            {recentLogs.length === 0 ? (
              <div>No logs yet.</div>
            ) : (
              <div className="space-y-1">
                {recentLogs
                  .slice()
                  .reverse()
                  .map((l) => (
                    <div key={l.at} className="whitespace-pre-wrap">
                      <span className="opacity-70">{new Date(l.at).toLocaleTimeString()} </span>
                      <span>{l.message}</span>
                      {l.data ? <span className="opacity-70"> — {l.data}</span> : null}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Note: the “call setAppId(appId)” warning is native-side. If bridge is present but OneSignal still logs that warning,
          the wrapper SDK/plugin must apply the App ID before WebView loads.
        </p>
      </CardContent>
    </Card>
  );
};
