import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { portfolioBioProjects, meCardModels } from "@/data/portfolio";
import "./BioCarousel.css";

export function BioCarousel({ modelsOnly = false }) {
  const items = modelsOnly ? meCardModels : portfolioBioProjects;
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  const length = items.length;
  const current = items[index];
  const activate = (offset: number) => {
    if (offset === 0) window.open(current.url, "_blank", "noopener,noreferrer");
    else move(offset);
  };
  const move = (by: number) => setIndex(i => (i + by + length) % length);
  return (
    <div className="bio-reel" role="region" aria-roledescription="carrossel"
      aria-label={modelsOnly ? "Modelos do MeCard" : "Links na bio"}
      tabIndex={0} onKeyDown={e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }}>
      <div className="bio-stage"
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          start.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          if (e.isPrimary && start.current !== null) setDrag(e.clientX - start.current);
        }}
        onPointerUp={e => {
          if (!e.isPrimary || start.current === null) return;
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 32) move(dx < 0 ? 1 : -1);
          else {
            const card = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-offset]");
            if (card && e.currentTarget.contains(card)) activate(Number(card.dataset.offset));
          }
          start.current = null;
          setDrag(0);
        }}
        onLostPointerCapture={() => { start.current = null; setDrag(0); }}>
        <div className="bio-glow" style={{ backgroundColor: current.tint }} />
        {items.map((item, i) => {
          const half = Math.floor(length / 2);
          const offset = (i - index + length + half) % length - half;
          const depth = Math.abs(offset);
          if (depth > 2) return null;
          return (
            <button type="button" key={item.url} tabIndex={-1} data-offset={offset}
              aria-label={offset ? `Mostrar ${item.title}` : `Abrir ${item.title} em nova aba`}
              onClick={e => { if (!e.detail) activate(offset); }}
              className="bio-phone"
              style={{
                zIndex: 4 - depth,
                transition: drag ? "none" : undefined,
                transform: `translateX(calc(${offset * 89}% + ${Math.max(-100, Math.min(100, drag))}px)) translateY(${depth * 2}%) rotateY(${offset * -12}deg) rotateZ(${offset * 3}deg) scale(${1 - depth * .12})`,
              }}>
              <img src={item.image} alt="" width="585" height="1170" loading="lazy" draggable={false} />
            </button>
          );
        })}
      </div>
      <div className="bio-controls">
        <button type="button" aria-label="Página anterior" onClick={() => move(-1)}><ArrowLeft /></button>
        <div aria-live="polite" aria-atomic="true">
          <small>{String(index + 1).padStart(2, "0")} / {length} · {current.demo ? "Modelo MeCard" : "Página publicada"}</small>
          <strong>{current.title}</strong>
          <a href={current.url} target="_blank" rel="noopener noreferrer">
            {current.label} · {current.demo ? "Ver modelo" : "Visitar página"} <ArrowUpRight size={15} />
          </a>
        </div>
        <button type="button" aria-label="Próxima página" onClick={() => move(1)}><ArrowRight /></button>
      </div>
    </div>
  );
}
