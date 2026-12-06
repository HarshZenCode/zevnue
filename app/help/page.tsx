import Link from 'next/link';

export const metadata = { title: 'Help & Support — ZEVNUE' };

const FAQS = [
  { q: 'Where is my order?', a: 'Orders are packed in 1–2 days and delivered in 3–7 days. Track it live at Account → Your Orders — a tracking link is also sent by email/SMS.' },
  { q: 'Do you offer Cash on Delivery?', a: 'Yes! COD is available on every product with zero extra fee.' },
  { q: 'Which payments do you accept?', a: 'Cash on Delivery (COD) only — pay in cash when your order arrives. No online payment, card or UPI details are collected.' },
  { q: 'What if my item arrives damaged, wrong or lost?', a: 'Tell us within 48 hours of delivery (or expected delivery) with photos and your order ID at care@zevnue.in — free replacement or full refund.' },
  { q: 'How do returns work?', a: 'Within 7 days of delivery: unused, unworn, tags and original packing intact. Earrings, final-sale and customised pieces are excluded. Start from My Orders or email zevnueind@gmail.com. Full rules on Shipping, Returns & Refunds.' },
  { q: 'When will I get my refund?', a: 'Within 5–7 days of quality check, to the original payment method. COD refunds go via bank transfer or store credit (your choice) — store credit earns an extra 5% bonus.' },
  { q: 'Can I cancel or exchange?', a: 'Cancel free any time before shipping from My Orders. Size/colour/design exchanges within 7 days of delivery — the first one is free.' },
  { q: 'Will the colour fade?', a: 'All pieces are tarnish-free with a 1-year colour warranty under normal use.' },
];

export default function HelpPage() {
  return (
    <div className='max-w-3xl mx-auto px-4 py-12'>
      <h1 className='font-display text-3xl font-black'>Help &amp; Support</h1>
      <p className='text-sm opacity-70 mt-2'>
        Still stuck? Write to <span className='font-bold'>care@zevnue.in</span> — we reply within 24 hours. Privacy/policy queries: <span className='font-bold'>zevnueind@gmail.com</span>.
      </p>
      <div className='flex flex-col gap-3 mt-6'>
        {FAQS.map((f) => (
          <details key={f.q} className='card-premium p-5 group'>
            <summary className='font-bold cursor-pointer'>{f.q}</summary>
            <p className='text-sm opacity-70 mt-2'>{f.a}</p>
          </details>
        ))}
      </div>
      <div className='flex flex-wrap gap-3 mt-6'>
        <Link href='/account/orders' className='btn-premium'>Track Order</Link>
        <Link href='/shipping' className='rounded-full border px-6 py-3 text-sm font-semibold'>Shipping Info</Link>
      </div>
    </div>
  );
}
