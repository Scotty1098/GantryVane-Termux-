export const CONTINENTS = ['North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania', 'Antarctica'] as const
export type Continent = (typeof CONTINENTS)[number]

const BY_ID: Record<string, Continent> = {
  '124': 'North America', '840': 'North America', '484': 'North America', '320': 'North America', '084': 'North America',
  '222': 'North America', '340': 'North America', '558': 'North America', '188': 'North America', '591': 'North America',
  '192': 'North America', '388': 'North America', '332': 'North America', '214': 'North America', '044': 'North America',
  '630': 'North America', '780': 'North America', '304': 'North America',
  '032': 'South America', '152': 'South America', '076': 'South America', '068': 'South America', '604': 'South America',
  '170': 'South America', '218': 'South America', '862': 'South America', '328': 'South America', '740': 'South America',
  '858': 'South America', '600': 'South America', '238': 'South America',
  '578': 'Europe', '752': 'Europe', '246': 'Europe', '208': 'Europe', '352': 'Europe', '826': 'Europe', '372': 'Europe',
  '250': 'Europe', '724': 'Europe', '620': 'Europe', '276': 'Europe', '528': 'Europe', '056': 'Europe', '442': 'Europe',
  '756': 'Europe', '040': 'Europe', '380': 'Europe', '300': 'Europe', '008': 'Europe', '191': 'Europe', '070': 'Europe',
  '688': 'Europe', '499': 'Europe', '807': 'Europe', '705': 'Europe', '703': 'Europe', '203': 'Europe', '348': 'Europe',
  '616': 'Europe', '642': 'Europe', '100': 'Europe', '498': 'Europe', '804': 'Europe', '112': 'Europe', '440': 'Europe',
  '428': 'Europe', '233': 'Europe', '643': 'Europe',
  '012': 'Africa', '504': 'Africa', '788': 'Africa', '434': 'Africa', '818': 'Africa', '729': 'Africa', '728': 'Africa',
  '231': 'Africa', '232': 'Africa', '262': 'Africa', '706': 'Africa', '404': 'Africa', '800': 'Africa', '646': 'Africa',
  '108': 'Africa', '834': 'Africa', '180': 'Africa', '178': 'Africa', '266': 'Africa', '226': 'Africa', '120': 'Africa',
  '140': 'Africa', '148': 'Africa', '562': 'Africa', '566': 'Africa', '204': 'Africa', '768': 'Africa', '288': 'Africa',
  '384': 'Africa', '324': 'Africa', '624': 'Africa', '694': 'Africa', '430': 'Africa', '854': 'Africa', '466': 'Africa',
  '478': 'Africa', '686': 'Africa', '270': 'Africa', '732': 'Africa', '710': 'Africa', '426': 'Africa', '748': 'Africa',
  '516': 'Africa', '072': 'Africa', '716': 'Africa', '894': 'Africa', '454': 'Africa', '508': 'Africa', '024': 'Africa',
  '450': 'Africa',
  '792': 'Asia', '196': 'Asia', '268': 'Asia', '051': 'Asia', '031': 'Asia', '760': 'Asia', '422': 'Asia', '376': 'Asia',
  '275': 'Asia', '400': 'Asia', '368': 'Asia', '364': 'Asia', '414': 'Asia', '682': 'Asia', '887': 'Asia', '512': 'Asia',
  '784': 'Asia', '634': 'Asia', '004': 'Asia', '586': 'Asia', '356': 'Asia', '050': 'Asia', '524': 'Asia', '064': 'Asia',
  '144': 'Asia', '156': 'Asia', '158': 'Asia', '496': 'Asia', '408': 'Asia', '410': 'Asia', '392': 'Asia', '398': 'Asia',
  '860': 'Asia', '795': 'Asia', '417': 'Asia', '762': 'Asia', '104': 'Asia', '764': 'Asia', '418': 'Asia',
  '116': 'Asia', '704': 'Asia', '458': 'Asia', '096': 'Asia', '360': 'Asia', '626': 'Asia', '608': 'Asia',
  '036': 'Oceania', '554': 'Oceania', '598': 'Oceania', '242': 'Oceania', '090': 'Oceania', '548': 'Oceania', '540': 'Oceania',
  '010': 'Antarctica', '260': 'Antarctica',
}

const BY_NAME: Record<string, Continent> = {
  'N. Cyprus': 'Asia',
  Somaliland: 'Africa',
  Kosovo: 'Europe',
}

export function continentFor(id: string | undefined, name: string): Continent {
  if (id && BY_ID[id]) return BY_ID[id]
  return BY_NAME[name] ?? 'Asia'
}

export const CONTINENT_COLOR: Record<Continent, string> = {
  'North America': '#6f9a62',
  'South America': '#3f8f62',
  Europe: '#7d9a58',
  Africa: '#c2a15a',
  Asia: '#8aa15a',
  Oceania: '#c4a15d',
  Antarctica: '#e7f3f8',
}

export type CountryGuide = {
  name: string
  atlasName: string
  continent: Continent
  capital: string
  lat: number
  lon: number
  languages: string
  greeting: string
  note: string
}

export const COUNTRY_GUIDE: CountryGuide[] = [
  { name: 'Canada', atlasName: 'Canada', continent: 'North America', capital: 'Ottawa', lat: 45.4, lon: -75.7, languages: 'English, French', greeting: 'Hello / Bonjour', note: 'A large northern country with boreal forest, tundra, and major hydroelectric rivers.' },
  { name: 'United States', atlasName: 'United States of America', continent: 'North America', capital: 'Washington, D.C.', lat: 38.9, lon: -77.0, languages: 'English', greeting: 'Hello', note: 'Spans many climates, from deserts in the southwest to forests and coasts.' },
  { name: 'Mexico', atlasName: 'Mexico', continent: 'North America', capital: 'Mexico City', lat: 19.4, lon: -99.1, languages: 'Spanish', greeting: 'Hola', note: 'High plateaus and coasts support cities, farms, and solar potential.' },
  { name: 'Guatemala', atlasName: 'Guatemala', continent: 'North America', capital: 'Guatemala City', lat: 14.6, lon: -90.5, languages: 'Spanish', greeting: 'Hola', note: 'Volcanic highlands and tropical lowlands sit close together.' },
  { name: 'Cuba', atlasName: 'Cuba', continent: 'North America', capital: 'Havana', lat: 23.1, lon: -82.4, languages: 'Spanish', greeting: 'Hola', note: 'A Caribbean island with a tropical climate and coastal ecosystems.' },
  { name: 'Brazil', atlasName: 'Brazil', continent: 'South America', capital: 'Brasília', lat: -15.8, lon: -47.9, languages: 'Portuguese', greeting: 'Olá', note: 'The Amazon basin is a major tropical rainforest and river system.' },
  { name: 'Argentina', atlasName: 'Argentina', continent: 'South America', capital: 'Buenos Aires', lat: -34.6, lon: -58.4, languages: 'Spanish', greeting: 'Hola', note: 'The Andes form the western edge, with plains and Patagonian steppe to the south.' },
  { name: 'Chile', atlasName: 'Chile', continent: 'South America', capital: 'Santiago', lat: -33.4, lon: -70.7, languages: 'Spanish', greeting: 'Hola', note: 'A long Pacific country with desert in the north and glaciers in the south.' },
  { name: 'Peru', atlasName: 'Peru', continent: 'South America', capital: 'Lima', lat: -12.0, lon: -77.0, languages: 'Spanish', greeting: 'Hola', note: 'Coastal desert, high Andes, and Amazon rainforest meet in one country.' },
  { name: 'Colombia', atlasName: 'Colombia', continent: 'South America', capital: 'Bogotá', lat: 4.7, lon: -74.1, languages: 'Spanish', greeting: 'Hola', note: 'Equatorial mountains and two ocean coasts create many habitats.' },
  { name: 'United Kingdom', atlasName: 'United Kingdom', continent: 'Europe', capital: 'London', lat: 51.5, lon: -0.1, languages: 'English', greeting: 'Hello', note: 'An island group with a mild maritime climate and dense coastal cities.' },
  { name: 'France', atlasName: 'France', continent: 'Europe', capital: 'Paris', lat: 48.9, lon: 2.4, languages: 'French', greeting: 'Bonjour', note: 'Atlantic, Mediterranean, and alpine regions support varied energy and farming.' },
  { name: 'Germany', atlasName: 'Germany', continent: 'Europe', capital: 'Berlin', lat: 52.5, lon: 13.4, languages: 'German', greeting: 'Hallo', note: 'A central European country with rivers, forests, and industrial cities.' },
  { name: 'Spain', atlasName: 'Spain', continent: 'Europe', capital: 'Madrid', lat: 40.4, lon: -3.7, languages: 'Spanish', greeting: 'Hola', note: 'A high central plateau and sunny south make solar energy a practical study topic.' },
  { name: 'Italy', atlasName: 'Italy', continent: 'Europe', capital: 'Rome', lat: 41.9, lon: 12.5, languages: 'Italian', greeting: 'Ciao', note: 'The peninsula runs from the Alps to the Mediterranean, with active volcanoes.' },
  { name: 'Portugal', atlasName: 'Portugal', continent: 'Europe', capital: 'Lisbon', lat: 38.7, lon: -9.1, languages: 'Portuguese', greeting: 'Olá', note: 'An Atlantic coast country with strong wind and solar resources.' },
  { name: 'Norway', atlasName: 'Norway', continent: 'Europe', capital: 'Oslo', lat: 59.9, lon: 10.8, languages: 'Norwegian', greeting: 'Hallo', note: 'Fjords, mountains, and high latitude shape hydropower and long winter nights.' },
  { name: 'Sweden', atlasName: 'Sweden', continent: 'Europe', capital: 'Stockholm', lat: 59.3, lon: 18.1, languages: 'Swedish', greeting: 'Hallo', note: 'Boreal forest and a long Baltic coast dominate the landscape.' },
  { name: 'Poland', atlasName: 'Poland', continent: 'Europe', capital: 'Warsaw', lat: 52.2, lon: 21.0, languages: 'Polish', greeting: 'Hallo', note: 'A mostly lowland country on the North European Plain.' },
  { name: 'Greece', atlasName: 'Greece', continent: 'Europe', capital: 'Athens', lat: 38.0, lon: 23.7, languages: 'Greek', greeting: 'Hello', note: 'Mountains and many islands create a dry-summer Mediterranean climate.' },
  { name: 'Egypt', atlasName: 'Egypt', continent: 'Africa', capital: 'Cairo', lat: 30.0, lon: 31.2, languages: 'Arabic', greeting: 'مرحبا', note: 'The Nile supports life across a mostly desert landscape.' },
  { name: 'Morocco', atlasName: 'Morocco', continent: 'Africa', capital: 'Rabat', lat: 34.0, lon: -6.8, languages: 'Arabic', greeting: 'مرحبا', note: 'Atlas mountains separate Atlantic and Mediterranean coasts from the Sahara.' },
  { name: 'Nigeria', atlasName: 'Nigeria', continent: 'Africa', capital: 'Abuja', lat: 9.1, lon: 7.5, languages: 'English', greeting: 'Hello', note: 'West African climates range from southern rainforest to northern savanna.' },
  { name: 'Kenya', atlasName: 'Kenya', continent: 'Africa', capital: 'Nairobi', lat: -1.3, lon: 36.8, languages: 'Swahili, English', greeting: 'Hello', note: 'The equator crosses highlands, savanna, and the Great Rift Valley.' },
  { name: 'South Africa', atlasName: 'South Africa', continent: 'Africa', capital: 'Pretoria', lat: -25.7, lon: 28.2, languages: 'English and other official languages', greeting: 'Hello', note: 'Plateaus, coasts, and dry western lands create varied habitats.' },
  { name: 'Ethiopia', atlasName: 'Ethiopia', continent: 'Africa', capital: 'Addis Ababa', lat: 9.0, lon: 38.7, languages: 'Amharic', greeting: 'Hello', note: 'Highland plateaus and the Rift Valley shape climate and rivers.' },
  { name: 'Ghana', atlasName: 'Ghana', continent: 'Africa', capital: 'Accra', lat: 5.6, lon: -0.2, languages: 'English', greeting: 'Hello', note: 'A Gulf of Guinea country with coastal savanna and inland forest.' },
  { name: 'India', atlasName: 'India', continent: 'Asia', capital: 'New Delhi', lat: 28.6, lon: 77.2, languages: 'Hindi, English', greeting: 'नमस्ते', note: 'Monsoon rains, the Himalaya, and a long coast shape water and energy planning.' },
  { name: 'China', atlasName: 'China', continent: 'Asia', capital: 'Beijing', lat: 39.9, lon: 116.4, languages: 'Mandarin Chinese', greeting: '你好', note: 'Climates range from western deserts and plateaus to humid eastern plains.' },
  { name: 'Japan', atlasName: 'Japan', continent: 'Asia', capital: 'Tokyo', lat: 35.7, lon: 139.7, languages: 'Japanese', greeting: 'こんにちは', note: 'A mountainous island arc on the Pacific Ring of Fire.' },
  { name: 'South Korea', atlasName: 'South Korea', continent: 'Asia', capital: 'Seoul', lat: 37.6, lon: 127.0, languages: 'Korean', greeting: '안녕하세요', note: 'A peninsula with mountains, seasonal monsoons, and dense coastal cities.' },
  { name: 'Indonesia', atlasName: 'Indonesia', continent: 'Asia', capital: 'Jakarta', lat: -6.2, lon: 106.8, languages: 'Indonesian', greeting: 'Hello', note: 'A vast equatorial archipelago with rainforest, volcanoes, and coral seas.' },
  { name: 'Saudi Arabia', atlasName: 'Saudi Arabia', continent: 'Asia', capital: 'Riyadh', lat: 24.7, lon: 46.7, languages: 'Arabic', greeting: 'مرحبا', note: 'Desert plateaus and strong sunlight make water and solar topics central.' },
  { name: 'Turkey', atlasName: 'Turkey', continent: 'Asia', capital: 'Ankara', lat: 39.9, lon: 32.9, languages: 'Turkish', greeting: 'Hello', note: 'The country spans southeastern Europe and western Asia across Anatolia.' },
  { name: 'Pakistan', atlasName: 'Pakistan', continent: 'Asia', capital: 'Islamabad', lat: 33.7, lon: 73.1, languages: 'Urdu, English', greeting: 'Hello', note: 'The Indus River and high northern mountains shape settlement and farming.' },
  { name: 'Thailand', atlasName: 'Thailand', continent: 'Asia', capital: 'Bangkok', lat: 13.8, lon: 100.5, languages: 'Thai', greeting: 'Hello', note: 'A tropical mainland country with a long gulf coast and monsoon seasons.' },
  { name: 'Australia', atlasName: 'Australia', continent: 'Oceania', capital: 'Canberra', lat: -35.3, lon: 149.1, languages: 'English', greeting: 'Hello', note: 'A dry continental interior is ringed by more humid coasts.' },
  { name: 'New Zealand', atlasName: 'New Zealand', continent: 'Oceania', capital: 'Wellington', lat: -41.3, lon: 174.8, languages: 'English, Māori', greeting: 'Hello', note: 'Two main islands with mountains, geothermal areas, and a maritime climate.' },
  { name: 'Papua New Guinea', atlasName: 'Papua New Guinea', continent: 'Oceania', capital: 'Port Moresby', lat: -9.4, lon: 147.2, languages: 'English and many local languages', greeting: 'Hello', note: 'Mountainous tropical terrain and rich coastal ecosystems.' },
  { name: 'Fiji', atlasName: 'Fiji', continent: 'Oceania', capital: 'Suva', lat: -18.1, lon: 178.4, languages: 'English, Fijian, Fiji Hindi', greeting: 'Hello', note: 'A South Pacific island group with reefs and volcanic islands.' },
  { name: 'Antarctica', atlasName: 'Antarctica', continent: 'Antarctica', capital: 'Research stations', lat: -82.0, lon: 0.0, languages: 'Research teams use many languages', greeting: 'Hello', note: 'A polar ice sheet with seasonal research stations. This is not a country capital in the usual sense.' },
  { name: 'Iceland', atlasName: 'Iceland', continent: 'Europe', capital: 'Reykjavík', lat: 64.1, lon: -21.9, languages: 'Icelandic', greeting: 'Hallo', note: 'A volcanic island with glaciers, geothermal energy, and long summer days.' },
  { name: 'Philippines', atlasName: 'Philippines', continent: 'Asia', capital: 'Manila', lat: 14.6, lon: 121.0, languages: 'Filipino, English', greeting: 'Hello', note: 'A tropical archipelago exposed to typhoons and rich marine habitats.' },
  { name: 'Vietnam', atlasName: 'Vietnam', continent: 'Asia', capital: 'Hanoi', lat: 21.0, lon: 105.8, languages: 'Vietnamese', greeting: 'Hello', note: 'A long coast, river deltas, and highland forests shape farming and cities.' },
  { name: 'Russia', atlasName: 'Russia', continent: 'Europe', capital: 'Moscow', lat: 55.8, lon: 37.6, languages: 'Russian', greeting: 'Здравствуйте', note: 'The country spans eastern Europe and northern Asia, with vast boreal forest.' },
  { name: 'Netherlands', atlasName: 'Netherlands', continent: 'Europe', capital: 'Amsterdam', lat: 52.4, lon: 4.9, languages: 'Dutch', greeting: 'Hallo', note: 'A low-lying North Sea country with canals, bikes, and careful water management.' },
  { name: 'Switzerland', atlasName: 'Switzerland', continent: 'Europe', capital: 'Bern', lat: 46.9, lon: 7.4, languages: 'German, French, Italian, Romansh', greeting: 'Hallo', note: 'An alpine country with mountain valleys, lakes, and hydropower.' },
]
