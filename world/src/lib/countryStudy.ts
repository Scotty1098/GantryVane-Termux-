import { COUNTRY_GUIDE, type Continent, type CountryGuide } from './countries'

export const INCOME_NOTE = 'Approximate educational classification'
export const INCOME_GROUPS = ['High', 'Upper-Middle', 'Lower-Middle', 'Low'] as const
export type IncomeGroup = (typeof INCOME_GROUPS)[number] | 'Not classified'

export type CountryCard = CountryGuide & {
  income: IncomeGroup
  strengths: string
  challenges: string
}

const STUDY: Record<string, { income: IncomeGroup; strengths: string; challenges: string }> = {
  Canada: { income: 'High', strengths: 'Public research universities, hydropower, and bilingual civic institutions.', challenges: 'Long distances and northern infrastructure make energy and transport planning complex.' },
  'United States': { income: 'High', strengths: 'Large research universities, diverse farms, and extensive engineering industries.', challenges: 'Infrastructure age, water stress in dry regions, and uneven local services remain planning topics.' },
  Mexico: { income: 'Upper-Middle', strengths: 'Manufacturing, solar potential, and rich regional food traditions.', challenges: 'Water access and reliable local infrastructure still vary between cities and rural areas.' },
  Guatemala: { income: 'Upper-Middle', strengths: 'Highland agriculture, textile crafts, and community markets.', challenges: 'Rural roads, clean water, and school materials remain everyday infrastructure topics.' },
  Cuba: { income: 'Upper-Middle', strengths: 'Public health training, music, and coastal ecology study.', challenges: 'Aging energy systems and import limits affect everyday services.' },
  Brazil: { income: 'Upper-Middle', strengths: 'Renewable electricity, agricultural science, and Amazon research.', challenges: 'Urban sanitation and forest protection require long-term public investment.' },
  Argentina: { income: 'Upper-Middle', strengths: 'Farm science, universities, and wind resources in Patagonia.', challenges: 'Economic swings can slow maintenance of transport and energy systems.' },
  Chile: { income: 'High', strengths: 'Astronomy sites, copper engineering, and solar deserts.', challenges: 'Long distances and earthquake readiness shape infrastructure design.' },
  Peru: { income: 'Upper-Middle', strengths: 'Andean farming knowledge, coastal fisheries, and heritage conservation.', challenges: 'Mountain roads and clean water access differ sharply by region.' },
  Colombia: { income: 'Upper-Middle', strengths: 'Biodiversity research, coffee cooperatives, and growing cities.', challenges: 'Rural connectivity and flood-ready drainage remain practical needs.' },
  'United Kingdom': { income: 'High', strengths: 'Universities, offshore wind, and public libraries.', challenges: 'Aging housing and flood defenses need continued maintenance.' },
  France: { income: 'High', strengths: 'Rail networks, nuclear and renewable power, and agricultural research.', challenges: 'Heat waves and rural service access are growing planning topics.' },
  Germany: { income: 'High', strengths: 'Engineering education, public transit, and industrial apprenticeships.', challenges: 'Energy transition and housing supply require coordinated investment.' },
  Spain: { income: 'High', strengths: 'Solar and wind deployment, rail, and regional food cultures.', challenges: 'Drought and rural depopulation affect water and local services.' },
  Italy: { income: 'High', strengths: 'Design, heritage conservation, and regional manufacturing.', challenges: 'Seismic safety and older infrastructure need steady upkeep.' },
  Portugal: { income: 'High', strengths: 'Wind and solar growth, maritime research, and compact cities.', challenges: 'Wildfire risk and inland water storage are seasonal challenges.' },
  Norway: { income: 'High', strengths: 'Hydropower, maritime engineering, and public welfare systems.', challenges: 'Long winters and remote coasts raise the cost of reliable services.' },
  Sweden: { income: 'High', strengths: 'Clean electricity, design, and open public data practices.', challenges: 'Northern distances and housing demand shape local planning.' },
  Poland: { income: 'High', strengths: 'Growing industry, universities, and rail modernization.', challenges: 'Air quality and energy transition remain active public projects.' },
  Greece: { income: 'High', strengths: 'Maritime trade, solar potential, and island communities.', challenges: 'Wildfire, water scarcity, and island logistics need careful planning.' },
  Egypt: { income: 'Lower-Middle', strengths: 'Nile agriculture, heritage conservation, and a large education system.', challenges: 'Water sharing, desert heat, and urban crowding shape daily infrastructure.' },
  Morocco: { income: 'Lower-Middle', strengths: 'Solar projects, craft traditions, and Atlantic-Mediterranean trade.', challenges: 'Rural water access and drought resilience remain practical priorities.' },
  Nigeria: { income: 'Lower-Middle', strengths: 'A large youth population, film and music industries, and growing tech hubs.', challenges: 'Reliable electricity, clean water, and school facilities vary widely by community.' },
  Kenya: { income: 'Lower-Middle', strengths: 'Mobile payments, wildlife science, and renewable geothermal power.', challenges: 'Rural electricity, water points, and climate-resilient farming remain everyday needs.' },
  'South Africa': { income: 'Upper-Middle', strengths: 'Universities, mining engineering, and constitutional civic institutions.', challenges: 'Electricity reliability and unequal local services remain public challenges.' },
  Ethiopia: { income: 'Low', strengths: 'Highland farming, coffee culture, airlines, and expanding higher education.', challenges: 'Rural electricity, clean water, and drought-ready farming need continued investment.' },
  Ghana: { income: 'Lower-Middle', strengths: 'Cocoa cooperatives, democratic institutions, and a growing digital sector.', challenges: 'Reliable power, sanitation, and rural school materials remain practical gaps.' },
  India: { income: 'Lower-Middle', strengths: 'Software services, space science, vaccines, and diverse languages.', challenges: 'Clean water, air quality, and rural infrastructure differ widely across states.' },
  China: { income: 'Upper-Middle', strengths: 'High-speed rail, manufacturing, and large renewable build-outs.', challenges: 'Water stress, air quality, and regional inequality remain planning issues.' },
  Japan: { income: 'High', strengths: 'Precision manufacturing, rail, and disaster preparedness.', challenges: 'Aging population and earthquake readiness shape public services.' },
  'South Korea': { income: 'High', strengths: 'Electronics, broadband, and dense public transit.', challenges: 'Housing costs and energy imports shape long-term planning.' },
  Indonesia: { income: 'Upper-Middle', strengths: 'Island cultures, geothermal energy, and marine biodiversity.', challenges: 'Inter-island transport, clean water, and disaster readiness vary by region.' },
  'Saudi Arabia': { income: 'High', strengths: 'Large solar potential, desalination engineering, and pilgrimage logistics.', challenges: 'Fresh water and extreme heat make efficiency a daily infrastructure topic.' },
  Turkey: { income: 'Upper-Middle', strengths: 'Manufacturing, agriculture, and a bridge between regions.', challenges: 'Earthquake safety and water management remain public priorities.' },
  Pakistan: { income: 'Lower-Middle', strengths: 'Indus irrigation knowledge, textiles, and a large young population.', challenges: 'Flood recovery, reliable power, and clean water remain everyday challenges.' },
  Thailand: { income: 'Upper-Middle', strengths: 'Food systems, tourism services, and regional manufacturing.', challenges: 'Flooding, urban congestion, and rural water access need steady planning.' },
  Australia: { income: 'High', strengths: 'Mining engineering, solar uptake, and research universities.', challenges: 'Drought, bushfire, and long distances shape infrastructure.' },
  'New Zealand': { income: 'High', strengths: 'Renewable electricity, agriculture science, and conservation programs.', challenges: 'Earthquake readiness and remote community services remain important.' },
  'Papua New Guinea': { income: 'Lower-Middle', strengths: 'Extraordinary linguistic diversity, forests, and community land knowledge.', challenges: 'Mountain terrain makes roads, clinics, and school access difficult.' },
  Fiji: { income: 'Upper-Middle', strengths: 'Ocean stewardship, tourism skills, and regional education hubs.', challenges: 'Cyclones, sea-level rise, and outer-island transport are ongoing challenges.' },
  Antarctica: { income: 'Not classified', strengths: 'International research stations cooperate on climate and astronomy.', challenges: 'Extreme cold and isolation make every supply trip a careful logistics task.' },
  Iceland: { income: 'High', strengths: 'Geothermal energy, fisheries science, and high literacy.', challenges: 'Volcanic and weather hazards require resilient local systems.' },
  Philippines: { income: 'Upper-Middle', strengths: 'Maritime skills, remittance networks, and disaster volunteer traditions.', challenges: 'Typhoons, island power, and clean water access remain practical challenges.' },
  Vietnam: { income: 'Upper-Middle', strengths: 'Rice farming innovation, manufacturing growth, and high school participation.', challenges: 'Delta flooding and urban air quality need continued investment.' },
  Russia: { income: 'High', strengths: 'Vast scientific institutions, rail across long distances, and energy resources.', challenges: 'Remote settlements and harsh winters make service delivery costly.' },
  Netherlands: { income: 'High', strengths: 'Water engineering, cycling networks, and dense public services.', challenges: 'Sea-level rise and crowded housing need long-term planning.' },
  Switzerland: { income: 'High', strengths: 'Alpine engineering, hydropower, and multilingual civic institutions.', challenges: 'Mountain transport and housing costs shape local services.' },
}

const EXTRA: CountryCard[] = [
  extra('Senegal', 'Senegal', 'Africa', 'Dakar', 14.7, -17.4, 'French, Wolof', 'Nanga def', 'Lower-Middle', 'Atlantic fisheries, music, and a growing digital services sector.', 'Coastal erosion, reliable power, and rural water points remain practical needs.'),
  extra('Madagascar', 'Madagascar', 'Africa', 'Antananarivo', -18.9, 47.5, 'Malagasy, French', 'Manao ahoana', 'Low', 'Unique wildlife, vanilla farming, and community forest knowledge.', 'Rural roads, clean water, and cyclone recovery remain everyday challenges.'),
  extra('Malawi', 'Malawi', 'Africa', 'Lilongwe', -13.96, 33.8, 'English, Chichewa', 'Moni', 'Low', 'Lake Malawi fisheries, smallholder farming, and community health volunteers.', 'Electricity access, clean water, and climate-resilient crops remain priorities.'),
  extra('Tanzania', 'Tanzania', 'Africa', 'Dodoma', -6.2, 35.7, 'Swahili, English', 'Habari', 'Lower-Middle', 'Swahili as a shared language, wildlife science, and growing cities.', 'Rural power, water points, and school materials still vary by district.'),
  extra('Uganda', 'Uganda', 'Africa', 'Kampala', 0.3, 32.6, 'English, Swahili', 'Hello', 'Low', 'Fertile farmland, university growth, and refugee-hosting communities.', 'Reliable electricity, clean water, and rural roads remain practical needs.'),
  extra('Rwanda', 'Rwanda', 'Africa', 'Kigali', -1.95, 30.1, 'Kinyarwanda, English, French', 'Muraho', 'Low', 'Hillside terracing, community health workers, and a growing services sector.', 'Land pressure, rural energy, and climate shocks remain planning topics.'),
  extra('Mozambique', 'Mozambique', 'Africa', 'Maputo', -25.97, 32.6, 'Portuguese', 'Olá', 'Low', 'Long Indian Ocean coast, ports, and community fisheries.', 'Cyclones, rural water, and transport links remain everyday challenges.'),
  extra('Zambia', 'Zambia', 'Africa', 'Lusaka', -15.4, 28.3, 'English', 'Hello', 'Lower-Middle', 'Hydropower, copper engineering, and regional universities.', 'Drought can reduce hydropower, and rural services remain uneven.'),
  extra('Mali', 'Mali', 'Africa', 'Bamako', 12.6, -8.0, 'French, Bambara', 'I ni ce', 'Low', 'Niger River farming, music, and historic manuscript traditions in Timbuktu.', 'Dry seasons, rural water, and school access remain practical challenges.'),
  extra('Burkina Faso', 'Burkina Faso', 'Africa', 'Ouagadougou', 12.4, -1.5, 'French, Mooré', 'Hello', 'Low', 'Cotton farming, film festivals, and community water committees.', 'Drought, rural electricity, and school materials remain everyday needs.'),
  extra('Sierra Leone', 'Sierra Leone', 'Africa', 'Freetown', 8.5, -13.2, 'English, Krio', 'Hello', 'Low', 'Coastal communities, diamond-free development efforts, and youth education.', 'Reliable power, clean water, and clinic access remain practical gaps.'),
  extra('Liberia', 'Liberia', 'Africa', 'Monrovia', 6.3, -10.8, 'English', 'Hello', 'Low', 'Coastal trade, community radio, and rebuilding public institutions.', 'Roads, electricity, and clean water remain everyday infrastructure topics.'),
  extra('Democratic Republic of the Congo', 'Dem. Rep. Congo', 'Africa', 'Kinshasa', -4.3, 15.3, 'French, Lingala', 'Mbote', 'Low', 'Congo River transport, forests, and a very large young population.', 'Distance, reliable power, and clean water make local services difficult.'),
  extra('Cameroon', 'Cameroon', 'Africa', 'Yaoundé', 3.9, 11.5, 'French, English', 'Hello', 'Lower-Middle', 'Bilingual institutions, diverse farms, and regional universities.', 'Rural roads and reliable electricity still vary by region.'),
  extra("Côte d'Ivoire", "Côte d'Ivoire", 'Africa', 'Yamoussoukro', 6.8, -5.3, 'French', 'Bonjour', 'Lower-Middle', 'Cocoa cooperatives, ports, and a growing urban services sector.', 'Rural water, power reliability, and school facilities remain practical needs.'),
  extra('Sudan', 'Sudan', 'Africa', 'Khartoum', 15.5, 32.6, 'Arabic, English', 'مرحبا', 'Low', 'Nile farming, universities, and long trading traditions.', 'Conflict recovery, water, and reliable services remain severe practical challenges.'),
  extra('South Sudan', 'S. Sudan', 'Africa', 'Juba', 4.9, 31.6, 'English', 'Hello', 'Low', 'Nile wetlands, cattle cultures, and community peacebuilding efforts.', 'Roads, clinics, clean water, and schools remain scarce in many areas.'),
  extra('Somalia', 'Somalia', 'Africa', 'Mogadishu', 2.0, 45.3, 'Somali, Arabic', 'Hello', 'Low', 'Indian Ocean ports, poetry, and livestock trade.', 'Drought, water, and reliable local services remain everyday challenges.'),
  extra('Zimbabwe', 'Zimbabwe', 'Africa', 'Harare', -17.8, 31.1, 'English, Shona, Ndebele', 'Hello', 'Lower-Middle', 'High literacy, farming knowledge, and heritage sites such as Great Zimbabwe.', 'Power reliability, water systems, and farm inputs remain practical needs.'),
  extra('Botswana', 'Botswana', 'Africa', 'Gaborone', -24.7, 25.9, 'English, Setswana', 'Dumela', 'Upper-Middle', 'Wildlife conservation, diamond stewardship, and stable public institutions.', 'Water scarcity and rural distances shape daily infrastructure.'),
  extra('Namibia', 'Namibia', 'Africa', 'Windhoek', -22.6, 17.1, 'English', 'Hello', 'Lower-Middle', 'Desert ecology, community conservancies, and solar potential.', 'Water scarcity and long distances remain practical challenges.'),
  extra('Angola', 'Angola', 'Africa', 'Luanda', -8.8, 13.2, 'Portuguese', 'Olá', 'Lower-Middle', 'Atlantic ports, hydropower potential, and postwar rebuilding.', 'Urban sanitation and rural services still need sustained investment.'),
  extra('Bangladesh', 'Bangladesh', 'Asia', 'Dhaka', 23.8, 90.4, 'Bengali', 'Hello', 'Lower-Middle', 'Garment skills, cyclone preparedness, and dense river agriculture.', 'Flooding, clean water, and urban crowding remain everyday challenges.'),
  extra('Nepal', 'Nepal', 'Asia', 'Kathmandu', 27.7, 85.3, 'Nepali', 'Namaste', 'Lower-Middle', 'Mountain communities, hydropower potential, and trekking livelihoods.', 'Landslides, rural roads, and earthquake recovery remain practical needs.'),
  extra('Cambodia', 'Cambodia', 'Asia', 'Phnom Penh', 11.6, 104.9, 'Khmer', 'Hello', 'Lower-Middle', 'Rice farming, garment work, and heritage conservation at Angkor.', 'Rural electricity, clean water, and school materials remain uneven.'),
  extra('Bolivia', 'Bolivia', 'South America', 'Sucre', -19.0, -65.3, 'Spanish, Quechua, Aymara', 'Hola', 'Lower-Middle', 'Highland farming, lithium resources, and Indigenous language communities.', 'Altitude, rural roads, and clean water access remain practical challenges.'),
  extra('Honduras', 'Honduras', 'North America', 'Tegucigalpa', 14.1, -87.2, 'Spanish', 'Hola', 'Lower-Middle', 'Coffee cooperatives, Caribbean coast communities, and remittance networks.', 'Storm recovery, rural water, and reliable power remain everyday needs.'),
  extra('Haiti', 'Haiti', 'North America', 'Port-au-Prince', 18.5, -72.3, 'Haitian Creole, French', 'Bonjou', 'Lower-Middle', 'Creole language and culture, farming communities, and strong local associations.', 'Earthquake and storm recovery, clean water, and reliable power remain urgent practical needs.'),
  extra('Nicaragua', 'Nicaragua', 'North America', 'Managua', 12.1, -86.3, 'Spanish', 'Hola', 'Lower-Middle', 'Lakes, coffee, and community agriculture.', 'Rural roads, water systems, and storm readiness remain practical topics.'),
  extra('Sri Lanka', 'Sri Lanka', 'Asia', 'Sri Jayawardenepura Kotte', 6.9, 79.9, 'Sinhala, Tamil', 'Hello', 'Upper-Middle', 'Tea, spices, high literacy, and Indian Ocean ports.', 'Debt recovery, power reliability, and flood drainage remain public challenges.'),
  extra('Myanmar', 'Myanmar', 'Asia', 'Naypyidaw', 19.8, 96.1, 'Burmese', 'Hello', 'Lower-Middle', 'River farming, monastic education traditions, and diverse ethnic communities.', 'Reliable services, roads, and school access remain uneven.'),
  extra('Laos', 'Laos', 'Asia', 'Vientiane', 18.0, 102.6, 'Lao', 'Sabaidee', 'Lower-Middle', 'Mekong communities, hydropower, and highland farming.', 'Rural roads, clean water, and unexploded ordnance clearance remain practical needs.'),
  extra('Solomon Islands', 'Solomon Is.', 'Oceania', 'Honiara', -9.4, 160.0, 'English and local languages', 'Hello', 'Lower-Middle', 'Ocean knowledge, community forestry, and island cultures.', 'Outer-island transport, power, and cyclone recovery remain everyday challenges.'),
  extra('Vanuatu', 'Vanuatu', 'Oceania', 'Port Vila', -17.7, 168.3, 'Bislama, English, French', 'Hello', 'Lower-Middle', 'Island languages, community disaster planning, and ocean livelihoods.', 'Cyclones, volcanic ash, and inter-island shipping remain practical challenges.'),
  extra('Uzbekistan', 'Uzbekistan', 'Asia', 'Tashkent', 41.3, 69.2, 'Uzbek', 'Hello', 'Lower-Middle', 'Silk Road cities, irrigated farming, and growing universities.', 'Water sharing and aging irrigation systems remain planning topics.'),
  extra('Jordan', 'Jordan', 'Asia', 'Amman', 31.95, 35.9, 'Arabic', 'مرحبا', 'Upper-Middle', 'Heritage care at Petra, water engineering, and refugee education efforts.', 'Water scarcity is a central everyday infrastructure challenge.'),
  extra('Jamaica', 'Jamaica', 'North America', 'Kingston', 18.0, -76.8, 'English, Jamaican Patois', 'Hello', 'Upper-Middle', 'Music, agriculture, and Caribbean education networks.', 'Hurricane readiness, water systems, and energy costs remain practical needs.'),
  extra('Ecuador', 'Ecuador', 'South America', 'Quito', -0.2, -78.5, 'Spanish', 'Hola', 'Upper-Middle', 'Andean and Amazon biodiversity, hydropower, and Indigenous communities.', 'Rural roads and clean water access still differ by region.'),
  extra('Paraguay', 'Paraguay', 'South America', 'Asunción', -25.3, -57.6, 'Spanish, Guarani', 'Hola', 'Upper-Middle', 'Bilingual Guarani-Spanish life and large hydropower exports.', 'Rural services and river transport remain practical planning topics.'),
  extra('El Salvador', 'El Salvador', 'North America', 'San Salvador', 13.7, -89.2, 'Spanish', 'Hola', 'Upper-Middle', 'Coffee, diaspora ties, and dense community networks.', 'Storm drainage, water access, and urban services remain everyday challenges.'),
  extra('Dominican Republic', 'Dominican Rep.', 'North America', 'Santo Domingo', 18.5, -69.9, 'Spanish', 'Hola', 'Upper-Middle', 'Tourism skills, agriculture, and Caribbean ports.', 'Hurricane readiness and reliable local power remain practical needs.'),
]

function extra(
  name: string,
  atlasName: string,
  continent: Continent,
  capital: string,
  lat: number,
  lon: number,
  languages: string,
  greeting: string,
  income: IncomeGroup,
  strengths: string,
  challenges: string,
): CountryCard {
  return {
    name,
    atlasName,
    continent,
    capital,
    lat,
    lon,
    languages,
    greeting,
    note: `${strengths} ${challenges}`,
    income,
    strengths,
    challenges,
  }
}

export const COUNTRY_CARDS: CountryCard[] = [
  ...COUNTRY_GUIDE.map((country) => {
    const study = STUDY[country.name] ?? {
      income: 'Not classified' as const,
      strengths: country.note,
      challenges: 'Local infrastructure needs differ by region and should be studied with current public sources.',
    }
    return { ...country, ...study }
  }),
  ...EXTRA,
]

export const BLUEPRINTS = ['Solar Microgrid', 'Clean Water Filtration', 'Offline School Library', 'Climate-Resilient Farming'] as const
