import AdminHeaderSection from "@/components/admin/shared/admin-header-section";
import { BackButton } from "@/components/admin/shared/back-button";
import { ImageWithFallback } from "@/components/admin/shared/image-with-fallback";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatDateTime,
  formatPrice,
  formatUserDisplayName,
  getPaymentStatusLabel,
  getPaymentStatusVariant,
} from "@/lib/utils";
import { useGetPayment } from "@/services/payment/queries/useGetPayment";
import { Link, useParams } from "react-router";

const PaymentProof = ({ image }: { image: string | null }) => {
  if (!image) {
    return (
      <div className="bg-muted/10 border-muted-foreground/25 flex h-[300px] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed">
        <p className="text-muted-foreground text-sm">
          No payment screenshot uploaded
        </p>
      </div>
    );
  }

  return (
    <ImageWithFallback
      src={image}
      alt="Payment proof"
      className="h-auto w-full rounded-lg object-contain"
    />
  );
};

export default function AdminPaymentDetailPage() {
  const { id } = useParams();

  if (!id) {
    throw new Response("Payment ID is required", { status: 400 });
  }

  const { data: payment } = useGetPayment(Number(id));

  if (!payment) return <div>Payment not found</div>;

  return (
    <section className="w-full">
      <AdminHeaderSection title="Payment Details" />

      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <BackButton to="/admin/payments" />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Payment Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Amount</span>
                <span className="text-right font-bold">
                  {payment.amount != null
                    ? formatPrice(Number(payment.amount))
                    : "Pending"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={getPaymentStatusVariant(payment.status)}>
                  {getPaymentStatusLabel(payment.status)}
                </Badge>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Method</span>
                <Badge variant="outline">
                  {payment.method.replace("_", " ")}
                </Badge>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order Code</span>
                <Link
                  to={`/admin/orders/${payment.order.code}`}
                  className="text-primary text-right font-medium hover:underline"
                >
                  {payment.order.code}
                </Link>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Reference</span>
                <span className="text-right">{payment.reference || "-"}</span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Paid At</span>
                <span className="text-right">
                  {payment.paidAt ? formatDateTime(payment.paidAt) : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Created At</span>
                <span className="text-right">
                  {formatDateTime(payment.createdAt)}
                </span>
              </div>
              {/* <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Updated At</span>
                <span className="text-right">
                  {formatDateTime(payment.updatedAt)}
                </span>
              </div> */}
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Internal Note</span>
                <span className="w-3/5 text-right break-words whitespace-pre-wrap">
                  {payment.note || "-"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Screenshot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <PaymentProof image={payment.image} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Related Order</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order Code</span>
                <Link
                  to={`/admin/orders/${payment.order.code}`}
                  className="text-primary text-right font-medium hover:underline"
                >
                  {payment.order.code}
                </Link>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order Status</span>
                <span className="text-right">{payment.order.status}</span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">
                  Order Payment Status
                </span>
                <span className="text-right">
                  {payment.order.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order Total</span>
                <span className="text-right font-medium">
                  {formatPrice(Number(payment.order.totalPrice))}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order User</span>
                <span className="text-right">
                  {formatUserDisplayName(payment.order.user)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Void Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Voided At</span>
                <span className="text-right">
                  {payment.voidedAt ? formatDateTime(payment.voidedAt) : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Voided By</span>
                <span className="text-right">
                  {payment.voidedBy
                    ? formatUserDisplayName(payment.voidedBy)
                    : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Void Reason</span>
                <span className="w-3/5 text-right">
                  {payment.voidReason || "-"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
