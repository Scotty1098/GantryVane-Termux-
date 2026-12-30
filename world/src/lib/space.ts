export type SpaceBody = {
  id: string
  name: string
  category: string
  au: number
  km: string
  gravity: string
  day: string
  year: string
  climate: string
  note: string
  color: string
  radius: number
  orbit: number
}

export const SPACE_BODIES: SpaceBody[] = [
  { id: 'sun', name: 'Sun', category: 'Star', au: 0, km: '0', gravity: 'about 28 g', day: 'about 25 Earth days at the equator', year: 'not applicable', climate: 'A plasma star. The visible surface is about 5,500 °C.', note: 'Educational model only. The Sun is the energy source for the solar system.', color: '#f0b429', radius: 16, orbit: 0 },
  { id: 'mercury', name: 'Mercury', category: 'Rocky planet', au: 0.39, km: 'about 58 million km', gravity: '0.38 g', day: 'about 59 Earth days', year: '88 Earth days', climate: 'Almost no atmosphere. Surface temperatures swing from very hot to very cold.', note: 'A small cratered world close to the Sun.', color: '#b7b1a6', radius: 4, orbit: 36 },
  { id: 'venus', name: 'Venus', category: 'Rocky planet', au: 0.72, km: 'about 108 million km', gravity: '0.90 g', day: 'about 243 Earth days', year: '225 Earth days', climate: 'A thick carbon-dioxide atmosphere and a very hot surface.', note: 'Similar in size to Earth, with a dense cloud cover.', color: '#d8b56a', radius: 6, orbit: 52 },
  { id: 'earth', name: 'Earth', category: 'Rocky planet', au: 1, km: 'about 150 million km', gravity: '1 g', day: 'about 24 hours', year: '365.25 days', climate: 'Nitrogen-oxygen atmosphere, liquid water, and a protective magnetic field.', note: 'Open Globe View or Enter Brightvane from Earth.', color: '#3d8fd1', radius: 7, orbit: 72 },
  { id: 'moon', name: 'Moon', category: 'Natural satellite', au: 1, km: 'about 384,400 km from Earth', gravity: '0.17 g', day: 'about 27 Earth days', year: 'orbits Earth in about 27 days', climate: 'Almost no atmosphere. The surface is rock and dust.', note: 'Earth’s only natural satellite.', color: '#cfd6de', radius: 3, orbit: 0 },
  { id: 'station', name: 'Orbital Research Station', category: 'Generic low Earth orbit station', au: 1, km: 'a few hundred km above Earth', gravity: 'microgravity', day: 'orbits Earth about every 90 minutes', year: 'not applicable', climate: 'A sealed habitat in low Earth orbit.', note: 'A generic educational station. No agency logo or live spacecraft is shown.', color: '#9ad7ff', radius: 3, orbit: 0 },
  { id: 'mars', name: 'Mars', category: 'Rocky planet', au: 1.52, km: 'about 228 million km', gravity: '0.38 g', day: 'about 24.6 hours', year: '687 Earth days', climate: 'A thin carbon-dioxide atmosphere. Cold, with dust storms.', note: 'A rocky planet with polar caps and ancient river valleys.', color: '#c4653a', radius: 5, orbit: 98 },
  { id: 'belt', name: 'Asteroid Belt', category: 'Region', au: 2.7, km: 'between Mars and Jupiter', gravity: 'varies by body', day: 'varies', year: 'varies', climate: 'Mostly vacuum between rocky and metallic bodies.', note: 'A schematic belt, not a single destination surface.', color: '#8d8680', radius: 2, orbit: 122 },
  { id: 'jupiter', name: 'Jupiter', category: 'Gas giant', au: 5.2, km: 'about 778 million km', gravity: '2.53 g', day: 'about 10 hours', year: 'about 12 Earth years', climate: 'Hydrogen-helium atmosphere with powerful storms.', note: 'The largest planet, with many moons.', color: '#d2a679', radius: 12, orbit: 150 },
  { id: 'saturn', name: 'Saturn', category: 'Gas giant', au: 9.5, km: 'about 1.4 billion km', gravity: '1.07 g', day: 'about 11 hours', year: 'about 29 Earth years', climate: 'Hydrogen-helium atmosphere and a bright ring system.', note: 'The rings are ice and rock particles.', color: '#e0c48a', radius: 10, orbit: 178 },
  { id: 'uranus', name: 'Uranus', category: 'Ice giant', au: 19.2, km: 'about 2.9 billion km', gravity: '0.89 g', day: 'about 17 hours', year: 'about 84 Earth years', climate: 'Cold hydrogen, helium, and methane atmosphere. Rotates on its side.', note: 'An ice giant with a faint ring system.', color: '#8fd0d6', radius: 8, orbit: 206 },
  { id: 'neptune', name: 'Neptune', category: 'Ice giant', au: 30.1, km: 'about 4.5 billion km', gravity: '1.14 g', day: 'about 16 hours', year: 'about 165 Earth years', climate: 'Cold methane-rich atmosphere and very strong winds.', note: 'The outermost major planet in this schematic.', color: '#4d6fd6', radius: 8, orbit: 232 },
]

export function spaceBody(id: string): SpaceBody {
  return SPACE_BODIES.find((item) => item.id === id) ?? SPACE_BODIES[3]
}
