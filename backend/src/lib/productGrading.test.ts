import assert from 'node:assert/strict'
import test from 'node:test'
import { gradeConfigurationSchema, validateGradeCheckout, type GradingCheckoutGrade, type GradingCheckoutProduct } from './productGrading.js'

const localized = { en: 'Clear condition notes', sw: 'Maelezo ya hali' }
function grade(code: string) {
  return {
    code, name: `Option ${code}`, description: localized, priceKes: 1000, stock: 8,
    minimumOrderQuantity: 2, conditionDetails: localized, includedItems: ['Case'],
    warrantyDetails: { en: '', sw: '' }, returnConditions: localized, images: [],
  }
}

test('grade configuration supports flexible multi-grade definitions', () => {
  const result = gradeConfigurationSchema.safeParse({ enabled: true, grades: [grade('new'), grade('grade-a-plus')] })
  assert.equal(result.success, true)
})

test('grade configuration rejects duplicate codes and unsupported authenticity or counterfeit claims', () => {
  assert.equal(gradeConfigurationSchema.safeParse({ enabled: true, grades: [grade('a'), grade('a')] }).success, false)
  assert.equal(gradeConfigurationSchema.safeParse({
    enabled: true,
    grades: [{ ...grade('a'), description: { en: 'Guaranteed genuine', sw: '' } }],
  }).success, false)
  assert.equal(gradeConfigurationSchema.safeParse({
    enabled: true,
    grades: [{ ...grade('b'), conditionDetails: { en: 'Replica quality', sw: '' } }],
  }).success, false)
  assert.equal(gradeConfigurationSchema.safeParse({ enabled: true, grades: [{ ...grade('original'), name: 'Original / New' }] }).success, false)
  assert.equal(gradeConfigurationSchema.safeParse({
    enabled: true,
    grades: [{ ...grade('original'), name: 'Original / New', evidenceReference: 'https://evidence.example/item/123' }],
  }).success, true)
})

test('legacy product order lines retain the legacy price and stock path', () => {
  const products = new Map<string, GradingCheckoutProduct>([['legacy', { gradingEnabled: false, priceKes: 250, stock: 5 }]])
  const result = validateGradeCheckout([{ productId: 'legacy', quantity: 3 }], products, new Map())
  assert.deepEqual(result, { ok: true, unitPrices: [250] })
})

test('graded order lines use grade price and enforce grade ownership, approval, MOQ and stock', () => {
  const products = new Map<string, GradingCheckoutProduct>([['graded', { gradingEnabled: true, priceKes: 9999, stock: 0 }]])
  const approvedGrade: GradingCheckoutGrade = {
    productId: 'graded', gradeName: 'Grade A', priceKes: 1250, stock: 8,
    minimumOrderQuantity: 2, status: 'approved',
  }
  const grades = new Map<string, GradingCheckoutGrade>([['grade-1', approvedGrade]])

  assert.deepEqual(validateGradeCheckout([{ productId: 'graded', gradeId: 'grade-1', quantity: 2 }], products, grades), { ok: true, unitPrices: [1250] })
  assert.equal(validateGradeCheckout([{ productId: 'graded', quantity: 2 }], products, grades).ok, false)
  assert.equal(validateGradeCheckout([{ productId: 'other', gradeId: 'grade-1', quantity: 2 }], products, grades).ok, false)
  assert.equal(validateGradeCheckout([{ productId: 'graded', gradeId: 'grade-1', quantity: 1 }], products, grades).ok, false)
  assert.equal(validateGradeCheckout([{ productId: 'graded', gradeId: 'grade-1', quantity: 9 }], products, grades).ok, false)
  grades.set('grade-1', { ...approvedGrade, status: 'pending' })
  assert.equal(validateGradeCheckout([{ productId: 'graded', gradeId: 'grade-1', quantity: 2 }], products, grades).ok, false)
})
