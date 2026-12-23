export function AdminPagination({
  page,
  pages,
  total,
  label = "items",
  onPageChange,
}: {
  page: number;
  pages: number;
  total: number;
  label?: string;
  onPageChange: (nextPage: number) => void;
}) {
  if (pages <= 1 && total <= 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
      <span className="font-semibold text-slate-600">
        Total {total.toLocaleString("en-IN")} {label} · Page {page} of{" "}
        {Math.max(1, pages)}
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => onPageChange(Math.min(pages, page + 1))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
