import React, { useEffect, useRef, useState } from "react";

export type PaletteAction = {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  run: () => void;
};

export const CommandPalette: React.FC<{
  open: boolean;
  actions: PaletteAction[];
  onClose: () => void;
}> = ({ open, actions, onClose }) => {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const filtered = actions.filter((a) =>
    `${a.group} ${a.label}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (!open) return null;

  return (
    <div className="cmd-backdrop" onClick={onClose}>
      <div className="cmd-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-subtle)" }}>
          <input
            autoFocus
            className="hw-input"
            style={{ border: "none", background: "transparent", boxShadow: "none", padding: 2, fontSize: 15 }}
            placeholder="Search commands, pages, or channels…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
              } else if (e.key === "Enter" && filtered[activeIndex]) {
                e.preventDefault();
                filtered[activeIndex].run();
                onClose();
              }
            }}
          />
        </div>
        <div style={{ maxHeight: 340, overflowY: "auto", padding: 6 }}>
          {filtered.map((a, idx) => (
            <button
              key={a.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              className={`cmd-item ${idx === activeIndex ? "active" : ""}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => {
                a.run();
                onClose();
              }}
            >
              <div>
                <span className="mono" style={{ fontSize: 10, color: "var(--signal)", marginRight: 8 }}>
                  {a.group}
                </span>
                <span>{a.label}</span>
              </div>
              {a.shortcut && (
                <span className="mono" style={{ fontSize: 10, color: "var(--ink-mute)" }}>{a.shortcut}</span>
              )}
            </button>
          ))}
          {filtered.length === 0 && (
            <div style={{ padding: 16, fontSize: 12, color: "var(--ink-mute)" }}>No matching command.</div>
          )}
        </div>
      </div>
    </div>
  );
};
