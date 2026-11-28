"use client";
import { useEffect, useRef, useState } from "react";
import { Plus, ZoomIn, ZoomOut, Maximize2, X } from "lucide-react";
import { normalizeArabicMath } from "@/lib/arabic-math";

type MathApi = typeof import("mathjs");
type Ev = { evaluate: (s: object) => unknown };
type Fn = { id: number; src: string };
const COLORS = ["#7de2f0", "#ff8ab4", "#ffd36b", "#6ee7a1"];
let uid = 3;

export default function GraphPanel({ math }: { math: MathApi; mode?: "DEG" | "RAD" | "GRAD" }) {
  const [mode, setMode] = useState<"DEG" | "RAD">("RAD");
  const [fns, setFns] = useState<Fn[]>([{ id: 1, src: "x^2-4" }, { id: 2, src: "sin(x)" }]);
  const [view, setView] = useState({ cx: 0, cy: 0, s: 6 }); // s = half-range in x
  const [roots, setRoots] = useState<string[][]>([]);
  const [errs, setErrs] = useState<boolean[]>([]);
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  useEffect(() => {
    const c = ref.current; if (!c) return; const ctx = c.getContext("2d"); if (!ctx) return;
    const W = c.width, H = c.height; ctx.clearRect(0, 0, W, H);
    const k = mode === "DEG" ? Math.PI / 180 : mode === "GRAD" ? Math.PI / 200 : 1;
    const sc = { sin: (x: number) => Math.sin(x * k), cos: (x: number) => Math.cos(x * k), tan: (x: number) => Math.tan(x * k), ln: Math.log };
    const sx = view.s, sy = view.s * H / W;
    const X = (x: number) => (x - view.cx + sx) / (2 * sx) * W, Y = (y: number) => H / 2 - (y - view.cy) / sy * (H / 2);
    const step = (() => { const raw = sx / 3; const p = 10 ** Math.floor(Math.log10(raw)); const m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; })();
    ctx.font = "11px sans-serif"; ctx.fillStyle = "rgba(200,215,255,.7)"; ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(160,180,230,.16)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let gx = Math.ceil((view.cx - sx) / step) * step; gx <= view.cx + sx; gx += step) { ctx.moveTo(X(gx), 0); ctx.lineTo(X(gx), H); }
    for (let gy = Math.ceil((view.cy - sy) / step) * step; gy <= view.cy + sy; gy += step) { ctx.moveTo(0, Y(gy)); ctx.lineTo(W, Y(gy)); }
    ctx.stroke();
    const ax = Math.min(Math.max(X(0), 0), W), ay = Math.min(Math.max(Y(0), 0), H);
    ctx.strokeStyle = "rgba(220,230,255,.7)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.stroke();
    for (let gx = Math.ceil((view.cx - sx) / step) * step; gx <= view.cx + sx; gx += step) if (Math.abs(gx) > step / 2) ctx.fillText(String(Number(gx.toPrecision(6))), X(gx), Math.min(ay + 13, H - 3));
    ctx.textAlign = "left";
    for (let gy = Math.ceil((view.cy - sy) / step) * step; gy <= view.cy + sy; gy += step) if (Math.abs(gy) > step / 2) ctx.fillText(String(Number(gy.toPrecision(6))), Math.min(ax + 4, W - 30), Y(gy) - 3);
    const rs: string[][] = []; const es: boolean[] = [];
    fns.forEach((f, i) => {
      let code: Ev | null = null;
      try { const src = normalizeArabicMath(f.src).replace(/√/g, "sqrt"); if (!src.trim()) throw new Error("e"); if (/[;=\[\]{}'"`\\]/.test(src) || src.length > 120) throw new Error("x"); code = math.compile(src) as unknown as Ev; code.evaluate({ ...sc, x: 1 }); } catch { code = null; }
      es.push(!code && !!f.src.trim()); if (!code) { rs.push([]); return; }
      const cd = code; const ev = (x: number) => { try { return Number(cd.evaluate({ ...sc, x })); } catch { return NaN; } };
      ctx.strokeStyle = COLORS[i % COLORS.length]; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath(); let pen = false; let prev = NaN; const found: number[] = [];
      for (let px = 0; px <= W; px++) {
        const x = view.cx - sx + px / W * 2 * sx; const y = ev(x);
        if (!Number.isFinite(y) || Math.abs(y) > sy * 40) { pen = false; prev = NaN; continue; }
        if (Number.isFinite(prev) && prev * y < 0 && Math.abs(y - prev) < sy) found.push(x - (px > 0 ? sx * 2 / W * (y / (y - prev)) : 0));
        if (pen) ctx.lineTo(px, Y(y)); else { ctx.moveTo(px, Y(y)); pen = true; } prev = y;
      }
      ctx.stroke();
      ctx.fillStyle = COLORS[i % COLORS.length];
      found.slice(0, 6).forEach(r => { ctx.beginPath(); ctx.arc(X(r), Y(0), 4.5, 0, 7); ctx.fill(); });
      rs.push(found.slice(0, 6).map(r => String(Number(r.toPrecision(5)))));
    });
    setRoots(rs); setErrs(es);
  }, [fns, view, math, mode]);

  const zoom = (f: number) => setView(v => ({ ...v, s: Math.min(1e4, Math.max(0.05, v.s * f)) }));
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  return <div className="calc-panel">
    {fns.map((f, i) => <div key={f.id} className="graph-row"><span className="graph-dot" style={{ background: COLORS[i % COLORS.length] }}/><span className="small" dir="ltr">y{fns.length > 1 ? i + 1 : ""} =</span><input className="input" dir="ltr" value={f.src} aria-label={`الدالة ${i + 1}`} onChange={e => setFns(fns.map(x => x.id === f.id ? { ...x, src: e.target.value } : x))} placeholder="مثال: x^2-4"/>{fns.length > 1 && <button type="button" className="icon-button" aria-label="حذف الدالة" onClick={() => setFns(fns.filter(x => x.id !== f.id))}><X size={15}/></button>}</div>)}
    <canvas ref={ref} width={560} height={380} className="calc-canvas graph-canvas" aria-label="رسم الدوال" style={{ touchAction: "none" }}
      onPointerDown={e => { const p = pos(e); drag.current = { x: p.x, y: p.y, cx: view.cx, cy: view.cy }; (e.target as Element).setPointerCapture(e.pointerId); }}
      onPointerMove={e => { const d = drag.current; if (!d) return; const p = pos(e); const sx = view.s, sy = view.s * 380 / 560; setView(v => ({ ...v, cx: d.cx - (p.x - d.x) * 2 * sx, cy: d.cy + (p.y - d.y) * 2 * sy })); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}/>
    <div className="calc-row wrap"><button type="button" onClick={() => zoom(0.7)} aria-label="تكبير"><ZoomIn size={15}/></button><button type="button" onClick={() => zoom(1.4)} aria-label="تصغير"><ZoomOut size={15}/></button><button type="button" onClick={() => setView({ cx: 0, cy: 0, s: 6 })} aria-label="إعادة الضبط"><Maximize2 size={15}/></button><button type="button" onClick={() => setMode(m => m === "RAD" ? "DEG" : "RAD")} aria-label="وحدة الزاوية">{mode === "RAD" ? "راديان" : "درجات"}</button>{fns.length < 4 && <button type="button" onClick={() => setFns([...fns, { id: uid++, src: "" }])}><Plus size={15}/> دالة</button>}</div>
    <p className="small">اسحب الرسم بإصبعك للتحريك. النقاط الملوّنة على المحور x هي جذور الدالة.</p>
    {fns.map((f, i) => errs[i] ? <p key={f.id} className="err small">الدالة {i + 1} غير صالحة. استخدم x كمتغير.</p> : roots[i]?.length ? <p key={f.id} className="small" dir="ltr" style={{ color: COLORS[i % COLORS.length] }}>y{fns.length > 1 ? i + 1 : ""}: x ≈ {roots[i].join(" ,  ")}</p> : null)}
  </div>;
}
