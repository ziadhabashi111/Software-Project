import { PaymentStatusView } from '@/components/payment/PaymentStatusView';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Payment status',
  noindex: true,
});

/** /payments/<paymentId> (PAY-01). The status loads in the browser. */
export default async function PaymentStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main>
      <h1 className="mb-4 text-2xl font-semibold text-ink">Payment status</h1>
      <PaymentStatusView paymentId={id} />
    </main>
  );
}