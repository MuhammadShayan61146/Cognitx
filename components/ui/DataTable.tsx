import { cn } from "@/lib/utils/cn";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  /** Numeric columns are right-aligned and use tabular figures —
   * Phase C §10 identifies this as the highest-value, lowest-cost
   * fix for a data table's readability. */
  numeric?: boolean;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  caption: string;
  emptyMessage?: string;
}

/**
 * Foundation table used by every tabular view in the app (trial
 * history, KLM operator breakdown, event timeline). `caption` is
 * required, not optional — every data table needs a screen-reader-
 * visible description of what it contains.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  emptyMessage = "No data yet.",
}: DataTableProps<T>) {
  return (
    <table className="w-full border-collapse text-body">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              scope="col"
              className={cn(
                "border-b border-border py-1.5 text-meta uppercase tracking-wide text-text-muted",
                col.numeric ? "text-right" : "text-left"
              )}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="py-4 text-center text-text-faint">
              {emptyMessage}
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    "border-b border-border py-1.5",
                    col.numeric ? "text-right font-numeric" : "text-left"
                  )}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
