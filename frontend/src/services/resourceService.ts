
export type ResourceCategory =
  | 'Recycling'
  | 'Energy'
  | 'Food'
  | 'Transportation'

export type ResourceType = 'Article' | 'Guide' | 'Update'

export type Resource = {
  id: string
  title: string
  description: string
  content: string
  category: ResourceCategory
  type: ResourceType
  readTime: number
  image: string
  publishedAt: string
  featured: boolean
  recommended: boolean
}

export type ResourcePageData = {
  resources: Resource[]
}

const mockResources: Resource[] = [
  {
    id: 'recycling-basics',
    title: 'A better way to sort waste',
    description: 'Learn how to separate everyday waste and avoid common recycling mistakes.',
    content: `Recycling starts with knowing what belongs in each bin.

Separate recyclable materials such as paper, cardboard, metal cans, and suitable plastic containers from general waste.

Before recycling containers, empty them and remove leftover food or liquid. Keep paper and cardboard dry, and check your local recycling guidelines because accepted materials can vary.

Remember: when in doubt, check before placing an item in the recycling bin.`,
    category: 'Recycling',
    type: 'Guide',
    readTime: 5,
    image: '♻️',
    publishedAt: '2026-12-01',
    featured: true,
    recommended: true,
  },
  {
    id: 'save-energy-home',
    title: 'Saving energy at home',
    description: 'Small changes to your daily routine can reduce unnecessary electricity use.',
    content: `Saving energy does not always require expensive equipment.

Turn off lights when leaving an empty room, unplug chargers when they are not in use, and make use of natural daylight.

When using air conditioning, choose a comfortable temperature instead of setting it unnecessarily low. Clean filters regularly to help appliances operate efficiently.

Small actions become more effective when they are practiced consistently.`,
    category: 'Energy',
    type: 'Article',
    readTime: 4,
    image: '💡',
    publishedAt: '2026-11-29',
    featured: true,
    recommended: true,
  },
  {
    id: 'food-waste',
    title: 'Making the most of your food',
    description: 'Simple ways to plan meals, store ingredients, and reduce food waste.',
    content: `Food waste can often be reduced before food even reaches the kitchen.

Plan meals before shopping, make a shopping list, and buy quantities that you can realistically use.

Store ingredients properly and place food that should be used soon where it is easy to see.

Leftovers can become ingredients for another meal. Before throwing something away, consider whether it can still be safely used.`,
    category: 'Food',
    type: 'Guide',
    readTime: 6,
    image: '🥬',
    publishedAt: '2026-11-27',
    featured: false,
    recommended: true,
  },
  {
    id: 'sustainable-transport',
    title: 'Rethinking everyday travel',
    description: 'Explore walking, cycling, and public transportation for shorter journeys.',
    content: `The way we travel affects energy use and emissions.

For suitable short journeys, consider walking or cycling. Public transportation can also reduce the number of individual vehicles needed on the road.

Planning several errands into one trip may help avoid unnecessary journeys.

Choose options that are practical and safe for your circumstances.`,
    category: 'Transportation',
    type: 'Article',
    readTime: 4,
    image: '🚲',
    publishedAt: '2026-11-24',
    featured: false,
    recommended: false,
  },
  {
    id: 'reusable-items',
    title: 'Everyday reusable alternatives',
    description: 'Discover practical reusable items that can replace common disposable products.',
    content: `Reusable products can help reduce the amount of single-use waste we create.

A reusable water bottle, shopping bag, or food container can be useful alternatives to disposable products.

Start with items you already use frequently. There is no need to replace everything at once.

The most sustainable choice is often the one you can use regularly and maintain for a long time.`,
    category: 'Recycling',
    type: 'Article',
    readTime: 3,
    image: '🛍️',
    publishedAt: '2026-11-22',
    featured: false,
    recommended: false,
  },
  {
    id: 'green-habit-update',
    title: 'Welcome to Green Habit resources',
    description: 'A quick introduction to the learning materials available in Green Habit.',
    content: `Welcome to the Green Habit resource library.

Here you can explore educational articles, practical guides, and updates about sustainable consumption.

Use the categories and search bar to find information related to your interests.

Learning is a continuous process. Start with one topic and explore at your own pace.`,
    category: 'Food',
    type: 'Update',
    readTime: 2,
    image: '🌱',
    publishedAt: '2026-11-20',
    featured: false,
    recommended: false,
  },
]

export async function getResources(): Promise<ResourcePageData> {
  await new Promise(resolve => setTimeout(resolve, 250))

  return {
    resources: [...mockResources].sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() -
        new Date(a.publishedAt).getTime()
    ),
  }
}

export async function getResourceById(
  id: string
): Promise<Resource | null> {
  await new Promise(resolve => setTimeout(resolve, 150))

  return mockResources.find(resource => resource.id === id) ?? null
}
