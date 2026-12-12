export interface CouponLike {
  code: string; percentOff: number | null; amountOffKz: number | null;
  maxRedemptions: number | null; redeemed: number; expiresAt: Date | null; active: boolean;
}

export function couponProblem(c: CouponLike, now = new Date()): string | null {
  if (!c.active) return 'Cupão inativo';
  if (c.expiresAt && c.expiresAt <= now) return 'Cupão expirado';
  if (c.maxRedemptions != null && c.redeemed >= c.maxRedemptions) return 'Cupão esgotado';
  return null;
}

export function computePrice(listPriceKz: number, coupon?: Pick<CouponLike, 'percentOff' | 'amountOffKz'> | null) {
  let discount = 0;
  if (coupon?.percentOff) discount = Math.round((listPriceKz * coupon.percentOff) / 100);
  else if (coupon?.amountOffKz) discount = coupon.amountOffKz;
  discount = Math.min(Math.max(discount, 0), listPriceKz);
  return { listPriceKz, discountKz: discount, amountKz: listPriceKz - discount };
}
