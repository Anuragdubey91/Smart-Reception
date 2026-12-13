"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  meta?: string;
}

const QUICK_PROMPTS_EN = [
  "What services and prices do you offer?",
  "Check availability for tomorrow",
  "What are your working hours?",
];

const QUICK_PROMPTS_HI = [
  "Kal appointment milegi?",
  "Services aur fees kitni hai?",
  "Opening hours kya hain?",
];

export function AIChatWidget({
  businessSlug,
  personaName,
  welcomeEn,
  welcomeHi,
  supportedLanguages,
}: {
  businessSlug: string;
  personaName: string;
  welcomeEn: string;
  welcomeHi: string;
  supportedLanguages: string[];
}) {
  const [lang, setLang] = useState<"en" | "hi">(
    supportedLanguages.includes("en") ? "en" : "hi"
  );
  const sessionTokenRef = useRef<string>("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      content: lang === "hi" ? welcomeHi : welcomeEn,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const key = `sr_session_${businessSlug}`;
    let tok = window.localStorage.getItem(key);
    if (!tok) {
      tok = crypto.randomUUID();
      window.localStorage.setItem(key, tok);
    }
    sessionTokenRef.current = tok;
  }, [businessSlug]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = crypto.randomUUID();
    }

    const userMsg: ChatMsg = {
      id: crypto.randomUUID(),
      role: "user",
      content: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessSlug,
          sessionToken: sessionTokenRef.current,
          message: clean,
          preferredLanguage: lang,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            data.reply ||
            data.error ||
            "Unable to process your request right now.",
          meta:
            data.toolsCalled?.length > 0
              ? `Verified via ${data.toolsCalled.join(", ")}`
              : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Network error while contacting the receptionist. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  const prompts = lang === "hi" ? QUICK_PROMPTS_HI : QUICK_PROMPTS_EN;

  return (
    <Card className="flex flex-col h-[560px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 bg-[var(--surface)]/70">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-white">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--foreground)]">
              {personaName} • Virtual Receptionist
            </p>
            <p className="text-[10px] text-[var(--muted)]">
              Verified business data &amp; live availability
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {supportedLanguages.includes("en") && (
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                lang === "en"
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border border-[var(--border)] text-[var(--muted)]"
              }`}
            >
              English
            </button>
          )}
          {supportedLanguages.includes("hi") && (
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                lang === "hi"
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border border-[var(--border)] text-[var(--muted)]"
              }`}
            >
              हिंदी / Hinglish
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--background)]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {m.role === "assistant" && (
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                <Bot className="h-3.5 w-3.5" />
              </div>
            )}
            <div
              className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]"
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.meta && (
                <Badge variant="secondary" className="mt-2 text-[10px]">
                  {m.meta}
                </Badge>
              )}
            </div>
            {m.role === "user" && (
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)]">
                <User className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        ))}
        {sending && (
          <div className="text-xs text-[var(--muted)] pl-8">
            {personaName} is checking verified records...
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="border-t border-[var(--border)] bg-[var(--surface)]/50 px-3 py-2 flex flex-wrap gap-1.5">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendMessage(p)}
            className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-[var(--border)] p-3 bg-[var(--background)]"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            lang === "hi"
              ? "Apna sawaal ya booking request likhein..."
              : "Ask about services, prices, or book an appointment..."
          }
          disabled={sending}
        />
        <Button type="submit" variant="accent" size="icon" disabled={sending || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}
