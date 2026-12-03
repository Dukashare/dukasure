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
}

export const vendors: Vendor[] = [
  {
    id: 'amina',
    name: 'Amina Studio',
    owner: 'Amina Wanjiku',
    city: 'Nairobi',
    status: 'verified',
    trustScore: 92,
    sales: 1280,
    since: '2023',
    bio: {
      en: 'Everyday fashion, photographed as it arrives and packed in Kilimani.',
      sw: 'Mitindo ya kila siku, ikipakiwa Kilimani.',
    },
  },
  {
    id: 'juma',
    name: 'Juma Electronics',
    owner: 'Juma Otieno',
    city: 'Nairobi',
    status: 'verified',
    trustScore: 88,
    sales: 860,
    since: '2022',
    bio: {
      en: 'Audio and small electronics, checked before dispatch.',
      sw: 'Vifaa vya kielektroniki vinakaguliwa kabla ya kusafirishwa.',
    },
  },
  {
    id: 'neema',
    name: 'Neema Home',
    owner: 'Neema Kariuki',
    city: 'Nairobi',
    status: 'verified',
    trustScore: 85,
    sales: 540,
    since: '2024',
    bio: {
      en: 'Lamps, tableware, and pieces for small Nairobi apartments.',
      sw: 'Taa, vyombo, na vifaa vya nyumba ndogo.',
    },
  },
  {
    id: 'lina',
    name: 'Lina Atelier',
    owner: 'Lina Mwangi',
    city: 'Mombasa',
    status: 'pending',
    trustScore: null,
    sales: 0,
    since: '2026',
    bio: {
      en: 'New home goods seller. Checkout stays closed until verification is complete.',
      sw: 'Muuzaji mpya. Malipo yamefungwa hadi ukaguzi ukamilike.',
    },
  },
]

export const products: Product[] = [
  {
    id: 'sneakers',
    vendorId: 'amina',
    category: 'fashion',
    priceKes: 2500,
    stock: 14,
    rating: 4.8,
    reviewCount: 126,
    image: '/media/sneakers.svg',
    popular: true,
    name: { en: 'Everyday sneakers', sw: 'Viatu vya kila siku' },
    description: {
      en: 'A light everyday pair with a cushioned sole. Illustrative listing for the Dukasure buyer flow.',
      sw: 'Viatu vya kila siku vyenye soli laini. Orodha ya mfano kwa mtiririko wa mnunuzi.',
    },
    reviews: [
      {
        id: 'r1',
        author: 'Brian O.',
        rating: 5,
        date: '12 Nov 2026',
        text: {
          en: 'Matched the photos. Payment stayed held until I confirmed delivery.',
          sw: 'Yalilingana na picha. Malipo yalibaki yamehifadhiwa hadi nithibitishe.',
        },
      },
      {
        id: 'r2',
        author: 'Faith M.',
        rating: 4,
        date: '2 Nov 2026',
        text: {
          en: 'Comfortable for walking. The rider asked for the delivery code.',
          sw: 'Ni starehe kwa kutembea. Mleta bidhaa aliuliza msimbo.',
        },
      },
    ],
  },
  {
    id: 'headphones',
    vendorId: 'juma',
    category: 'electronics',
    priceKes: 3800,
    stock: 8,
    rating: 4.7,
    reviewCount: 89,
    image: '/media/headphones.jpg',
    popular: true,
    name: { en: 'Wireless headphones', sw: 'Vipokea sauti visivyo na waya' },
    description: {
      en: 'Over-ear wireless headphones for commuting. Funds stay in escrow until you confirm receipt.',
      sw: 'Vipokea sauti vya masikioni. Fedha hubaki kwenye escrow hadi uthibitishe umepokea.',
    },
    reviews: [
      {
        id: 'r3',
        author: 'Kevin N.',
        rating: 5,
        date: '20 Nov 2026',
        text: {
          en: 'Packed well. I released payment after checking both ear cups.',
          sw: 'Vilipakiwa vizuri. Nilitoa malipo baada ya kukagua.',
        },
      },
    ],
  },
  {
    id: 'shirt',
    vendorId: 'amina',
    category: 'fashion',
    priceKes: 1800,
    stock: 6,
    rating: 4.6,
    reviewCount: 41,
    image: '/media/shirt.jpg',
    popular: true,
    name: { en: 'Chambray shirt', sw: 'Shati la chambray' },
    description: {
      en: 'A light chambray shirt with a small heart print. Cut for warm afternoons.',
      sw: 'Shati jepesi la chambray lenye michoro midogo ya mioyo.',
    },
    reviews: [
      {
        id: 'r4',
        author: 'Asha K.',
        rating: 5,
        date: '8 Oct 2026',
        text: { en: 'True to the photo and the size note.', sw: 'Linalingana na picha na maelezo ya saizi.' },
      },
    ],
  },
  {
    id: 'lamp',
    vendorId: 'neema',
    category: 'home',
    priceKes: 4200,
    stock: 4,
    rating: 4.9,
    reviewCount: 33,
    image: '/media/lamp.jpg',
    popular: true,
    name: { en: 'Matte task lamp', sw: 'Taa ya kazi' },
    description: {
      en: 'A matte metal floor lamp for a desk corner. The stand arrives in two pieces.',
      sw: 'Taa ya chuma kwa kona ya dawati. Msimamo unakuja kwa vipande viwili.',
    },
    reviews: [
      {
        id: 'r5',
        author: 'Peter W.',
        rating: 5,
        date: '18 Sep 2026',
        text: { en: 'Solid stand. Delivery code worked on the first try.', sw: 'Msimamo imara. Msimbo ulifanya kazi mara ya kwanza.' },
      },
    ],
  },
  {
    id: 'mug',
    vendorId: 'neema',
    category: 'home',
    priceKes: 900,
    stock: 22,
    rating: 4.5,
    reviewCount: 18,
    image: '/media/kettle.jpg',
    popular: false,
    name: { en: 'Stoneware mug', sw: 'Kikombe cha kauri' },
    description: {
      en: 'A plain stoneware mug. Sold as a single piece.',
      sw: 'Kikombe cha kauri kisicho na muundo. Kinauzwa kimoja.',
    },
    reviews: [],
  },
  {
    id: 'arc-lamp',
    vendorId: 'neema',
    category: 'home',
    priceKes: 6400,
    stock: 2,
    rating: 4.8,
    reviewCount: 11,
    image: '/media/basket.jpg',
    popular: false,
    name: { en: 'Arc floor lamp', sw: 'Taa ya sakafu' },
    description: {
      en: 'A tall arc lamp for a reading corner. Only two are in stock.',
      sw: 'Taa ndefu kwa kona ya kusomea. Vimebaki viwili tu.',
    },
    reviews: [],
  },
  {
    id: 'speaker',
    vendorId: 'juma',
    category: 'electronics',
    priceKes: 3100,
    stock: 9,
    rating: 4.4,
    reviewCount: 27,
    image: '/media/speaker.svg',
    popular: false,
    name: { en: 'Portable speaker', sw: 'Spika ya kubebeka' },
    description: {
      en: 'A small rechargeable speaker. Illustrative listing, not a live catalogue item.',
      sw: 'Spika ndogo inayochajiwa. Orodha ya mfano, si bidhaa hai.',
    },
    reviews: [],
  },
  {
    id: 'tray',
    vendorId: 'lina',
    category: 'home',
    priceKes: 1500,
    stock: 5,
    rating: 0,
    reviewCount: 0,
    image: '/media/tray.svg',
    popular: false,
    name: { en: 'Woven serving tray', sw: 'Trei ya kusuka' },
    description: {
      en: 'A woven tray from a seller who is still under review. You can browse it, not pay for it yet.',
      sw: 'Trei kutoka kwa muuzaji ambaye bado anakaguliwa. Unaweza kuitazama, si kulipa bado.',
    },
    reviews: [],
  },
]

export function getProduct(id: string) {
  return products.find((product) => product.id === id)
}

export function getVendor(id: string) {
  return vendors.find((vendor) => vendor.id === id)
}

export const areas = ['Kilimani', 'Westlands', 'Parklands', 'Eastleigh', 'Kisumu CBD', 'Mombasa Island']

export const deliveryKes = 150
