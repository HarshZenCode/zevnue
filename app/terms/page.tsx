import Link from 'next/link';

export const metadata = { title: 'Terms & Conditions — ZEVNUE' };

const ROWS = [
  { t: 'Products', d: 'Photos are indicative; minor handcrafted variations in colour and finish are normal. Actual colour may vary slightly with screen settings.' },
  { t: 'Pricing', d: 'Prices are in INR and inclusive of applicable taxes. Discounts and coupons cannot be combined unless stated.' },
  { t: 'Orders', d: 'We may cancel orders with incorrect pricing, unavailable stock or suspected fraud — always with a full refund.' },
  { t: 'Warranty', d: '1-year colour warranty against tarnish under normal use. Physical damage is excluded.' },
  { t: 'Misuse', d: 'Fake reviews, coupon abuse or payment fraud may lead to order cancellation and account suspension.' },
  { t: 'Intellectual property', d: 'All content, designs, photos and branding on ZEVNUE are our intellectual property and may not be copied or reproduced without permission.' },
  { t: 'Agreement & law', d: 'By using this website you agree to these Terms. They are governed by the laws of India, including the Consumer Protection (E-Commerce) Rules, 2020.' },
];

export default function TermsPage() {
  return (
    <div className='max-w-3xl mx-auto px-4 py-12'>
      <h1 className='font-display text-3xl font-black'>Terms & Conditions</h1>
      <p className='text-sm opacity-60 mt-2'>Last updated: 10 September 2026</p>
      <div className='flex flex-col gap-3 mt-6'>
        <div className='card-premium p-5'>
          <div className='font-bold'>Shipping, returns, refunds & cancellation</div>
          <div className='text-sm opacity-70 mt-1'>Delivery, returns, refunds, exchanges and cancellation are covered in detail on our <Link href='/shipping' className='underline font-bold'>Shipping, Returns & Refunds</Link> page — those rules form part of these Terms.</div>
        </div>
        {ROWS.map((r) => (
          <div key={r.t} className='card-premium p-5'>
            <div className='font-bold'>{r.t}</div>
            <div className='text-sm opacity-70 mt-1'>{r.d}</div>
          </div>
        ))}
        <div className='card-premium p-5'>
          <div className='font-bold'>Contact</div>
          <div className='text-sm opacity-70 mt-1'>Support: care@zevnue.in • Policy queries: zevnueind@gmail.com • ZEVNUE, Gijhore, Sector 53, Noida, UP – 201301, India • www.zevnue.com</div>
        </div>
      </div>
    </div>
  );
}
