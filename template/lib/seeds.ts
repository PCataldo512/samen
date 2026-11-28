export const CATEGORIES = ['Vegetable', 'Herb', 'Flower', 'Fruit'] as const
export const SUN_LEVELS = ['Full sun', 'Partial shade', 'Shade'] as const
export const DIFFICULTIES = ['Easy', 'Moderate', 'Challenging'] as const
export const SEASONS = ['Spring', 'Summer', 'Fall'] as const
export const WATER_NEEDS = ['Low', 'Moderate', 'High'] as const
export const LIFECYCLES = ['Annual', 'Biennial', 'Perennial'] as const

export type Category = (typeof CATEGORIES)[number]
export type SunLevel = (typeof SUN_LEVELS)[number]
export type Difficulty = (typeof DIFFICULTIES)[number]
export type Season = (typeof SEASONS)[number]
export type WaterNeed = (typeof WATER_NEEDS)[number]
export type Lifecycle = (typeof LIFECYCLES)[number]

export type Seed = {
  slug: string
  name: string
  variety: string
  botanicalName: string
  family: string
  category: Category
  lifecycle: Lifecycle
  sun: SunLevel
  water: WaterNeed
  difficulty: Difficulty
  seasons: Season[]
  heirloom: boolean
  daysToGerminate: [number, number]
  daysToMaturity: [number, number]
  sowingDepth: string
  spacing: string
  height: string
  zones: string
  description: string
  tips: string[]
  companions: string[]
  /** Months are 1–12 */
  sowIndoors: number[]
  sowOutdoors: number[]
  harvest: number[]
  image: string
}

export const SEEDS: Seed[] = [
  {
    slug: 'brandywine-tomato',
    name: 'Tomato',
    variety: 'Brandywine',
    botanicalName: 'Solanum lycopersicum',
    family: 'Solanaceae',
    category: 'Vegetable',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'High',
    difficulty: 'Moderate',
    seasons: ['Spring', 'Summer'],
    heirloom: true,
    daysToGerminate: [6, 12],
    daysToMaturity: [80, 100],
    sowingDepth: '1/4 in (6 mm)',
    spacing: '24–36 in (60–90 cm)',
    height: '6–8 ft (indeterminate)',
    zones: '3–11 (as annual)',
    description:
      'A treasured Amish heirloom with large, pink-red beefsteak fruits and potato-leaf foliage. Known for rich, sweet, old-fashioned tomato flavor that is perfect for slicing.',
    tips: [
      'Start indoors 6–8 weeks before your last frost date.',
      'Stake or cage early — vines grow tall and fruits get heavy.',
      'Water deeply and consistently to prevent blossom-end rot.',
    ],
    companions: ['Basil', 'Marigold', 'Carrot', 'Lettuce'],
    sowIndoors: [2, 3, 4],
    sowOutdoors: [],
    harvest: [7, 8, 9],
    image: '/images/seeds/tomato.webp',
  },
  {
    slug: 'genovese-basil',
    name: 'Basil',
    variety: 'Genovese',
    botanicalName: 'Ocimum basilicum',
    family: 'Lamiaceae',
    category: 'Herb',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'Moderate',
    difficulty: 'Easy',
    seasons: ['Spring', 'Summer'],
    heirloom: true,
    daysToGerminate: [5, 10],
    daysToMaturity: [60, 70],
    sowingDepth: '1/8 in (3 mm)',
    spacing: '10–12 in (25–30 cm)',
    height: '18–24 in',
    zones: '10–11 (annual elsewhere)',
    description:
      'The classic Italian sweet basil with large, glossy, highly aromatic leaves. The essential herb for pesto and a natural partner for tomatoes in the garden and kitchen.',
    tips: [
      'Pinch flower buds to keep leaves tender and flavorful.',
      'Harvest from the top, just above a leaf pair, to encourage bushiness.',
      'Wait until nights stay above 50°F (10°C) before transplanting.',
    ],
    companions: ['Tomato', 'Pepper', 'Lettuce'],
    sowIndoors: [3, 4],
    sowOutdoors: [5, 6],
    harvest: [6, 7, 8, 9],
    image: '/images/seeds/basil.webp',
  },
  {
    slug: 'mammoth-sunflower',
    name: 'Sunflower',
    variety: 'Mammoth Grey Stripe',
    botanicalName: 'Helianthus annuus',
    family: 'Asteraceae',
    category: 'Flower',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'Moderate',
    difficulty: 'Easy',
    seasons: ['Spring', 'Summer'],
    heirloom: true,
    daysToGerminate: [7, 14],
    daysToMaturity: [80, 100],
    sowingDepth: '1 in (2.5 cm)',
    spacing: '18–24 in (45–60 cm)',
    height: '9–12 ft',
    zones: '2–11 (as annual)',
    description:
      'A towering giant with golden heads up to a foot across. Produces plump, striped seeds loved by birds and snackers alike. A cheerful favorite for children’s gardens.',
    tips: [
      'Direct sow after danger of frost — sunflowers dislike transplanting.',
      'Plant along a fence or north edge so they don’t shade smaller crops.',
      'Cover ripening heads with mesh to keep birds from the seeds.',
    ],
    companions: ['Cucumber', 'Pole beans', 'Squash'],
    sowIndoors: [],
    sowOutdoors: [4, 5, 6],
    harvest: [8, 9, 10],
    image: '/images/seeds/sunflower.webp',
  },
  {
    slug: 'danvers-carrot',
    name: 'Carrot',
    variety: 'Danvers 126',
    botanicalName: 'Daucus carota subsp. sativus',
    family: 'Apiaceae',
    category: 'Vegetable',
    lifecycle: 'Biennial',
    sun: 'Full sun',
    water: 'Moderate',
    difficulty: 'Moderate',
    seasons: ['Spring', 'Fall'],
    heirloom: true,
    daysToGerminate: [14, 21],
    daysToMaturity: [70, 75],
    sowingDepth: '1/4 in (6 mm)',
    spacing: '2–3 in (5–8 cm)',
    height: '12 in (tops)',
    zones: '3–10',
    description:
      'A dependable, deep-orange carrot with tapered 7-inch roots. Tolerant of heavier soils than longer varieties, with sweet flavor that deepens after a light frost.',
    tips: [
      'Keep the soil surface moist until seedlings emerge — they’re slow.',
      'Thin seedlings early to avoid crooked, crowded roots.',
      'Loosen soil 12 in deep and remove stones before sowing.',
    ],
    companions: ['Onion', 'Lettuce', 'Snap pea', 'Tomato'],
    sowIndoors: [],
    sowOutdoors: [3, 4, 5, 7, 8],
    harvest: [6, 7, 9, 10, 11],
    image: '/images/seeds/carrot.webp',
  },
  {
    slug: 'california-giant-zinnia',
    name: 'Zinnia',
    variety: 'California Giant',
    botanicalName: 'Zinnia elegans',
    family: 'Asteraceae',
    category: 'Flower',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'Low',
    difficulty: 'Easy',
    seasons: ['Spring', 'Summer'],
    heirloom: true,
    daysToGerminate: [5, 7],
    daysToMaturity: [75, 90],
    sowingDepth: '1/4 in (6 mm)',
    spacing: '12 in (30 cm)',
    height: '3–4 ft',
    zones: '2–11 (as annual)',
    description:
      'Big, dahlia-like blooms in a jubilant mix of coral, rose, gold, and scarlet. A long-lasting cut flower and a magnet for butterflies all summer long.',
    tips: [
      'The more you cut, the more they bloom.',
      'Water at the base to reduce powdery mildew.',
      'Give plants good airflow with generous spacing.',
    ],
    companions: ['Tomato', 'Squash', 'Cosmos'],
    sowIndoors: [4],
    sowOutdoors: [5, 6],
    harvest: [7, 8, 9, 10],
    image: '/images/seeds/zinnia.webp',
  },
  {
    slug: 'buttercrunch-lettuce',
    name: 'Lettuce',
    variety: 'Buttercrunch',
    botanicalName: 'Lactuca sativa',
    family: 'Asteraceae',
    category: 'Vegetable',
    lifecycle: 'Annual',
    sun: 'Partial shade',
    water: 'High',
    difficulty: 'Easy',
    seasons: ['Spring', 'Fall'],
    heirloom: false,
    daysToGerminate: [7, 10],
    daysToMaturity: [55, 65],
    sowingDepth: '1/8 in (3 mm)',
    spacing: '8–10 in (20–25 cm)',
    height: '6–8 in',
    zones: '4–9',
    description:
      'A tender butterhead lettuce forming loose, buttery-green rosettes with a sweet crunchy heart. Slow to bolt and forgiving in warmer weather.',
    tips: [
      'Sow small batches every 2–3 weeks for a steady harvest.',
      'Afternoon shade helps prevent bolting in early summer.',
      'Harvest in the cool of the morning for the crispest leaves.',
    ],
    companions: ['Carrot', 'Radish', 'Strawberry', 'Snap pea'],
    sowIndoors: [2, 3],
    sowOutdoors: [3, 4, 5, 8, 9],
    harvest: [5, 6, 10, 11],
    image: '/images/seeds/lettuce.webp',
  },
  {
    slug: 'slow-bolt-cilantro',
    name: 'Cilantro',
    variety: 'Slow Bolt',
    botanicalName: 'Coriandrum sativum',
    family: 'Apiaceae',
    category: 'Herb',
    lifecycle: 'Annual',
    sun: 'Partial shade',
    water: 'Moderate',
    difficulty: 'Easy',
    seasons: ['Spring', 'Fall'],
    heirloom: false,
    daysToGerminate: [7, 10],
    daysToMaturity: [50, 55],
    sowingDepth: '1/4 in (6 mm)',
    spacing: '6–8 in (15–20 cm)',
    height: '18–24 in',
    zones: '2–11 (as annual)',
    description:
      'Bright, citrusy leaves for salsas and curries, bred to hold off flowering longer than standard types. Let a few plants go to seed for homegrown coriander.',
    tips: [
      'Direct sow — cilantro develops a taproot and resents transplanting.',
      'Succession sow every 3 weeks during cool weather.',
      'Flowers attract beneficial insects like hoverflies.',
    ],
    companions: ['Lettuce', 'Spinach', 'Tomato'],
    sowIndoors: [],
    sowOutdoors: [3, 4, 5, 9],
    harvest: [5, 6, 10, 11],
    image: '/images/seeds/cilantro.webp',
  },
  {
    slug: 'alpine-strawberry',
    name: 'Strawberry',
    variety: 'Alpine Mignonette',
    botanicalName: 'Fragaria vesca',
    family: 'Rosaceae',
    category: 'Fruit',
    lifecycle: 'Perennial',
    sun: 'Partial shade',
    water: 'Moderate',
    difficulty: 'Challenging',
    seasons: ['Spring', 'Summer'],
    heirloom: true,
    daysToGerminate: [14, 30],
    daysToMaturity: [120, 150],
    sowingDepth: 'Surface sow',
    spacing: '10–12 in (25–30 cm)',
    height: '6–10 in',
    zones: '3–10',
    description:
      'Tiny, intensely fragrant berries on tidy, runnerless mounds. Fruits from early summer until frost and makes a charming edging plant for paths and containers.',
    tips: [
      'Cold-stratify seeds in the fridge for 2–4 weeks before sowing.',
      'Press seeds onto the soil surface — they need light to germinate.',
      'Be patient: germination is slow and uneven.',
    ],
    companions: ['Lettuce', 'Spinach', 'Borage'],
    sowIndoors: [1, 2, 3],
    sowOutdoors: [],
    harvest: [6, 7, 8, 9],
    image: '/images/seeds/strawberry.webp',
  },
  {
    slug: 'sugar-pie-pumpkin',
    name: 'Pumpkin',
    variety: 'Small Sugar Pie',
    botanicalName: 'Cucurbita pepo',
    family: 'Cucurbitaceae',
    category: 'Vegetable',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'High',
    difficulty: 'Moderate',
    seasons: ['Summer'],
    heirloom: true,
    daysToGerminate: [5, 10],
    daysToMaturity: [100, 110],
    sowingDepth: '1 in (2.5 cm)',
    spacing: '4–6 ft (1.2–1.8 m)',
    height: 'Vining, 10–15 ft spread',
    zones: '3–9',
    description:
      'Sweet, fine-grained 6–8 lb pumpkins prized by bakers for pies and soups. Smooth, deep orange skin and excellent storage qualities into winter.',
    tips: [
      'Sow on small mounds of compost-rich soil once soil is warm.',
      'Hand-pollinate early in the morning if fruit set is poor.',
      'Cure harvested pumpkins in the sun for 10 days before storing.',
    ],
    companions: ['Sunflower', 'Corn', 'Pole beans'],
    sowIndoors: [5],
    sowOutdoors: [5, 6],
    harvest: [9, 10],
    image: '/images/seeds/pumpkin.webp',
  },
  {
    slug: 'munstead-lavender',
    name: 'Lavender',
    variety: 'Munstead',
    botanicalName: 'Lavandula angustifolia',
    family: 'Lamiaceae',
    category: 'Herb',
    lifecycle: 'Perennial',
    sun: 'Full sun',
    water: 'Low',
    difficulty: 'Challenging',
    seasons: ['Spring'],
    heirloom: true,
    daysToGerminate: [14, 28],
    daysToMaturity: [100, 110],
    sowingDepth: 'Surface sow',
    spacing: '12–18 in (30–45 cm)',
    height: '12–18 in',
    zones: '5–9',
    description:
      'A compact English lavender with soft lilac-purple spikes and silvery foliage. Wonderfully fragrant for sachets, teas, and pollinator borders.',
    tips: [
      'Cold-stratify seeds for 3–4 weeks to improve germination.',
      'Plant in lean, sharply draining soil — avoid rich compost.',
      'Prune lightly after flowering to keep plants from going woody.',
    ],
    companions: ['Rosemary', 'Thyme', 'Cabbage'],
    sowIndoors: [1, 2, 3],
    sowOutdoors: [],
    harvest: [6, 7, 8],
    image: '/images/seeds/lavender.webp',
  },
  {
    slug: 'sugar-snap-pea',
    name: 'Snap Pea',
    variety: 'Sugar Snap',
    botanicalName: 'Pisum sativum',
    family: 'Fabaceae',
    category: 'Vegetable',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'Moderate',
    difficulty: 'Easy',
    seasons: ['Spring', 'Fall'],
    heirloom: false,
    daysToGerminate: [7, 14],
    daysToMaturity: [60, 70],
    sowingDepth: '1 in (2.5 cm)',
    spacing: '2 in (5 cm)',
    height: '5–6 ft (vining)',
    zones: '3–11',
    description:
      'Crisp, juicy pods that are eaten whole — sweet straight off the vine. An award-winning classic and one of the first crops of the spring garden.',
    tips: [
      'Sow as soon as the soil can be worked in early spring.',
      'Provide a trellis or netting at planting time.',
      'Pick every day or two at peak to keep vines producing.',
    ],
    companions: ['Carrot', 'Radish', 'Lettuce', 'Spinach'],
    sowIndoors: [],
    sowOutdoors: [3, 4, 8],
    harvest: [5, 6, 10],
    image: '/images/seeds/pea.webp',
  },
  {
    slug: 'sensation-cosmos',
    name: 'Cosmos',
    variety: 'Sensation Mix',
    botanicalName: 'Cosmos bipinnatus',
    family: 'Asteraceae',
    category: 'Flower',
    lifecycle: 'Annual',
    sun: 'Full sun',
    water: 'Low',
    difficulty: 'Easy',
    seasons: ['Spring', 'Summer'],
    heirloom: true,
    daysToGerminate: [7, 10],
    daysToMaturity: [75, 90],
    sowingDepth: '1/8 in (3 mm)',
    spacing: '12–18 in (30–45 cm)',
    height: '4–5 ft',
    zones: '2–11 (as annual)',
    description:
      'Airy, daisy-like flowers in shades of pink, rose, and white above lacy, fern-like foliage. Thrives on neglect and self-sows freely for next year.',
    tips: [
      'Skip the fertilizer — rich soil means more leaves, fewer flowers.',
      'Deadhead to extend blooming into autumn.',
      'Pinch young plants once to encourage branching.',
    ],
    companions: ['Zinnia', 'Tomato', 'Squash'],
    sowIndoors: [3, 4],
    sowOutdoors: [5, 6],
    harvest: [7, 8, 9, 10],
    image: '/images/seeds/cosmos.webp',
  },
]

export function getSeedBySlug(slug: string) {
  return SEEDS.find((seed) => seed.slug === slug)
}

export function formatRange([min, max]: [number, number]) {
  return min === max ? `${min}` : `${min}–${max}`
}

export const MONTH_LABELS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
