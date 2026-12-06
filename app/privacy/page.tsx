export const metadata = { title: 'Privacy Policy — ZEVNUE' };

const ROWS = [
  { t: 'What we collect', d: 'Name, email, phone, shipping and billing address, and order history — only what is needed to run your orders.' },
  { t: 'Payments', d: 'Card/UPI details are processed securely by our payment partner. We never see or store your full payment credentials.' },
  { t: 'Cookies & recommendations', d: 'We use local storage for your bag, wishlist and theme, plus cookies to improve the site and personalise recommendations. Marketing emails/SMS go out only if you have opted in.' },
  { t: 'Sharing', d: 'Your data is shared only with delivery/logistics partners (to ship your order) and payment gateways (to process payment) — plus marketing tools only if you opted in. We never sell your personal data.' },
  { t: 'Your control', d: 'Ask for access, correction, export or deletion of your data any time at zevnueind@gmail.com or via Help & Support.' },
];

export default function PrivacyPage() {
  return (
    <div className='max-w-3xl mx-auto px-4 py-12'>
      <h1 className='font-display text-3xl font-black'>Privacy Policy</h1>
      <p className='text-sm opacity-60 mt-2'>Last updated: 10 September 2026</p>
      <div className='flex flex-col gap-3 mt-6'>
        {ROWS.map((r) => (
          <div key={r.t} className='card-premium p-5'>
            <div className='font-bold'>{r.t}</div>
            <div className='text-sm opacity-70 mt-1'>{r.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
