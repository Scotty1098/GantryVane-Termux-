export type Wonder = {
  id: string
  name: string
  place: string
  country: string
  continent: string
  lat: number
  lon: number
  era: string
  note: string
  preservation: string
  honorary?: boolean
}

export const WONDERS: Wonder[] = [
  {
    id: 'giza',
    name: 'Great Pyramid of Giza',
    place: 'Giza',
    country: 'Egypt',
    continent: 'Africa',
    lat: 29.9792,
    lon: 31.1342,
    era: 'About 2560 BCE',
    note: 'Honorary 8th wonder and the only surviving Ancient Wonder. Built as a royal tomb complex with precise stone masonry.',
    preservation: 'A protected archaeological site. Visitors are asked to respect barriers, guides, and conservation rules.',
    honorary: true,
  },
  {
    id: 'wall',
    name: 'Great Wall of China',
    place: 'Northern China',
    country: 'China',
    continent: 'Asia',
    lat: 40.4319,
    lon: 116.5704,
    era: 'Main surviving sections largely Ming, 14th–17th centuries, with earlier origins',
    note: 'A long system of walls, passes, and beacon towers built across many centuries for defense and signaling.',
    preservation: 'Some sections are restored for visitors; remote stretches need careful erosion and masonry care.',
  },
  {
    id: 'petra',
    name: 'Petra',
    place: 'Ma’an Governorate',
    country: 'Jordan',
    continent: 'Asia',
    lat: 30.3285,
    lon: 35.4444,
    era: 'Nabataean peak around the 1st century BCE to 1st century CE',
    note: 'A rock-cut city with carved facades, water channels, and desert trade routes.',
    preservation: 'Sandstone facades are sensitive to water, salt, and visitor wear. Site rules protect the carvings.',
  },
  {
    id: 'colosseum',
    name: 'Colosseum',
    place: 'Rome',
    country: 'Italy',
    continent: 'Europe',
    lat: 41.8902,
    lon: 12.4922,
    era: 'Completed in 80 CE',
    note: 'A Roman amphitheater of concrete, stone, and vaulted corridors that once hosted large public spectacles.',
    preservation: 'Ongoing conservation addresses weathering, pollution, and structural monitoring.',
  },
  {
    id: 'chichen',
    name: 'Chichén Itzá',
    place: 'Yucatán',
    country: 'Mexico',
    continent: 'North America',
    lat: 20.6843,
    lon: -88.5678,
    era: 'Main civic-ceremonial growth about 600–1200 CE',
    note: 'A Maya city known for the stepped El Castillo pyramid, ball court, and astronomical alignments.',
    preservation: 'A UNESCO site. Climbing restrictions and path controls help protect the stonework.',
  },
  {
    id: 'machu',
    name: 'Machu Picchu',
    place: 'Cusco Region',
    country: 'Peru',
    continent: 'South America',
    lat: -13.1631,
    lon: -72.545,
    era: '15th century CE',
    note: 'An Inca mountain estate with terraces, stone buildings, and careful drainage on a steep ridge.',
    preservation: 'Visitor numbers, trail limits, and terrace maintenance protect the site and surrounding cloud forest.',
  },
  {
    id: 'redeemer',
    name: 'Christ the Redeemer',
    place: 'Rio de Janeiro',
    country: 'Brazil',
    continent: 'South America',
    lat: -22.9519,
    lon: -43.2105,
    era: 'Completed in 1931',
    note: 'An Art Deco statue of Jesus on Corcovado mountain, built with reinforced concrete and soapstone cladding.',
    preservation: 'Lightning protection, stone repair, and visitor access systems are part of ongoing care.',
  },
  {
    id: 'taj',
    name: 'Taj Mahal',
    place: 'Agra',
    country: 'India',
    continent: 'Asia',
    lat: 27.1751,
    lon: 78.0421,
    era: 'Completed in 1653',
    note: 'A Mughal marble mausoleum commissioned by Shah Jahan, with gardens, inlay work, and a reflecting pool.',
    preservation: 'Air quality, river moisture, and visitor management are central to marble conservation.',
  },
]

export function wonderById(id: string): Wonder | undefined {
  return WONDERS.find((item) => item.id === id)
}
