"use client";

import { useEffect, useRef, useState } from "react";

type Message = { role: "user" | "bot"; text: string; time: string };

const SUGGESTIONS = ["What is acne?", "What causes asthma?", "What are the symptoms of anemia?", "How is bronchitis treated?"];
const MAX_LEN = 1000;

const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [quota, setQuota] = useState<{ limit: number; remaining: number; resetAt: number } | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const exhausted = quota?.remaining === 0;

  useEffect(() => {
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((q) => q && setQuota(q))
      .catch(() => {});
  }, []);

  function updateQuota(res: Response) {
    const limit = Number(res.headers.get("X-RateLimit-Limit"));
    const remaining = Number(res.headers.get("X-RateLimit-Remaining"));
    const reset = Number(res.headers.get("X-RateLimit-Reset"));
    if (limit && !Number.isNaN(remaining)) setQuota({ limit, remaining, resetAt: reset * 1000 });
  }

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy || exhausted) return;
    setInput("");
    setBusy(true);
    // Earlier finished turns, sent so follow-up questions have context.
    const history = messages
      .filter((m) => m.text)
      .slice(-6)
      .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }));
    setMessages((m) => [...m, { role: "user", text: question, time: now() }, { role: "bot", text: "", time: now() }]);

    const setBot = (fn: (t: string) => string) =>
      setMessages((m) => [...m.slice(0, -1), { ...m[m.length - 1], text: fn(m[m.length - 1].text) }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history }),
      });
      updateQuota(res);
      if (!res.ok || !res.body) {
        const msg = await res.text().catch(() => "");
        setBot(() => msg || "Sorry, something went wrong. Please try again.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setBot((t) => t + chunk);
      }
    } catch {
      setBot(() => "Network error. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="chat" className="chat" aria-label="Chat with MediBot">
      <div className="chat-head">
        <span className="avatar bot" aria-hidden="true">✚</span>
        <div>
          <p className="chat-title">MediBot</p>
          <p className="chat-sub"><span className="dot" aria-hidden="true" /> Online · Ask me anything</p>
        </div>
      </div>

      <div ref={logRef} className="chat-log" role="log" aria-live="polite" aria-busy={busy}>
        {messages.length === 0 ? (
          <div className="empty">
            <p>Try one of these questions:</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="chip" disabled={exhausted} onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              <span className={`avatar ${m.role}`} aria-hidden="true">{m.role === "bot" ? "✚" : "You"}</span>
              <div className="bubble">
                <span className="sr-only">{m.role === "bot" ? "MediBot said:" : "You said:"}</span>
                {m.text || <span className="typing" aria-label="MediBot is typing"><i /><i /><i /></span>}
                <time className="msg-time">{m.time}</time>
              </div>
            </div>
          ))
        )}
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <label htmlFor="msg" className="sr-only">Your health question</label>
        <input
          id="msg"
          name="msg"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={exhausted ? "Message limit reached" : "Type your health question…"}
          disabled={exhausted}
          autoComplete="off"
          maxLength={MAX_LEN}
          required
        />
        <button type="submit" disabled={busy || exhausted || !input.trim()} aria-label="Send">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>
        </button>
      </form>
      {quota && (
        <p className={`quota${exhausted ? " out" : ""}`} aria-live="polite">
          {exhausted
            ? `You've used all ${quota.limit} messages. Try again after ${new Date(quota.resetAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}.`
            : `${quota.remaining} of ${quota.limit} messages left`}
        </p>
      )}
    </section>
  );
}
