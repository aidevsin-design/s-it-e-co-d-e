"use client";

import { useEffect, useState } from "react";
import { fetchModels, type ModelInfo } from "@/lib/models/registry";

export default function AiPage() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selected, setSelected] = useState("");
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchModels().then((m) => {
      setModels(m);
      if (m.length) setSelected(m[0].id);
    });
  }, []);

  async function send() {
    if (!input.trim() || !selected) return;
    setLoading(true);
    setReply("");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: selected, messages: [{ role: "user", content: input }] }),
      });
      const data = await res.json();
      setReply(data?.choices?.[0]?.message?.content || data?.error || "no response");
    } catch (e) {
      setReply(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 24 }}>
      <h1>AI Chat</h1>
      {!models.length && (
        <div className="notice-banner">
          <strong>مدل هوش مصنوعی هنوز متصل نیست.</strong>
          برای اتصال، یک API کلید در متغیر محیطی تنظیم کنید. در این مرحله از پیش‌نمایش فقط
          رابط کاربری قابل مشاهده است و بدون پاسخ واقعی.
        </div>
      )}
      <select value={selected} onChange={(e) => setSelected(e.target.value)} style={{ width: "100%", marginBottom: 12 }}>
        {models.map((m) => (
          <option key={m.id} value={m.id}>{m.name} ({m.type})</option>
        ))}
      </select>
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} style={{ width: "100%", marginBottom: 12 }} />
      <button onClick={send} disabled={loading}>{loading ? "..." : "Send"}</button>
      {reply && <pre style={{ marginTop: 16, whiteSpace: "pre-wrap" }}>{reply}</pre>}
    </main>
  );
}
