import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatDateTime,
  formatPrice,
  getOrderStatusVariant,
  getPaymentStatusLabel,
  getPaymentStatusVariant,
} from "@/lib/utils";
import type { OrderDetailType } from "@/types/order.type";

type OrderDetailCardProps = {
  order: OrderDetailType;
};

const DetailRow = ({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
}) => (
  <div className="flex justify-between gap-4 border-b pb-2 last:border-b-0 last:pb-0">
    <span className="text-muted-foreground">{label}</span>
    <span className={`text-right ${valueClassName || ""}`}>{value}</span>
  </div>
);

const OrderDetailCard = ({ order }: OrderDetailCardProps) => {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Order Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DetailRow
            label="Order Code"
            value={<span className="font-medium">{order.code}</span>}
          />
          <DetailRow label="Order Date" value={formatDateTime(order.createdAt)} />
          <DetailRow label="Item Count" value={order.orderItems.length} />
          <DetailRow label="Total Price" value={formatPrice(order.totalPrice)} />
          <DetailRow
            label="Total Paid"
            value={formatPrice(order.totalPaidAmount || 0)}
            valueClassName="font-bold text-emerald-600"
          />
          <DetailRow
            label="Total Refunded"
            value={formatPrice(order.totalRefundAmount || 0)}
            valueClassName="font-bold text-rose-600"
          />
          <div className="flex justify-between gap-4 border-b pb-2">
            <span className="text-muted-foreground">Order Status</span>
            <Badge variant={getOrderStatusVariant(order.status)}>
              {order.status.replace(/_/g, " ")}
            </Badge>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Payment Status</span>
            <Badge variant={getPaymentStatusVariant(order.paymentStatus)}>
              {getPaymentStatusLabel(order.paymentStatus)}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Customer Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DetailRow label="Customer Name" value={order.customerName ?? "-"} />
          <DetailRow label="Customer Phone" value={order.customerPhone ?? "-"} />
          <DetailRow
            label="Customer Address"
            value={
              <span className="w-3/5 break-words whitespace-pre-wrap text-right">
                {order.customerAddress ?? "-"}
              </span>
            }
          />
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Notes & Reasons</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DetailRow
            label="Customer Notes"
            value={
              <span className="w-3/5 break-words whitespace-pre-wrap text-right">
                {order.customerNotes || "-"}
              </span>
            }
          />
          <DetailRow
            label="Rejected Reason"
            value={
              <span className="w-3/5 break-words whitespace-pre-wrap text-right text-destructive">
                {order.rejectedReason || "-"}
              </span>
            }
          />
          <DetailRow
            label="Cancelled Reason"
            value={
              <span className="w-3/5 break-words whitespace-pre-wrap text-right text-destructive">
                {order.cancelledReason || "-"}
              </span>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default OrderDetailCard;
