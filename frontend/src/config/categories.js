export const CATEGORY_ITEMS = [
  {
    name: 'Delivery',
    image: require('../../assets/categories/delivery.jpg'),
  },
  {
    name: 'Cleaning',
    image: require('../../assets/categories/cleaning.jpg'),
  },
  {
    name: 'Moving',
    image: require('../../assets/categories/moving.jpg'),
  },
  {
    name: 'Shopping',
    image: require('../../assets/categories/shopping.jpg'),
  },
  {
    name: 'Tech Help',
    image: require('../../assets/categories/tech-help.jpg'),
  },
  {
    name: 'Other',
    image: require('../../assets/categories/other.jpg'),
  },
];

const CATEGORY_MAP = Object.fromEntries(
  CATEGORY_ITEMS.map((item) => [item.name.toLowerCase(), item.image])
);

export function getCategoryImage(category) {
  if (!category) return CATEGORY_MAP.other;
  return CATEGORY_MAP[String(category).toLowerCase()] || CATEGORY_MAP.other;
}
