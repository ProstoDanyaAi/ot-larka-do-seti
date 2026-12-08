export const PRODUCT_SKUS = [
  "milk-1",
  "bread-r",
  "water-05",
  "apple-k",
  "chips-s",
  "coffee-i",
  "juice-1",
  "yogurt-n",
] as const

export type ProductSku = (typeof PRODUCT_SKUS)[number]

export function skuFromProduct(
  product: { sku: string } | undefined,
): ProductSku | null {
  if (!product) return null
  if ((PRODUCT_SKUS as readonly string[]).includes(product.sku)) {
    return product.sku as ProductSku
  }
  return null
}

export const LOW_STOCK_THRESHOLD = 5