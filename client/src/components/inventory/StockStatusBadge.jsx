import StatusBadge from '../common/StatusBadge';

const StockStatusBadge = ({ available, reorderLevel }) => {
  if (available <= 0) return <StatusBadge status="OUT_OF_STOCK" size="sm" />;
  if (available <= reorderLevel) return <StatusBadge status="LOW_STOCK" size="sm" />;
  return <StatusBadge status="OK" size="sm" />;
};

export default StockStatusBadge;
