interface PaginationProps {
  page: number;
  totalPages: number;
}

export function Pagination({ page, totalPages }: PaginationProps) {
  const isPrevDisabled = page <= 1;
  const isNextDisabled = page >= totalPages;

  return (
    <div className="flex justify-between items-center mt-4">
      <a
        href={`?page=${page - 1}`}
        className={`inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
          isPrevDisabled ? "pointer-events-none opacity-50" : ""
        }`}
        aria-disabled={isPrevDisabled}
        tabIndex={isPrevDisabled ? -1 : undefined}
      >
        Previous
      </a>
      {totalPages > 0 && (
        <span className="text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </span>
      )}
      <a
        href={`?page=${page + 1}`}
        className={`inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
          isNextDisabled ? "pointer-events-none opacity-50" : ""
        }`}
        aria-disabled={isNextDisabled}
        tabIndex={isNextDisabled ? -1 : undefined}
      >
        Next
      </a>
    </div>
  );
}
