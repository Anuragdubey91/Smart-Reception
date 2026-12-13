import { Suspense } from "react";
import { requireDashboardContext } from "@/lib/dashboard/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

async function Inner() {
  const { configured, ctx, db } = await requireDashboardContext();
  if (!configured || !ctx?.business || !db) return null;

  const { data: convs } = await db
    .from("conversations")
    .select("*, messages(id, role, content, provider, tool_payload, created_at)")
    .eq("business_id", ctx.business.id)
    .order("last_message_at", { ascending: false })
    .limit(30);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">AI Conversations</h1>
        <p className="text-xs text-[var(--muted)]">
          Inspect live customer chats in Hindi and English alongside backend tools executed.
        </p>
      </div>

      {!convs || convs.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-xs text-[var(--muted)]">
            No AI receptionist conversations recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {convs.map((c) => {
            const msgs = ((c.messages as {
              id: string;
              role: string;
              content: string;
              provider: string | null;
              tool_payload: { toolsCalled?: string[] } | null;
              created_at: string;
            }[]) ?? []).sort(
              (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );

            return (
              <Card key={c.id}>
                <CardHeader className="flex-row items-center justify-between py-3">
                  <div>
                    <CardTitle className="text-xs font-mono">
                      Session {c.session_token.slice(0, 12)}
                    </CardTitle>
                    <p className="text-[11px] text-[var(--muted)]">
                      Last active: {new Date(c.last_message_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="secondary">{c.channel}</Badge>
                    <Badge variant="accent">{c.detected_language.toUpperCase()}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 max-h-72 overflow-y-auto">
                  {msgs.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-md border p-2.5 text-xs ${
                        m.role === "USER"
                          ? "border-[var(--border)] bg-[var(--surface)]"
                          : "border-blue-200 bg-[var(--accent-soft)]/50 dark:border-blue-900"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] text-[var(--muted)] mb-1">
                        <span className="font-semibold">{m.role}</span>
                        <span>
                          {m.provider && m.provider !== "NONE" ? `${m.provider} • ` : ""}
                          {m.tool_payload?.toolsCalled?.length
                            ? `Tools: ${m.tool_payload.toolsCalled.join(", ")}`
                            : ""}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ConversationsPage() {
  return <Suspense fallback={<div className="text-xs text-[var(--muted)]">Loading conversations...</div>}><Inner /></Suspense>;
}
