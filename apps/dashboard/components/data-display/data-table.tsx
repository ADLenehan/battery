import { cn } from "@/lib/utils";

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  mono?: boolean;
  align?: "left" | "center" | "right";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  getRowKey?: (row: T, index: number) => string | number;
}

export function DataTable<T>({
  columns,
  data,
  onRowClick,
  getRowKey,
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden border border-gray-200 dark:border-gray-800">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400",
                  col.align === "right" && "text-right",
                  col.align === "center" && "text-center"
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
          {data.map((row, i) => (
            <tr
              key={getRowKey ? getRowKey(row, i) : i}
              onClick={() => onRowClick?.(row)}
              className={cn(
                "bg-white dark:bg-gray-950",
                onRowClick &&
                  "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900"
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-sm text-gray-900 dark:text-gray-100",
                    col.mono && "font-mono",
                    col.align === "right" && "text-right",
                    col.align === "center" && "text-center"
                  )}
                >
                  {col.render
                    ? col.render(row)
                    : String((row as Record<string, unknown>)[col.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <div className="bg-white px-4 py-12 text-center text-sm text-gray-500 dark:bg-gray-950 dark:text-gray-400">
          No data to display
        </div>
      )}
    </div>
  );
}
