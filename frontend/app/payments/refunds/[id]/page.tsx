import { RefundStatusView } from '@/components/payment/RefundStatusView';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Refund status',
  noindex: true,
});

/** /payments/refunds/<refundId> (PAY-03). The status loads in the browser. */
export default async function RefundStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Refund status</h1>
      <RefundStatusView refundId={id} />
    </main>
  );
}