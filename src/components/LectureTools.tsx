"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, NotebookPen } from "lucide-react";

type Saved = { id: string; title: string };
export function readSaved(): Saved[] { try { const v = JSON.parse(localStorage.getItem("lec-saved") || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }

export default function LectureTools({ id, title }: { id: string; title: string }) {
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const ready = useRef(false);
  useEffect(() => {
    setSaved(readSaved().some(s => s.id === id));
    try { setNote(localStorage.getItem("lec-note-" + id) || ""); } catch {}
    ready.current = true;
  }, [id]);
  useEffect(() => { if (!ready.current) return; try { note ? localStorage.setItem("lec-note-" + id, note) : localStorage.removeItem("lec-note-" + id); } catch {} }, [note, id]);
  function toggle() {
    const list = readSaved().filter(s => s.id !== id);
    if (!saved) list.unshift({ id, title: title.slice(0, 120) });
    localStorage.setItem("lec-saved", JSON.stringify(list.slice(0, 50)));
    setSaved(!saved);
  }
  return <div className="lec-tools">
    <button type="button" className={`btn ${saved ? "btn-primary" : "btn-outline"}`} onClick={toggle} aria-pressed={saved}>{saved ? <BookmarkCheck size={16}/> : <Bookmark size={16}/>}{saved ? "محفوظة" : "احفظ المحاضرة"}</button>
    <button type="button" className="btn btn-outline" onClick={() => setOpen(!open)} aria-expanded={open}><NotebookPen size={16}/>ملاحظاتي{note ? " ●" : ""}</button>
    {saved && <Link className="small" href="/dashboard">كل المحفوظات</Link>}
    {open && <textarea className="input lec-note" value={note} onChange={e => setNote(e.target.value.slice(0, 3000))} placeholder="اكتب ملاحظاتك على المحاضرة دي (بتتحفظ على جهازك بس)" aria-label="ملاحظاتي على المحاضرة"/>}
  </div>;
}
