"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type GuessResponse = {
  guess?: string;
  error?: string;
};

const COLORS = ["#1f1b16", "#ee5c2a", "#2b7a78", "#f0a202", "#3d5a80"];

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(8);
  const [guess, setGuess] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const palette = useMemo(() => COLORS, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, rect.width, rect.height);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const getPos = (event: PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  };

  const startDraw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getPos(event.nativeEvent);
  };

  const endDraw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.releasePointerCapture(event.pointerId);
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const point = getPos(event.nativeEvent);
    const last = lastPointRef.current ?? point;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPointRef.current = point;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, rect.width, rect.height);
    setGuess("");
    setStatus("");
  };

  const handleGuess = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setLoading(true);
    setStatus("AI 正在观察你的画...");
    setGuess("");

    try {
      const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      const res = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: dataUrl })
      });
      const payload = (await res.json()) as GuessResponse;
      if (!res.ok) {
        throw new Error(payload.error || "AI 猜测失败");
      }
      setGuess(payload.guess || "AI 没有给出答案");
      setStatus("完成！");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "请求失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main>
      <div className="app">
        <header className="header">
          <h1>你画我猜 · AI 版</h1>
          <p>
            在左侧画布随手涂鸦，点击“让 AI 猜”即可得到一句简短的猜测。
          </p>
        </header>

        <section className="stage">
          <div className="canvas-card">
            <div className="toolbar">
              <span>颜色</span>
              {palette.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  className="color-swatch"
                  style={{ background: swatch, outline: color === swatch ? "2px solid var(--accent)" : "none" }}
                  onClick={() => setColor(swatch)}
                  aria-label={`颜色 ${swatch}`}
                />
              ))}

              <label>
                粗细
                <input
                  type="range"
                  min={2}
                  max={24}
                  value={size}
                  onChange={(event) => setSize(Number(event.target.value))}
                />
              </label>
            </div>

            <div className="canvas-wrapper" ref={containerRef}>
              <canvas
                ref={canvasRef}
                onPointerDown={startDraw}
                onPointerMove={draw}
                onPointerUp={endDraw}
                onPointerLeave={endDraw}
              />
            </div>

            <div className="actions">
              <button type="button" className="secondary" onClick={clearCanvas}>
                清空画布
              </button>
              <button type="button" className="accent" onClick={handleGuess} disabled={loading}>
                {loading ? "猜测中…" : "让 AI 猜"}
              </button>
            </div>
          </div>

          <aside className="panel">
            <h2>AI 猜测</h2>
            <div className="hint">提示：画得越清晰，AI 猜中概率越高。</div>
            <div className="guess-box">
              <span className="label">结果</span>
              <span className="value">{guess || "等待你的作品…"}</span>
              {status && <span className="status">{status}</span>}
            </div>
            <div className="footer">后台将画面发送给阿里千问模型进行解析。</div>
          </aside>
        </section>
      </div>
    </main>
  );
}
