"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface TabItem {
  id: string;
  label: string;
  content: React.ReactNode;
}

/**
 * Underline tabs (not pill tabs) per Phase C §12 — reads as
 * "document sections" rather than "app navigation", which fits the
 * results workspace's report-like structure (Overview / Timeline /
 * KLM / Errors / Bottlenecks / Recommendations).
 *
 * Implements the standard WAI-ARIA tabs pattern: roving tabindex,
 * arrow-key navigation, and linked tab/tabpanel ids.
 */
export function Tabs({ items, defaultTabId }: { items: TabItem[]; defaultTabId?: string }) {
  const baseId = useId();
  const [activeId, setActiveId] = useState(defaultTabId ?? items[0]?.id);

  function handleKeyDown(event: React.KeyboardEvent, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + direction + items.length) % items.length;
    const next = items[nextIndex];
    if (next) {
      setActiveId(next.id);
      document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
    }
  }

  return (
    <div>
      <div role="tablist" aria-label="Results sections" className="flex gap-4 border-b border-border">
        {items.map((item, index) => {
          const selected = item.id === activeId;
          return (
            <button
              key={item.id}
              id={`${baseId}-tab-${item.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(item.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "border-b-2 px-1 py-2 text-body font-semibold transition-colors duration-interaction",
                selected
                  ? "border-accent text-text"
                  : "border-transparent text-text-muted hover:text-text"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          id={`${baseId}-panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== activeId}
          className="pt-4"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
