export type CategoryId = 'fashion' | 'electronics' | 'home' | 'beauty' | 'kids' | 'grocery'

export type Vendor = {
  id: string
  name: string
  owner: string
  city: string
  status: 'verified' | 'pending'
  trustScore: number | null
  sales: number
  since: string
  bio: { en: string; sw: string }
}

export type Review = {
  id: string
  author: string
  rating: number
  date: string
  text: { en: string; sw: string }
  verifiedPurchase?: boolean
  language?: 'en' | 'sw'
}

export type ProductQualityGrade = {
  id: string
  code: string
  name: string
  description: { en: string; sw: string }
  priceKes: number
  stock: number
  minimumOrderQuantity: number
  conditionDetails: { en: string; sw: string }
  includedItems: string[]
  warrantyDetails: { en: string; sw: string }
  returnConditions: { en: string; sw: string }
  images: string[]
}

export type Product = {
  id: string
  vendorId: string
  category: CategoryId
  priceKes: number
  stock: number
  rating: number
  reviewCount: number
  image: string
  popular: boolean
  name: { en: string; sw: string }
  description: { en: string; sw: string }
  reviews: Review[]
  gradingEnabled?: boolean
  qualityGrades?: ProductQualityGrade[]
}

export const vendors: Vendor[] = []

export const products: Product[] = []

export function getProduct(id: string) {
  return products.find((product) => product.id === id)
}

export function getVendor(id: string) {
  return vendors.find((vendor) => vendor.id === id)
}

export const areas: string[] = []

export const deliveryKes = 150
