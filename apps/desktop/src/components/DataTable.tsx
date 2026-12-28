import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type MouseEvent } from "react";
import { IconChevronDown, IconChevronUp } from "./Icons";

export interface ColumnDef<T> {
  id: string;
  label: string;
  width?: string;
  minWidth?: number;
  align?: "left" | "right";
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

export interface SortState {
  columnId: string;
  direction: "asc" | "desc";
}

interface DataTableProps<T> {
  rows: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string;
  selectedRowId?: string | null;
  onSelectRow?: (row: T) => void;
  onRowContextMenu?: (row: T, event: MouseEvent<HTMLDivElement>) => void;
  sort?: SortState | null;
  onSortChange?: (next: SortState | null) => void;
  rowHeight?: number;
  maxHeight?: number;
  minTableWidth?: number;
  emptyState?: ReactNode;
  ariaLabel: string;
  footerLeft?: ReactNode;
}

const OVERSCAN = 6;

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  selectedRowId,
  onSelectRow,
  onRowContextMenu,
  sort,
  onSortChange,
  rowHeight = 32,
  maxHeight = 440,
  minTableWidth = 640,
  emptyState,
  ariaLabel,
  footerLeft,
}: DataTableProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(maxHeight);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    const update = () => {
      setViewportHeight(el.clientHeight || maxHeight);
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [maxHeight]);

  const sortedRows = useMemo(() => {
    if (!sort) {
      return rows;
    }
    const col = columns.find((c) => c.id === sort.columnId);
    if (!col || !col.sortValue) {
      return rows;
    }
    const dir = sort.direction === "asc" ? 1 : -1;
    const copy = rows.slice();
    copy.sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv)) * dir;
    });
    return copy;
  }, [columns, rows, sort]);

  const totalHeight = sortedRows.length * rowHeight;
  const startIdx = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
  const endIdx = Math.min(
    sortedRows.length,
    Math.ceil((scrollTop + viewportHeight) / rowHeight) + OVERSCAN,
  );
  const visibleRows = sortedRows.slice(startIdx, endIdx);

  const handleSortClick = useCallback(
    (col: ColumnDef<T>) => {
      if (!col.sortable || !onSortChange) {
        return;
      }
      if (!sort || sort.columnId !== col.id) {
        onSortChange({ columnId: col.id, direction: "asc" });
      } else if (sort.direction === "asc") {
        onSortChange({ columnId: col.id, direction: "desc" });
      } else {
        onSortChange(null);
      }
    },
    [onSortChange, sort],
  );

  const handleRowKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, index: number) => {
      if (!onSelectRow) {
        return;
      }
      if (event.key === "ArrowDown" && index < sortedRows.length - 1) {
        event.preventDefault();
        const nextRow = sortedRows[index + 1];
        onSelectRow(nextRow);
      } else if (event.key === "ArrowUp" && index > 0) {
        event.preventDefault();
        const prevRow = sortedRows[index - 1];
        onSelectRow(prevRow);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelectRow(sortedRows[index]);
      }
    },
    [onSelectRow, sortedRows],
  );

  const columnStyle = (col: ColumnDef<T>) => ({
    flex: col.width ? `0 0 ${col.width}` : "1 1 0%",
    minWidth: col.minWidth ?? 64,
  });

  return (
    <div className="data-table-wrap">
      <div
        ref={scrollRef}
        className="data-table-scroll"
        style={{ maxHeight }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        role="region"
        aria-label={ariaLabel}
      >
        <div style={{ minWidth: minTableWidth }}>
          <div className="data-table-head" role="row">
            {columns.map((col) => {
              const isSorted = sort?.columnId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  role="columnheader"
                  aria-sort={
                    !col.sortable
                      ? undefined
                      : isSorted
                        ? sort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                  }
                  disabled={!col.sortable}
                  onClick={() => handleSortClick(col)}
                  className={[
                    "data-table-th",
                    col.sortable ? "sortable" : "",
                    col.align === "right" ? "align-right" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={columnStyle(col)}
                >
                  <span className="truncate">{col.label}</span>
                  {isSorted &&
                    (sort.direction === "asc" ? (
                      <IconChevronUp size={12} />
                    ) : (
                      <IconChevronDown size={12} />
                    ))}
                </button>
              );
            })}
          </div>

          {sortedRows.length === 0 ? (
            <div style={{ position: "sticky", left: 0, width: "100%" }}>
              {emptyState}
            </div>
          ) : (
            <div className="data-table-body" style={{ height: totalHeight }} role="rowgroup">
              {visibleRows.map((row, localIdx) => {
                const index = startIdx + localIdx;
                const rowId = getRowId(row);
                const selected = selectedRowId === rowId;
                return (
                  <div
                    key={rowId}
                    role="row"
                    tabIndex={0}
                    aria-selected={selected}
                    className={`data-table-row ${selected ? "selected" : ""}`.trim()}
                    style={{ top: index * rowHeight, height: rowHeight }}
                    onClick={() => onSelectRow?.(row)}
                    onKeyDown={(e) => handleRowKeyDown(e, index)}
                    onContextMenu={(e) => {
                      if (onRowContextMenu) {
                        e.preventDefault();
                        onSelectRow?.(row);
                        onRowContextMenu(row, e);
                      }
                    }}
                  >
                    {columns.map((col) => (
                      <div
                        key={col.id}
                        role="cell"
                        className={[
                          "data-table-cell",
                          col.align === "right" ? "align-right" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        style={columnStyle(col)}
                      >
                        {col.render(row)}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="data-table-footer">
        <span>{footerLeft ?? `${sortedRows.length} row${sortedRows.length === 1 ? "" : "s"}`}</span>
        <span className="mono">
          {sortedRows.length === 0
            ? "0 rendered"
            : `Virtualized · ${visibleRows.length}/${sortedRows.length} DOM`}
        </span>
      </div>
    </div>
  );
}
