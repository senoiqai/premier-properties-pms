"use client";

import React, { useId, useState } from "react";
import { flexRender, type RowData, type SortingState } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/shared/state-views";
import { cn } from "@/lib/utils";

export type DataTableColumn<TData extends RowData> = LegacyColumnDef<TData, unknown>;

interface DataTableProps<TData extends RowData> {
  data: TData[];
  columns: DataTableColumn<TData>[];
  caption: string;
  searchPlaceholder?: string;
  showSearch?: boolean;
  pageSize?: number;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  onRowClick?: (row: TData) => void;
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  caption,
  searchPlaceholder = "Search records...",
  showSearch = false,
  pageSize = 10,
  isLoading = false,
  error = null,
  onRetry,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search criteria or filters.",
  emptyAction,
  toolbarLeft,
  toolbarRight,
  onRowClick,
}: DataTableProps<TData>) {
  const captionId = useId();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState<string>("");
  const [sortStatusText, setSortStatusText] = useState<string>("");

  const table = useLegacyTable<TData>({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize,
      },
    },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const currentRows = table.getRowModel().rows;
  const pageIndex = table.getState().pagination.pageIndex;
  const pageCount = Math.max(1, table.getPageCount());

  const handleSortClick = (
    columnLabel: string,
    currentSort: false | "asc" | "desc",
    toggleHandler: ((e: unknown) => void) | undefined
  ) => {
    if (!toggleHandler) return;
    toggleHandler(undefined);
    const nextDir = currentSort === "asc" ? "descending" : "ascending";
    setSortStatusText(`Sorted by ${columnLabel}, ${nextDir}, ${filteredCount} rows`);
  };

  if (isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorState description={error} onRetry={onRetry} />;
  }

  const pageNumbers: (number | "ellipsis")[] = [];
  for (let i = 0; i < pageCount; i++) {
    if (
      i === 0 ||
      i === pageCount - 1 ||
      (i >= pageIndex - 1 && i <= pageIndex + 1)
    ) {
      pageNumbers.push(i);
    } else if (pageNumbers[pageNumbers.length - 1] !== "ellipsis") {
      pageNumbers.push("ellipsis");
    }
  }

  return (
    <div className="space-y-4">
      {(showSearch || toolbarLeft || toolbarRight) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {toolbarLeft}
            {showSearch && (
              <div className="relative w-full sm:w-72">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={globalFilter}
                  onChange={(e) => {
                    setGlobalFilter(e.target.value);
                    table.setPageIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="pl-9"
                  aria-label={searchPlaceholder}
                />
              </div>
            )}
          </div>
          {toolbarRight && <div className="flex flex-wrap items-center gap-2">{toolbarRight}</div>}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-[#8A8F98]">
        <span>
          Showing <strong className="font-medium text-[#2F2F2F]">{currentRows.length}</strong> of{" "}
          <strong className="font-medium text-[#2F2F2F]">{filteredCount}</strong> results
        </span>
      </div>

      {/* Single visually-hidden live status region for sort updates */}
      <div role="status" aria-live="polite" className="sr-only">
        {sortStatusText}
      </div>

      {currentRows.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
            <caption id={captionId} className="sr-only">
              {caption}
            </caption>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="bg-[#F4EFE6]">
                  {headerGroup.headers.map((header, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === headerGroup.headers.length - 1;
                    const canSort = header.column.getCanSort();
                    const sortDir = header.column.getIsSorted();
                    const ariaSort =
                      sortDir === "asc"
                        ? "ascending"
                        : sortDir === "desc"
                          ? "descending"
                          : undefined;
                    const headerText =
                      typeof header.column.columnDef.header === "string"
                        ? header.column.columnDef.header
                        : header.column.id;

                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={ariaSort}
                        className={cn(
                          "sticky top-0 z-10 bg-[#F4EFE6] text-xs font-semibold text-[#5C5346] whitespace-nowrap",
                          isFirst && "rounded-l-lg",
                          isLast && "rounded-r-lg",
                          canSort ? "p-0" : "px-4 py-3"
                        )}
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() =>
                              handleSortClick(
                                headerText,
                                sortDir,
                                header.column.getToggleSortingHandler()
                              )
                            }
                            className="inline-flex min-h-[40px] w-full items-center gap-1.5 px-4 py-2.5 text-left text-xs font-semibold text-[#5C5346] hover:text-[#0B1F3B] cursor-pointer"
                          >
                            <span>
                              {flexRender(header.column.columnDef.header, header.getContext())}
                            </span>
                            {sortDir === "asc" ? (
                              <ArrowUp className="h-3.5 w-3.5 text-[#0B1F3B]" aria-hidden="true" />
                            ) : sortDir === "desc" ? (
                              <ArrowDown className="h-3.5 w-3.5 text-[#0B1F3B]" aria-hidden="true" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {currentRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    "transition-colors hover:bg-[#FAF7F2]",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="border-b border-[#F0ECE4] px-4 py-3.5 text-sm text-[#2F2F2F] align-middle"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 && (
        <nav
          aria-label="Table pagination"
          className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
        >
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#2F2F2F] hover:bg-[#F4EFE6] disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>

          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-1.5 text-xs text-[#8A8F98]">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === pageIndex ? "page" : undefined}
                onClick={() => table.setPageIndex(item)}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors cursor-pointer",
                  item === pageIndex
                    ? "bg-[#0B1F3B] text-white"
                    : "border border-[#E5E0D8] bg-white text-[#2F2F2F] hover:bg-[#F4EFE6]"
                )}
              >
                {item + 1}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#2F2F2F] hover:bg-[#F4EFE6] disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
