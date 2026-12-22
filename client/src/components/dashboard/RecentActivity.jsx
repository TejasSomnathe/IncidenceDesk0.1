import { formatRelativeTime } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';
import StatusBadge from '../common/StatusBadge';

const RecentActivity = ({ title, items, emptyMessage, renderRow, variant = 'default' }) => {
  if (!items || items.length === 0) {
    return (
      <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-text-muted)" }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {items.slice(0, 5).map((item, index) => (
        <div
          key={item._id || index}
          style="
            display: flex;
            align-items: center;
            gap: var(--spacing-md);
            padding: var(--spacing-sm) 0;
            border-bottom: ${index < Math.min(items.length, 5) - 1 ? '1px solid var(--color-border-light)' : 'none'};
          "
        >
          {renderRow(item)}
        </div>
      ))}
    </div>
  );
};

export default RecentActivity;
