import { z } from 'zod'

const localizedTextSchema = z.object({
  en: z.string().trim().max(1000),
  sw: z.string().trim().max(1000),
}).strict()
const httpsUrlSchema = z.string().url().refine((value) => new URL(value).protocol === 'https:', 'Only HTTPS URLs are accepted.')

export const gradeInputSchema = z.object({
  code: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{0,39}$/),
  name: z.string().trim().min(1).max(80),
  description: localizedTextSchema,
  priceKes: z.number().int().positive(),
  stock: z.number().int().nonnegative(),
  minimumOrderQuantity: z.number().int().min(1).max(100).default(1),
  conditionDetails: localizedTextSchema,
  includedItems: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
  warrantyDetails: localizedTextSchema,
  returnConditions: localizedTextSchema,
  images: z.array(httpsUrlSchema).max(5).default([]),
  evidenceReference: httpsUrlSchema.optional(),
}).strict()

export const gradeConfigurationSchema = z.object({
  enabled: z.boolean(),
  grades: z.array(gradeInputSchema).max(8),
}).strict().superRefine((value, ctx) => {
  if (value.enabled && value.grades.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['grades'], message: 'Add at least one grade when grading is enabled.' })
  }
  const codes = value.grades.map((grade) => grade.code)
  if (new Set(codes).size !== codes.length) {
    ctx.addIssue({ code: 'custom', path: ['grades'], message: 'Grade codes must be unique for this product.' })
  }
  for (const grade of value.grades) {
    const content = [grade.name, grade.description.en, grade.description.sw, grade.conditionDetails.en,
      grade.conditionDetails.sw, ...grade.includedItems, grade.warrantyDetails.en,
      grade.warrantyDetails.sw, grade.returnConditions.en, grade.returnConditions.sw].join(' ')
    if (/\b(counterfeit|replica|fake|copy|mirror quality|1\s*:\s*1)\b/i.test(content)) {
      ctx.addIssue({ code: 'custom', path: ['grades'], message: 'Counterfeit or replica claims cannot be listed.' })
    }
    if (/\b(authentic|genuine|original|brand[- ]made|certified|official)\b/i.test(`${grade.name} ${content}`) && !grade.evidenceReference) {
      ctx.addIssue({ code: 'custom', path: ['grades'], message: 'Authenticity or certification claims need an evidence reference and operations review.' })
    }
  }
})

export type GradingCheckoutProduct = {
  gradingEnabled: boolean
  priceKes: number
  stock: number
}

export type GradingCheckoutGrade = {
  productId: string
  gradeName: string
  priceKes: number
  stock: number
  minimumOrderQuantity: number
  status: string
}

export type GradingCheckoutItem = {
  productId: string
  gradeId?: string
  quantity: number
}

export type GradeLineValidation =
  | { ok: true; unitPrices: number[] }
  | { ok: false; status: 400 | 409; error: string }

export function validateGradeCheckout(
  items: GradingCheckoutItem[],
  products: Map<string, GradingCheckoutProduct>,
  grades: Map<string, GradingCheckoutGrade>,
): GradeLineValidation {
  const unitPrices: number[] = []
  for (const item of items) {
    const product = products.get(item.productId)
    if (!product) return { ok: false, status: 409, error: 'One or more products are unavailable' }
    if (product.gradingEnabled && !item.gradeId) {
      return { ok: false, status: 409, error: 'Select an available grade for this product' }
    }
    if (!product.gradingEnabled && item.gradeId) {
      return { ok: false, status: 409, error: 'This product does not have an active grade selection' }
    }
    if (!item.gradeId) {
      if (item.quantity > product.stock) {
        return { ok: false, status: 409, error: `Insufficient stock for product ${item.productId}` }
      }
      unitPrices.push(product.priceKes)
      continue
    }

    const grade = grades.get(item.gradeId)
    if (!grade || grade.productId !== item.productId || grade.status !== 'approved') {
      return { ok: false, status: 409, error: 'One or more selected grades are unavailable' }
    }
    if (item.quantity < grade.minimumOrderQuantity) {
      return { ok: false, status: 400, error: `Minimum order for ${grade.gradeName} is ${grade.minimumOrderQuantity}` }
    }
    if (item.quantity > grade.stock) {
      return { ok: false, status: 409, error: `Insufficient stock for grade ${grade.gradeName}` }
    }
    unitPrices.push(grade.priceKes)
  }
  return { ok: true, unitPrices }
}
