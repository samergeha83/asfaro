// Points for real money. Payment is not connected yet: `link` is the payment page of each pack, and it stays empty until a payment company is set up.
// Nothing here may give points without a confirmed payment.
export const PACKS = [
  { id: 'p1000', points: 1000, usd: 1.99, link: '' }, { id: 'p2000', points: 2000, usd: 2.99, link: '' }, { id: 'p3000', points: 3000, usd: 3.99, link: '' },
  { id: 'p5000', points: 5000, usd: 4.99, link: '' }, { id: 'ferrari', points: 5000, car: 'ferrari', usd: 9.99, link: '' }, { id: 'svr', points: 5000, car: 'svr', usd: 10.99, link: '' },
];
export const SHOW = PACKS.some((k) => k.link); // the Buy credits buttons stay hidden until payment works
