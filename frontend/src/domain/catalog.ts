export const GENDERS = [
  { label: 'Women', value: 'WOMEN' as const },
  { label: 'Men', value: 'MEN' as const },
  { label: 'Boys', value: 'BOYS' as const },
  { label: 'Girls', value: 'GIRLS' as const },
]

export const PRODUCT_TYPES = [
  { label: 'T-Shirt', value: 'TSHIRT' as const },
  { label: 'Blouse', value: 'BLOUSE' as const },
  { label: 'Jeans', value: 'JEANS' as const },
  { label: 'Hoodie', value: 'HOODIE' as const },
  { label: 'Jacket', value: 'JACKET' as const },
  { label: 'Dress', value: 'DRESS' as const },
  { label: 'Skirt', value: 'SKIRT' as const },
  { label: 'Shorts', value: 'SHORTS' as const },
  { label: 'Shoes', value: 'SHOES' as const },
  { label: 'Sneakers', value: 'SNEAKERS' as const },
  { label: 'Boots', value: 'BOOTS' as const },
  { label: 'Sandals', value: 'SANDALS' as const },
  { label: 'Bag', value: 'BAG' as const },
  { label: 'Hat', value: 'HAT' as const },
  { label: 'Accessory', value: 'ACCESSORY' as const },
]

const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const SHOES_SIZES_EU = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46']

export function sizesForType(type?: string | null) {
  if (!type) return []
  if (['SHOES', 'SNEAKERS', 'BOOTS', 'SANDALS'].includes(type)) return SHOES_SIZES_EU
  return APPAREL_SIZES
}

