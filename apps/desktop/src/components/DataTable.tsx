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

  // BUG-01 fix: keyboard navigation must move DOM focus along with the selection, so
  // consecutive key events continue from the newly focused row and virtualization keeps
  // the focused row mounted. `pendingFocusIndex` drives a post-render effect that
  // focuses and scrolls the requested row into view; it is cleared only once the row
  // element actually exists (it may first need a virtualization window update).
  const [pendingFocusIndex, setPendingFocusIndex] = useState<number | null>(null);

  useEffect(() => {
    if (pendingFocusIndex === null) {
      return;
    }
    const el = scrollRef.current?.querySelector<HTMLElement>(
      `[data-row-index="${pendingFocusIndex}"]`,
    );
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "nearest" });
      setPendingFocusIndex(null);
    }
  }, [pendingFocusIndex, startIdx, endIdx, sortedRows]);

  const moveRowFocus = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, nextIndex: number) => {
      event.preventDefault();
      const target = sortedRows[nextIndex];
      if (!target) {
        return;
      }
      onSelectRow?.(target);
      // If the target row is outside the rendered window, scroll it into range first;
      // the focus effect completes after the window re-render mounts the row.
      const scrollEl = scrollRef.current;
      if (scrollEl && (nextIndex < startIdx || nextIndex >= endIdx)) {
        const viewport = scrollEl.clientHeight;
        const rowTop = nextIndex * rowHeight;
        let targetScrollTop = scrollEl.scrollTop;
        if (rowTop < scrollEl.scrollTop) {
          targetScrollTop = rowTop;
        } else if (rowTop + rowHeight > scrollEl.scrollTop + viewport) {
          targetScrollTop = rowTop + rowHeight - viewport;
        }
        scrollEl.scrollTop = targetScrollTop;
        setScrollTop(targetScrollTop);
      }
      setPendingFocusIndex(nextIndex);
    },
    [endIdx, onSelectRow, rowHeight, sortedRows, startIdx],
  );

  const handleRowKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, index: number) => {
      if (event.key === "ArrowDown" && index < sortedRows.length - 1) {
        moveRowFocus(event, index + 1);
      } else if (event.key === "ArrowUp" && index > 0) {
        moveRowFocus(event, index - 1);
      } else if (event.key === "Home") {
        moveRowFocus(event, 0);
      } else if (event.key === "End") {
        moveRowFocus(event, sortedRows.length - 1);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelectRow?.(sortedRows[index]);
      }
    },
    [moveRowFocus, onSelectRow, sortedRows],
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
              // BUG-07 fix: a header is interactive only when the view actually provides
              // a sort handler. sortable-but-dead headers previously looked enabled.
              const sortEnabled = col.sortable === true && typeof onSortChange === "function";
              return (
                <button
                  key={col.id}
                  type="button"
                  role="columnheader"
                  aria-sort={
                    !sortEnabled
                      ? undefined
                      : isSorted
                        ? sort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                  }
                  disabled={!sortEnabled}
                  title={
                    col.sortable && !sortEnabled
                      ? "Sorting is not wired up for this view yet"
                      : undefined
                  }
                  onClick={() => handleSortClick(col)}
                  className={[
                    "data-table-th",
                    sortEnabled ? "sortable" : "",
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
                    data-row-index={index}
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
