import type { Product, Roast } from '@coffee/contracts';
import ethiopiaYirgacheffePhoto from '../assets/ethiopia-yirgacheffe.webp';
import kenyaNyeriAaPhoto from '../assets/kenya-nyeri-aa.webp';
import colombiaHuilaPhoto from '../assets/colombia-huila.webp';
import brazilCerradoPhoto from '../assets/brazil-cerrado.webp';
import guatemalaAntiguaPhoto from '../assets/guatemala-antigua.webp';
import costaRicaTarrazuPhoto from '../assets/costa-rica-tarrazu.webp';
import sumatraMandhelingPhoto from '../assets/sumatra-mandheling.webp';
import houseEspressoPhoto from '../assets/house-espresso.webp';
import peruCajamarcaPhoto from '../assets/peru-cajamarca.webp';
import decafMexicoPhoto from '../assets/decaf-mexico.webp';

type ProductSeed = Omit<Product, 'imageUrl'>;

const seeds: ProductSeed[] = [
  {
    id: 'ethiopia-yirgacheffe',
    name: 'Ethiopia Yirgacheffe',
    origin: 'Gedeo, Ethiopia',
    roast: 'light',
    tastingNotes: ['jasmine', 'bergamot', 'lemon'],
    priceCents: 1890,
    weightGrams: 250,
    description:
      'Washed heirloom varieties with a floral aroma and a tea-like body.',
  },
  {
    id: 'kenya-nyeri-aa',
    name: 'Kenya Nyeri AA',
    origin: 'Nyeri, Kenya',
    roast: 'light',
    tastingNotes: ['blackcurrant', 'grapefruit', 'cane sugar'],
    priceCents: 2150,
    weightGrams: 250,
    description:
      'SL28 and SL34 grown at altitude, bright and juicy with a long finish.',
  },
  {
    id: 'colombia-huila',
    name: 'Colombia Huila',
    origin: 'Huila, Colombia',
    roast: 'medium',
    tastingNotes: ['red apple', 'caramel', 'cocoa'],
    priceCents: 1650,
    weightGrams: 250,
    description:
      'A balanced everyday coffee from smallholder farms in southern Colombia.',
  },
  {
    id: 'brazil-cerrado',
    name: 'Brazil Cerrado Mineiro',
    origin: 'Minas Gerais, Brazil',
    roast: 'medium',
    tastingNotes: ['hazelnut', 'milk chocolate', 'toffee'],
    priceCents: 1450,
    weightGrams: 250,
    description:
      'Natural process, low acidity and a creamy body. Great for espresso.',
  },
  {
    id: 'guatemala-antigua',
    name: 'Guatemala Antigua',
    origin: 'Antigua, Guatemala',
    roast: 'medium',
    tastingNotes: ['orange zest', 'brown sugar', 'almond'],
    priceCents: 1750,
    weightGrams: 250,
    description:
      'Volcanic soil and cool nights give this coffee a sweet, clean cup.',
  },
  {
    id: 'costa-rica-tarrazu',
    name: 'Costa Rica Tarrazú',
    origin: 'Tarrazú, Costa Rica',
    roast: 'light',
    tastingNotes: ['honey', 'apricot', 'white grape'],
    priceCents: 1990,
    weightGrams: 250,
    description:
      'Honey process lot with a syrupy sweetness and gentle acidity.',
  },
  {
    id: 'sumatra-mandheling',
    name: 'Sumatra Mandheling',
    origin: 'North Sumatra, Indonesia',
    roast: 'dark',
    tastingNotes: ['cedar', 'dark chocolate', 'spice'],
    priceCents: 1690,
    weightGrams: 250,
    description: 'Wet-hulled, earthy and full-bodied with a lingering finish.',
  },
  {
    id: 'house-espresso',
    name: 'House Espresso Blend',
    origin: 'Brazil & Colombia',
    roast: 'dark',
    tastingNotes: ['cocoa', 'molasses', 'roasted nuts'],
    priceCents: 1390,
    weightGrams: 250,
    description:
      'Our go-to blend for milk drinks: rich crema and a sweet finish.',
  },
  {
    id: 'peru-cajamarca',
    name: 'Peru Cajamarca',
    origin: 'Cajamarca, Peru',
    roast: 'medium',
    tastingNotes: ['plum', 'panela', 'walnut'],
    priceCents: 1590,
    weightGrams: 250,
    description:
      'Organic, cooperative-grown coffee with a round, sweet profile.',
  },
  {
    id: 'decaf-mexico',
    name: 'Mexico Chiapas Decaf',
    origin: 'Chiapas, Mexico',
    roast: 'dark',
    tastingNotes: ['chocolate', 'malt', 'vanilla'],
    priceCents: 1550,
    weightGrams: 250,
    description:
      'Swiss Water decaffeinated, so you keep the flavor without the caffeine.',
  },
];

/** Photos from Unsplash (Unsplash License); credits in src/assets/CREDITS.md. */
const photos: Record<string, string> = {
  'ethiopia-yirgacheffe': ethiopiaYirgacheffePhoto,
  'kenya-nyeri-aa': kenyaNyeriAaPhoto,
  'colombia-huila': colombiaHuilaPhoto,
  'brazil-cerrado': brazilCerradoPhoto,
  'guatemala-antigua': guatemalaAntiguaPhoto,
  'costa-rica-tarrazu': costaRicaTarrazuPhoto,
  'sumatra-mandheling': sumatraMandhelingPhoto,
  'house-espresso': houseEspressoPhoto,
  'peru-cajamarca': peruCajamarcaPhoto,
  'decaf-mexico': decafMexicoPhoto,
};

export const products: readonly Product[] = seeds.map((seed) => {
  const imageUrl = photos[seed.id];
  if (!imageUrl) throw new Error(`Missing photo for product ${seed.id}`);
  return { ...seed, imageUrl };
});

export const roasts: readonly Roast[] = ['light', 'medium', 'dark'];

export function findProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
