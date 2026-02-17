/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";

type MatchProduct = {
  name: string;
  price: number;
  stock: number;
  category?: string;
  brand?: string;
};

type ApiResult = {
  transcript?: string;
  answer?: string;
  matches?: MatchProduct[];
  error?: string;
};

const EXAMPLE_TIPS = [
  "เมาส์ Logitech",
  "SSD ราคาไม่เกิน 2000",
  "คีย์บอร์ด Razer",
  "จอมอนิเตอร์",
  "แท็บเล็ต Apple",
  "การ์ดจอ RTX",
];

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState("พร้อมรับคำสั่ง");
  const [statusType, setStatusType] = useState<"idle" | "listening" | "done">(
    "idle",
  );
  const [result, setResult] = useState<ApiResult>({});
  const [isLoading, setIsLoading] = useState(false);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus("เบราว์เซอร์ไม่รองรับ (แนะนำ Chrome)");
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = "th-TH";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsListening(true);
      setStatus("กำลังฟัง... พูดได้เลยครับ");
      setStatusType("listening");
    };

    rec.onend = () => {
      setIsListening(false);
      if (!isLoading) {
        setStatus("หยุดฟังแล้ว");
        setStatusType("idle");
      }
    };

    rec.onerror = (e: any) => {
      setIsListening(false);
      setStatus(`เกิดข้อผิดพลาด: ${e?.error || "unknown"}`);
      setStatusType("idle");
      setResult({ error: e?.error || "speech error" });
    };

    rec.onresult = async (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setStatus("กำลังค้นหาสินค้า...");
      setStatusType("listening");
      setResult({ transcript });
      setIsLoading(true);

      try {
        const resp = await fetch("/api/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: transcript }),
        });

        const data: ApiResult = await resp.json();
        setResult(data);
        setStatus(data.error ? "เกิดข้อผิดพลาด" : "ค้นหาเสร็จสิ้น");
        setStatusType(data.error ? "idle" : "done");
      } catch {
        setStatus("เชื่อมต่อ Server ไม่ได้");
        setStatusType("idle");
        setResult({ error: "Network Error" });
      } finally {
        setIsLoading(false);
      }
    };

    recognitionRef.current = rec;
  }, []);

  function start() {
    setResult({});
    try {
      recognitionRef.current?.start();
    } catch {
      /* start ซ้ำเร็วเกิน */
    }
  }

  function stop() {
    recognitionRef.current?.stop();
  }

  // แยกข้อมูลจาก answer ถ้ามี matches
  const hasMatches = result.matches && result.matches.length > 0;

  return (
    <>
      {/* Background mesh gradient */}
      <div className="bg-mesh" />

      <main className="relative z-10 min-h-screen flex flex-col items-center px-4 py-12">
        {/* Header */}
        <header className="text-center mb-10 slide-up">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full text-xs font-medium bg-[rgba(99,102,241,0.1)] border border-[rgba(99,102,241,0.2)] text-[#a78bfa]">
            <span>🎙️</span>
            <span>Voice-Powered Search</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-white via-[#c7d2fe] to-[#a78bfa] bg-clip-text text-transparent">
            IT Shop Voice Assistant
          </h1>
          <p className="mt-3 text-sm text-[#64748b] max-w-md mx-auto">
            กดปุ่มไมค์แล้วพูดชื่อสินค้า ยี่ห้อ หรือประเภทที่ต้องการ
          </p>
        </header>

        {/* Mic Section */}
        <section className="flex flex-col items-center gap-6 mb-8 fade-in">
          <div className="relative flex items-center justify-center">
            {/* Pulse rings — show only when listening */}
            {isListening && (
              <>
                <div className="mic-pulse" />
                <div className="mic-pulse" />
                <div className="mic-pulse" />
              </>
            )}
            <button
              id="mic-button"
              className={`mic-btn ${isListening ? "listening" : ""}`}
              onClick={isListening ? stop : start}
              aria-label={isListening ? "หยุดฟัง" : "เริ่มพูด"}
            >
              {isListening ? (
                /* Stop icon */
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              ) : (
                /* Mic icon */
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" x2="12" y1="19" y2="22" />
                </svg>
              )}
            </button>
          </div>

          {/* Status badge */}
          <div className={`status-badge ${statusType}`}>
            <span className={`status-dot ${statusType}`} />
            {status}
          </div>
        </section>

        {/* Example tips */}
        <div className="flex flex-wrap justify-center gap-2 mb-10 max-w-lg fade-in">
          {EXAMPLE_TIPS.map((tip) => (
            <span key={tip} className="tip-chip">
              &quot;{tip}&quot;
            </span>
          ))}
        </div>

        {/* Results Section */}
        <div className="w-full max-w-xl space-y-4">
          {/* Transcript Card */}
          {result.transcript !== undefined && (
            <div className="glass-card p-5 slide-up">
              <div className="result-label">
                <span className="icon">💬</span>
                <span>ข้อความที่ถอดเสียง</span>
              </div>
              <p className="result-text highlight">
                {result.transcript || (
                  <span className="text-[#64748b] italic">ไม่พบข้อความ...</span>
                )}
              </p>
            </div>
          )}

          {/* Answer Card */}
          {result.answer && (
            <div className="glass-card p-5 slide-up">
              <div className="result-label">
                <span className="icon">🤖</span>
                <span>คำตอบจากระบบ</span>
              </div>

              {/* If we have structured matches, show them as nice cards */}
              {hasMatches ? (
                <div className="space-y-2">
                  <p className="text-sm text-[#94a3b8] mb-3">
                    พบสินค้าที่ตรงกัน {result.matches!.length} รายการ
                  </p>
                  {result.matches!.map((item, i) => (
                    <div
                      key={i}
                      className="product-item fade-in"
                      style={{ animationDelay: `${i * 0.08}s` }}
                    >
                      <div>
                        <div className="product-name">{item.name}</div>
                        <div className="product-stock">
                          {item.brand && (
                            <span className="text-[#818cf8] mr-2">
                              {item.brand}
                            </span>
                          )}
                          เหลือ {item.stock} ชิ้น
                        </div>
                      </div>
                      <div className="product-price">
                        ฿{item.price?.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="result-text">{result.answer}</p>
              )}
            </div>
          )}

          {/* Error Card */}
          {result.error && (
            <div className="glass-card p-5 slide-up border-[rgba(239,68,68,0.2)]">
              <div className="result-label">
                <span className="icon">⚠️</span>
                <span>Error</span>
              </div>
              <p className="text-sm text-[#fca5a5]">{result.error}</p>
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="glass-card p-5 flex items-center justify-center gap-3 fade-in">
              <div className="w-5 h-5 border-2 border-[rgba(99,102,241,0.3)] border-t-[#6366f1] rounded-full animate-spin" />
              <span className="text-sm text-[#94a3b8]">
                กำลังค้นหาสินค้า...
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="mt-auto pt-12 pb-4 text-center">
          <p className="text-xs text-[#334155]">
            IT Shop Voice Assistant · Powered by Web Speech API + n8n
          </p>
        </footer>
      </main>
    </>
  );
}
