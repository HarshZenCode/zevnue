import Link from 'next/link';
import type { ReactNode } from 'react';

export const metadata = { title: 'Shipping, Returns & Refunds — ZEVNUE' };

const TOC = [
  { href: '#delivery', t: 'Delivery' },
  { href: '#returns', t: 'Returns' },
  { href: '#refunds', t: 'Refunds' },
  { href: '#exchanges', t: 'Exchanges' },
  { href: '#cancellation', t: 'Cancellation' },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className='card-premium p-5 scroll-mt-24'>
      <h2 className='font-bold text-lg'>{title}</h2>
      <div className='text-sm opacity-70 mt-2 flex flex-col gap-2'>{children}</div>
    </section>
  );
}

export default function ShippingPage() {
  return (
    <div className='max-w-3xl mx-auto px-4 py-12'>
      <h1 className='font-display text-3xl font-black'>Shipping, Returns &amp; Refunds</h1>
      <p className='text-sm opacity-60 mt-2'>Last updated: 10 September 2026 • One place for delivery, returns, refunds, exchanges and cancellation.</p>
      <nav aria-label='On this page' className='flex flex-wrap gap-2 mt-4'>
        {TOC.map((l) => (
          <a key={l.href} href={l.href} className='rounded-full border px-4 py-1.5 text-xs font-bold hover:bg-white dark:hover:bg-white/10'>
            {l.t}
          </a>
        ))}
      </nav>
      <div className='flex flex-col gap-3 mt-6'>
        <Section id='delivery' title='1 • Shipping & Delivery'>
          <p><strong>Processing:</strong> orders are packed within 1–2 days.</p>
          <p><strong>Delivery:</strong> 3–7 days for most Indian pin codes; remote areas may take longer.</p>
          <p><strong>Fees:</strong> FREE on orders of ₹499 or more, flat ₹75 below that. Cash on Delivery is available on all products at zero extra fee.</p>
          <p><strong>Tracking:</strong> a tracking link is shared by email/SMS once your order ships, and live status is always visible at <Link href='/account/orders' className='underline font-bold'>Account → Your Orders</Link>.</p>
          <p><strong>Lost or damaged in transit?</strong> Contact us within 48 hours of delivery (or expected delivery) with photos and your order ID — we replace or refund at no cost to you.</p>
        </Section>
        <Section id='returns' title='2 • Returns'>
          <p>Return requests must be raised within <strong>7 days of delivery</strong>. Items must be unused and unworn, with tags and original packaging/pouch intact. Keep your order ID or invoice ready — it is required to process any return.</p>
          <div>
            <p><strong>Non-returnable items:</strong></p>
            <ul className='list-disc pl-5 mt-1 flex flex-col gap-1'>
              <li>Earrings and other ear-worn accessories (hygiene)</li>
              <li>Items marked “Final Sale” or bought in clearance/flash sales</li>
              <li>Customised or made-to-order pieces</li>
            </ul>
          </div>
          <p>To start a return, email <strong>zevnueind@gmail.com</strong> or use <Link href='/account/orders' className='underline font-bold'>My Orders</Link> with your order ID and reason. We arrange reverse pickup where serviceable; otherwise you will be asked to self-ship to our warehouse address (shared at that time).</p>
        </Section>
        <Section id='refunds' title='3 • Refunds'>
          <ul className='list-disc pl-5 flex flex-col gap-1'>
            <li><strong>Where:</strong> refunds go to the original payment method (UPI, card, wallet). COD orders are refunded via bank transfer or store credit — your choice.</li>
            <li><strong>When:</strong> processed within 5–7 days of us receiving and quality-checking your return; bank/gateway posting may add a few extra days.</li>
            <li><strong>Deductions:</strong> change-of-mind returns bear return shipping where applicable. Defective, damaged or wrong items get a full refund with zero deductions — we cover shipping.</li>
            <li><strong>Store-credit bonus:</strong> choose store credit instead of a refund and get an extra 5% value.</li>
            <li><strong>Sale items</strong> are final and not refundable unless defective, damaged or wrong.</li>
          </ul>
        </Section>
        <Section id='exchanges' title='4 • Exchanges'>
          <p>Size, colour or design exchanges can be requested within 7 days of delivery, subject to stock. The first exchange is free; further exchanges on the same order carry a ₹75 shipping fee. If the requested piece is unavailable, we will offer a refund or store credit instead. Start one from <Link href='/account/orders' className='underline font-bold'>My Orders</Link> or email us.</p>
        </Section>
        <Section id='cancellation' title='5 • Cancellation'>
          <p>Cancel free of charge any time <strong>before your order ships</strong> — use the Cancel button under <Link href='/account/orders' className='underline font-bold'>My Orders</Link> or email <strong>zevnueind@gmail.com</strong> immediately. Once shipped, an order cannot be cancelled, but you can return it after delivery under the Returns rules above. If we ever cancel your order (pricing error, no stock, suspected fraud), you always get a full refund.</p>
        </Section>
        <div className='card-premium p-5'>
          <div className='font-bold'>Need help?</div>
          <p className='text-sm opacity-70 mt-1'>Support: <strong>care@zevnue.in</strong> (replies within 24 hours) • Policy & privacy queries: <strong>zevnueind@gmail.com</strong></p>
        </div>
      </div>
    </div>
  );
}
