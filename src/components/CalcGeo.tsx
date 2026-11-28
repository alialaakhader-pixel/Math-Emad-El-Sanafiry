"use client";
import { useState } from "react";
import { normalizeArabicMath } from "@/lib/arabic-math";

type F = { k: string; l: string };
type Shape = { id: string; name: string; dim: 2 | 3; fields: F[]; draw: (c: string) => React.ReactNode; calc: (v: Record<string, number>) => { l: string; f: string; r: number }[] };
const PI = Math.PI;
const stroke = { strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const lab = (x: number, y: number, t: string) => <text x={x} y={y} fill="#e9eeff" fontSize="14" textAnchor="middle" fontFamily="sans-serif">{t}</text>;

const SHAPES: Shape[] = [
  { id: "circle", name: "دائرة", dim: 2, fields: [{ k: "r", l: "نق" }], draw: c => <><circle cx="120" cy="80" r="58" fill={c + "55"} stroke={c} {...stroke}/><line x1="120" y1="80" x2="178" y2="80" stroke="#fff" strokeWidth="2"/>{lab(150, 72, "نق")}</>,
    calc: v => [{ l: "المساحة", f: "π × نق²", r: PI * v.r ** 2 }, { l: "المحيط", f: "2 × π × نق", r: 2 * PI * v.r }] },
  { id: "rect", name: "مستطيل", dim: 2, fields: [{ k: "a", l: "الطول" }, { k: "b", l: "العرض" }], draw: c => <><rect x="40" y="35" width="160" height="90" fill={c + "55"} stroke={c} {...stroke}/>{lab(120, 150, "الطول")}{lab(222, 85, "عرض")}</>,
    calc: v => [{ l: "المساحة", f: "الطول × العرض", r: v.a * v.b }, { l: "المحيط", f: "2 × (الطول + العرض)", r: 2 * (v.a + v.b) }, { l: "القطر", f: "√(ط² + ع²)", r: Math.hypot(v.a, v.b) }] },
  { id: "square", name: "مربع", dim: 2, fields: [{ k: "a", l: "الضلع" }], draw: c => <><rect x="70" y="20" width="110" height="110" fill={c + "55"} stroke={c} {...stroke}/>{lab(125, 150, "ل")}</>,
    calc: v => [{ l: "المساحة", f: "ل²", r: v.a ** 2 }, { l: "المحيط", f: "4 × ل", r: 4 * v.a }, { l: "القطر", f: "ل × √2", r: v.a * Math.SQRT2 }] },
  { id: "tri", name: "مثلث (قاعدة وارتفاع)", dim: 2, fields: [{ k: "b", l: "القاعدة" }, { k: "h", l: "الارتفاع" }], draw: c => <><polygon points="40,130 200,130 110,25" fill={c + "55"} stroke={c} {...stroke}/><line x1="110" y1="25" x2="110" y2="130" stroke="#fff" strokeDasharray="5 4" strokeWidth="2"/>{lab(120, 150, "القاعدة")}{lab(132, 85, "ع")}</>,
    calc: v => [{ l: "المساحة", f: "½ × القاعدة × الارتفاع", r: 0.5 * v.b * v.h }] },
  { id: "tri3", name: "مثلث (3 أضلاع - هيرون)", dim: 2, fields: [{ k: "a", l: "الضلع أ" }, { k: "b", l: "الضلع ب" }, { k: "c", l: "الضلع ج" }], draw: c => <><polygon points="35,130 205,130 150,30" fill={c + "55"} stroke={c} {...stroke}/>{lab(120, 150, "أ")}{lab(188, 75, "ب")}{lab(80, 75, "ج")}</>,
    calc: v => { const s = (v.a + v.b + v.c) / 2; const A = Math.sqrt(s * (s - v.a) * (s - v.b) * (s - v.c)); return [{ l: "المحيط", f: "أ + ب + ج", r: 2 * s }, { l: "المساحة", f: "√(ن(ن−أ)(ن−ب)(ن−ج))", r: A }]; } },
  { id: "trap", name: "شبه منحرف", dim: 2, fields: [{ k: "a", l: "القاعدة 1" }, { k: "b", l: "القاعدة 2" }, { k: "h", l: "الارتفاع" }], draw: c => <><polygon points="70,30 170,30 215,130 25,130" fill={c + "55"} stroke={c} {...stroke}/>{lab(120, 22, "ق١")}{lab(120, 150, "ق٢")}</>,
    calc: v => [{ l: "المساحة", f: "½ × (ق١ + ق٢) × ع", r: 0.5 * (v.a + v.b) * v.h }] },
  { id: "para", name: "متوازي أضلاع", dim: 2, fields: [{ k: "b", l: "القاعدة" }, { k: "h", l: "الارتفاع" }], draw: c => <><polygon points="70,30 215,30 170,130 25,130" fill={c + "55"} stroke={c} {...stroke}/>{lab(100, 150, "القاعدة")}</>,
    calc: v => [{ l: "المساحة", f: "القاعدة × الارتفاع", r: v.b * v.h }] },
  { id: "sector", name: "قطاع دائري", dim: 2, fields: [{ k: "r", l: "نق" }, { k: "t", l: "الزاوية °" }], draw: c => <><path d="M120 85 L190 85 A70 70 0 0 0 150 22 Z" fill={c + "55"} stroke={c} {...stroke}/>{lab(150, 70, "θ")}</>,
    calc: v => [{ l: "طول القوس", f: "θ/360 × 2π نق", r: v.t / 360 * 2 * PI * v.r }, { l: "مساحة القطاع", f: "θ/360 × π نق²", r: v.t / 360 * PI * v.r ** 2 }] },
  { id: "cube", name: "مكعب", dim: 3, fields: [{ k: "a", l: "الحرف" }], draw: c => <><polygon points="60,50 150,50 150,135 60,135" fill={c + "66"} stroke={c} {...stroke}/><polygon points="60,50 100,22 190,22 150,50" fill={c + "99"} stroke={c} {...stroke}/><polygon points="150,50 190,22 190,105 150,135" fill={c + "44"} stroke={c} {...stroke}/>{lab(105, 155, "ل")}</>,
    calc: v => [{ l: "الحجم", f: "ل³", r: v.a ** 3 }, { l: "المساحة الكلية", f: "6 × ل²", r: 6 * v.a ** 2 }, { l: "قطر المكعب", f: "ل × √3", r: v.a * Math.sqrt(3) }] },
  { id: "box", name: "متوازي مستطيلات", dim: 3, fields: [{ k: "a", l: "الطول" }, { k: "b", l: "العرض" }, { k: "h", l: "الارتفاع" }], draw: c => <><polygon points="40,60 160,60 160,135 40,135" fill={c + "66"} stroke={c} {...stroke}/><polygon points="40,60 80,30 200,30 160,60" fill={c + "99"} stroke={c} {...stroke}/><polygon points="160,60 200,30 200,105 160,135" fill={c + "44"} stroke={c} {...stroke}/>{lab(100, 155, "الطول")}</>,
    calc: v => [{ l: "الحجم", f: "ط × ع × ارتفاع", r: v.a * v.b * v.h }, { l: "المساحة الكلية", f: "2(ط ع + ط ر + ع ر)", r: 2 * (v.a * v.b + v.a * v.h + v.b * v.h) }, { l: "القطر", f: "√(ط²+ع²+ر²)", r: Math.sqrt(v.a ** 2 + v.b ** 2 + v.h ** 2) }] },
  { id: "cyl", name: "أسطوانة", dim: 3, fields: [{ k: "r", l: "نق" }, { k: "h", l: "الارتفاع" }], draw: c => <><path d="M60 40 v85 a60 18 0 0 0 120 0 v-85" fill={c + "66"} stroke={c} {...stroke}/><ellipse cx="120" cy="40" rx="60" ry="18" fill={c + "99"} stroke={c} {...stroke}/>{lab(120, 160, "نق")}</>,
    calc: v => [{ l: "الحجم", f: "π × نق² × ع", r: PI * v.r ** 2 * v.h }, { l: "المساحة الجانبية", f: "2π × نق × ع", r: 2 * PI * v.r * v.h }, { l: "المساحة الكلية", f: "2π نق (نق + ع)", r: 2 * PI * v.r * (v.r + v.h) }] },
  { id: "cone", name: "مخروط", dim: 3, fields: [{ k: "r", l: "نق" }, { k: "h", l: "الارتفاع" }], draw: c => <><path d="M120 20 L180 120 A60 18 0 0 1 60 120 Z" fill={c + "66"} stroke={c} {...stroke}/><ellipse cx="120" cy="120" rx="60" ry="18" fill={c + "99"} stroke={c} {...stroke}/>{lab(120, 160, "نق")}</>,
    calc: v => { const l = Math.hypot(v.r, v.h); return [{ l: "الحجم", f: "⅓ × π × نق² × ع", r: PI * v.r ** 2 * v.h / 3 }, { l: "الراسم", f: "√(نق² + ع²)", r: l }, { l: "المساحة الجانبية", f: "π × نق × ل", r: PI * v.r * l }, { l: "المساحة الكلية", f: "π نق (نق + ل)", r: PI * v.r * (v.r + l) }]; } },
  { id: "sphere", name: "كرة", dim: 3, fields: [{ k: "r", l: "نق" }], draw: c => <><circle cx="120" cy="80" r="62" fill={c + "66"} stroke={c} {...stroke}/><ellipse cx="120" cy="80" rx="62" ry="18" fill="none" stroke={c} strokeWidth="2" strokeDasharray="5 4"/>{lab(120, 160, "نق")}</>,
    calc: v => [{ l: "الحجم", f: "4/3 × π × نق³", r: 4 / 3 * PI * v.r ** 3 }, { l: "مساحة السطح", f: "4 × π × نق²", r: 4 * PI * v.r ** 2 }] },
  { id: "pyr", name: "هرم رباعي منتظم", dim: 3, fields: [{ k: "a", l: "ضلع القاعدة" }, { k: "h", l: "الارتفاع" }], draw: c => <><polygon points="40,125 160,125 120,95" fill={c + "55"} stroke={c} {...stroke}/><polygon points="40,125 120,20 160,125" fill={c + "99"} stroke={c} {...stroke}/><polygon points="160,125 120,20 205,100" fill={c + "66"} stroke={c} {...stroke}/>{lab(100, 150, "ل")}</>,
    calc: v => { const sl = Math.sqrt(v.h ** 2 + (v.a / 2) ** 2); return [{ l: "الحجم", f: "⅓ × ل² × ع", r: v.a ** 2 * v.h / 3 }, { l: "الارتفاع الجانبي", f: "√(ع² + (ل/2)²)", r: sl }, { l: "المساحة الكلية", f: "ل² + 2 × ل × ع_جانبي", r: v.a ** 2 + 2 * v.a * sl }]; } },
];
const COLORS = ["#7de2f0", "#a88cff", "#ff8ab4", "#ffd36b", "#6ee7a1", "#ff9f5a"];
const fmt = (n: number) => Number.isFinite(n) ? String(Number(n.toPrecision(10))) : "—";

export default function GeoPanel() {
  const [id, setId] = useState("circle"); const [dim, setDim] = useState<2 | 3>(2); const [vals, setVals] = useState<Record<string, string>>({});
  const sh = SHAPES.find(s => s.id === id)!; const color = COLORS[SHAPES.indexOf(sh) % COLORS.length];
  const nums: Record<string, number> = {}; let ok = true;
  for (const f of sh.fields) { const n = Number(normalizeArabicMath(vals[f.k] ?? "").replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))); if (!(n > 0)) ok = false; nums[f.k] = n; }
  const res = ok ? sh.calc(nums) : [];
  return <div className="calc-panel">
    <div className="calc-row"><button type="button" className={dim === 2 ? "on" : ""} onClick={() => { setDim(2); setId("circle"); }}>أشكال مسطحة</button><button type="button" className={dim === 3 ? "on" : ""} onClick={() => { setDim(3); setId("cube"); }}>مجسمات</button></div>
    <div className="calc-row wrap">{SHAPES.filter(s => s.dim === dim).map(s => <button type="button" key={s.id} className={id === s.id ? "on" : ""} onClick={() => setId(s.id)}>{s.name}</button>)}</div>
    <svg viewBox="0 0 240 170" className="geo-svg" role="img" aria-label={sh.name}>{sh.draw(color)}</svg>
    <div className="calc-grid2">{sh.fields.map(f => <label key={f.k}><span className="small">{f.l}</span><input className="input" dir="ltr" inputMode="decimal" value={vals[f.k] ?? ""} onChange={e => setVals({ ...vals, [f.k]: e.target.value })} placeholder="0"/></label>)}</div>
    {res.length > 0 ? <div className="calc-out geo-res" dir="rtl">{res.map(r => <p key={r.l}><b>{r.l}</b> = {fmt(r.r)}<small>{r.f}</small></p>)}</div> : <p className="small">اكتب القياسات (أرقام أكبر من صفر) وهتظهر النتايج.{sh.id === "tri3" ? " ولازم الأضلاع تكوّن مثلث." : ""}</p>}
  </div>;
}
