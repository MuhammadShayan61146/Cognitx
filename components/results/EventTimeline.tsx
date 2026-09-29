import type { ExperimentEvent } from "@/types/domain";
import { Panel } from "@/components/ui/Panel";
import { DataTable } from "@/components/ui/DataTable";

const TARGET_LABELS: Record<string, string> = {
  "menu:home": "Home menu item",
  "menu:login": "Login menu item",
  "menu:settings": "Settings menu item",
  "menu:help": "Help menu item",
  "field:username": "username field",
  "field:password": "password field",
  "button:submit": "Submit button",
  "form:login": "login form",
  system: "system",
};

function describeTarget(target: string): string {
  return TARGET_LABELS[target] ?? target;
}

/**
 * Builds a human-readable description of one event using ONLY its
 * `type`, `target`, and (for key_down) the already-privacy-safe
 * `character_class` classification. There is no code path here that
 * reads or displays raw field content — that data was never attached
 * to an ExperimentEvent in the first place (see
 * lib/events/instrumentation.ts's classifyKey).
 */
function describeEvent(event: ExperimentEvent): string {
  switch (event.type) {
    case "task_start":
      return "Task started";
    case "task_complete":
      return "Task completed";
    case "task_cancelled":
      return "Task cancelled";
    case "click":
      return `Click \u2014 ${describeTarget(event.target)}`;
    case "focus":
      return `Field focused \u2014 ${describeTarget(event.target)}`;
    case "blur":
      return `Field left \u2014 ${describeTarget(event.target)}`;
    case "validation_error":
      return "Validation error \u2014 required field(s) empty";
    case "key_down": {
      const characterClass = event.metadata?.character_class;
      if (characterClass === "backspace") return `Correction (backspace) \u2014 ${describeTarget(event.target)}`;
      if (characterClass === "printable") return `Keystroke \u2014 ${describeTarget(event.target)}`;
      return `Key press (non-printable) \u2014 ${describeTarget(event.target)}`;
    }
    default:
      return `${event.type} \u2014 ${describeTarget(event.target)}`;
  }
}

export function EventTimeline({ events }: { events: ExperimentEvent[] }) {
  return (
    <Panel className="flex flex-col gap-3">
      <h2 className="text-h2 text-text">Event timeline</h2>
      <DataTable
        caption="Structured event timeline for this trial, relative to task start"
        rowKey={(event) => event.id}
        columns={[
          { key: "time", header: "Time", numeric: true, render: (e) => `${(e.relativeTime / 1000).toFixed(2)}s` },
          { key: "event", header: "Event", render: (e) => describeEvent(e) },
        ]}
        rows={events}
        emptyMessage="No events recorded for this trial yet."
      />
    </Panel>
  );
}
