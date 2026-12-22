import StatusBadge from '../common/StatusBadge';

const OrderStatusBadge = ({ status }) => {
  return <StatusBadge status={status} size="sm" />;
};

export default OrderStatusBadge;
