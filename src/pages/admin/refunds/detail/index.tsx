import AdminHeaderSection from "@/components/admin/shared/admin-header-section";
import { BackButton } from "@/components/admin/shared/back-button";
import { ImageWithFallback } from "@/components/admin/shared/image-with-fallback";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatDateTime,
  formatPrice,
  formatUserDisplayName,
  getRefundStatusLabel,
  getRefundStatusVariant,
} from "@/lib/utils";
import { useGetRefund } from "@/services/refund/queries/useGetRefund";
import type { RefundStatus } from "@/types/refund.type";
import { Link, useParams } from "react-router";

const AdminRefundDetailPage = () => {
  const { id } = useParams();

  if (!id) {
    throw new Response("Refund ID is required", { status: 400 });
  }

  const { data: refund } = useGetRefund(Number(id));

  if (!refund) return <div>Refund not found</div>;

  return (
    <section className="w-full">
      <AdminHeaderSection title="Refund Detail" />

      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <BackButton to="/admin/refunds" />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Refund Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Amount</span>
                <span className="text-right font-bold">
                  {formatPrice(Number(refund.amount))}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Status</span>
                <Badge
                  variant={getRefundStatusVariant(
                    refund.status as RefundStatus,
                  )}
                >
                  {getRefundStatusLabel(refund.status as RefundStatus)}
                </Badge>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Created At</span>
                <span className="text-right">
                  {formatDateTime(refund.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Reason</span>
                <span className="w-3/5 text-right break-words whitespace-pre-wrap">
                  {refund.reason || "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Updated At</span>
                <span className="text-right">
                  {formatDateTime(refund.updatedAt)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Refund Image</CardTitle>
            </CardHeader>
            <CardContent>
              {refund.image ? (
                <ImageWithFallback
                  src={refund.image}
                  alt="Refund evidence"
                  className="h-auto w-full rounded-lg object-contain"
                />
              ) : (
                <div className="bg-muted/10 border-muted-foreground/25 flex h-[200px] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed">
                  <p className="text-muted-foreground text-sm">
                    No refund image uploaded
                  </p>
                </div>
              )}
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
                  to={`/admin/orders/${refund.order.code}`}
                  className="text-primary text-right font-medium hover:underline"
                >
                  {refund.order.code}
                </Link>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order Status</span>
                <span className="text-right">{refund.order.status}</span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">
                  Order Payment Status
                </span>
                <span className="text-right">{refund.order.paymentStatus}</span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Order Total</span>
                <span className="text-right font-medium">
                  {formatPrice(Number(refund.order.totalPrice))}
                </span>
              </div>
              <div className="flex justify-between gap-4 pb-2">
                <span className="text-muted-foreground">Order User</span>
                <span className="text-right">
                  {formatUserDisplayName(refund.order.user)}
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
                  {refund.voidedAt ? formatDateTime(refund.voidedAt) : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Voided By</span>
                <span className="text-right">
                  {refund.voidedBy
                    ? formatUserDisplayName(refund.voidedBy)
                    : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-b pb-2">
                <span className="text-muted-foreground">Void Reason</span>
                <span className="w-3/5 text-right">
                  {refund.voidReason || "-"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default AdminRefundDetailPage;
