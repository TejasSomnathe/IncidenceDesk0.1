const Pagination = ({ currentPage, totalPages, onPageChange, totalItems, pageSize }) => {
  if (totalPages <= 1) return null;

  const pages = [];
  const showPages = 5;
  let start = Math.max(1, currentPage - Math.floor(showPages / 2));
  let end = Math.min(totalPages, start + showPages - 1);

  if (end - start + 1 < showPages) {
    start = Math.max(1, end - showPages + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <nav style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }} aria-label="Pagination">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        style={{ padding: "8px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", transition: "all var(--transition-fast)" }}
        onMouseEnter={(e) => { if (!e.target.disabled) { e.target.style.background = 'var(--color-bg-tertiary)'; } }}
        onMouseLeave={(e) => { if (!e.target.disabled) { e.target.style.background = 'var(--color-bg-primary)'; } }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      {start > 1 && (
        <>
          <button
            onClick={() => onPageChange(1)}
            style={{ padding: "8px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)" }}
          >1</button>
          {start > 2 && <span style={{ color: "var(--color-text-muted)", padding: "0 var(--spacing-sm)" }}>...</span>}
        </>
      )}

      {pages.map(page => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          style="
            min-width: 40px;
            padding: 8px 12px;
            border: 1px solid ${page === currentPage ? 'var(--color-primary)' : 'var(--color-border-medium)'};
            border-radius: var(--radius-md);
            background: ${page === currentPage ? 'var(--color-primary)' : 'var(--color-bg-primary)'};
            color: ${page === currentPage ? 'var(--color-text-inverse)' : 'var(--color-text-primary)'};
            font-weight: ${page === currentPage ? '600' : '500'};
            transition: all var(--transition-fast);
          "
          onMouseEnter={(e) => { if (page !== currentPage) { e.target.style.background = 'var(--color-bg-tertiary)'; } }}
          onMouseLeave={(e) => { if (page !== currentPage) { e.target.style.background = 'var(--color-bg-primary)'; } }}
        >
          {page}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span style={{ color: "var(--color-text-muted)", padding: "0 var(--spacing-sm)" }}>...</span>}
          <button
            onClick={() => onPageChange(totalPages)}
            style={{ padding: "8px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)" }}
          >{totalPages}</button>
        </>
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        style={{ padding: "8px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", transition: "all var(--transition-fast)" }}
        onMouseEnter={(e) => { if (!e.target.disabled) { e.target.style.background = 'var(--color-bg-tertiary)'; } }}
        onMouseLeave={(e) => { if (!e.target.disabled) { e.target.style.background = 'var(--color-bg-primary)'; } }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)", marginLeft: "var(--spacing-sm)" }}>
        {totalItems} items · {pageSize} per page
      </span>
    </nav>
  );
};

export default Pagination;
