const Loader = ({ size = 'md', inline = false }) => {
  const sizes = {
    sm: 'width: 20px; height: 20px; border-width: 2px;',
    md: 'width: 32px; height: 32px; border-width: 3px;',
    lg: 'width: 48px; height: 48px; border-width: 4px;'
  };

  return (
    <div
      style="
        ${inline ? 'display: inline-block;' : 'display: flex; justify-content: center; align-items: center;'}
        ${sizes[size]}
      "
      role="status"
      aria-label="Loading"
    >
      <svg style={{ width: "100%", height: "100%", animation: "spin 1s linear infinite" }} viewBox="0 0 24 24">
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="31.4 31.4"
        />
      </svg>
      <style jsx>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default Loader;
