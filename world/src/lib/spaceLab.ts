export const SPACE_TAB_NOTE = 'Educational astronomy and a shared local Space View. Established physics stays separate from hypotheses and from fictional Other Worlds. No agency or company affiliation is claimed.'

export type TravelBody = {
  id: string
  name: string
  gravityG: number
  escapeKms: number
  distanceKm: number
}

export const TRAVEL_BODIES: TravelBody[] = [
  { id: 'mercury', name: 'Mercury', gravityG: 0.38, escapeKms: 4.25, distanceKm: 91_700_000 },
  { id: 'venus', name: 'Venus', gravityG: 0.9, escapeKms: 10.36, distanceKm: 41_400_000 },
  { id: 'earth', name: 'Earth', gravityG: 1, escapeKms: 11.19, distanceKm: 0 },
  { id: 'moon', name: 'Moon', gravityG: 0.17, escapeKms: 2.38, distanceKm: 384_400 },
  { id: 'mars', name: 'Mars', gravityG: 0.38, escapeKms: 5.03, distanceKm: 78_300_000 },
  { id: 'ceres', name: 'Ceres', gravityG: 0.029, escapeKms: 0.51, distanceKm: 263_000_000 },
  { id: 'jupiter', name: 'Jupiter', gravityG: 2.53, escapeKms: 59.5, distanceKm: 628_700_000 },
  { id: 'saturn', name: 'Saturn', gravityG: 1.07, escapeKms: 35.5, distanceKm: 1_275_000_000 },
  { id: 'uranus', name: 'Uranus', gravityG: 0.89, escapeKms: 21.3, distanceKm: 2_723_000_000 },
  { id: 'neptune', name: 'Neptune', gravityG: 1.14, escapeKms: 23.5, distanceKm: 4_351_000_000 },
  { id: 'pluto', name: 'Pluto', gravityG: 0.063, escapeKms: 1.21, distanceKm: 4_280_000_000 },
]

export function travelCompare(massKg: number, speedKms: number): { rows: { name: string; weightN: number; escapeKms: number; distanceKm: number; hours: number | null }[] } | { error: string } {
  if (!Number.isFinite(massKg) || !Number.isFinite(speedKms)) return { error: 'Enter finite numbers.' }
  if (massKg <= 0 || speedKms <= 0) return { error: 'Mass and cruise speed must be greater than zero.' }
  const rows = TRAVEL_BODIES.map((body) => {
    const weightN = massKg * body.gravityG * 9.80665
    const hours = body.distanceKm === 0 ? 0 : body.distanceKm / (speedKms * 3600)
    return { name: body.name, weightN, escapeKms: body.escapeKms, distanceKm: body.distanceKm, hours: Number.isFinite(hours) ? hours : null }
  })
  if (rows.some((row) => !Number.isFinite(row.weightN) || row.hours === null)) return { error: 'The travel result overflowed.' }
  return { rows }
}

export const ORBIT_CARDS = [
  { id: 'leo', title: 'LEO', body: 'Low Earth orbit is a few hundred kilometers up. Period is about 90 minutes. Generic satellites use it for Earth observation and research.' },
  { id: 'meo', title: 'MEO', body: 'Medium Earth orbit sits between LEO and GEO. Navigation constellations often use this band. Period is several hours.' },
  { id: 'geo', title: 'GEO', body: 'Geostationary orbit is about 35,786 km above Earth. A satellite there matches Earth’s rotation and stays over one longitude.' },
  { id: 'polar', title: 'Polar / Sun-synchronous', body: 'A polar orbit passes near both poles. A sun-synchronous orbit keeps a similar local solar time on each pass, useful for imaging.' },
  { id: 'l1', title: 'L1', body: 'L1 lies between Earth and the Sun. A generic observatory can watch the Sun from there. It is an unstable balance point and needs station-keeping.' },
  { id: 'l2', title: 'L2', body: 'L2 lies beyond Earth, away from the Sun. Deep-space telescopes conceptually use this region for a stable cold view.' },
  { id: 'l3', title: 'L3', body: 'L3 is on the far side of the Sun from Earth. It is an educational Lagrange point, not a current destination in this prototype.' },
  { id: 'l4', title: 'L4', body: 'L4 leads Earth by 60 degrees in its orbit. Trojan regions are more stable than L1, L2, or L3.' },
  { id: 'l5', title: 'L5', body: 'L5 trails Earth by 60 degrees. Like L4, it is a more stable Lagrange region in the simplified three-body picture.' },
]

export const ASTRO_LIBRARY = [
  { id: 'stars', category: 'Stars & Stellar Evolution', title: 'Stars and stellar evolution', stance: 'Confirmed Fact', body: 'Stars fuse hydrogen in their cores. Mass sets lifetime and endpoint: low-mass stars become white dwarfs, while massive stars can end as neutron stars or black holes.', question: 'What powers a star?', answer: 'A star shines because nuclear fusion in its core releases energy.' },
  { id: 'galaxies', category: 'Galaxies & Nebulae', title: 'Galaxies and nebulae', stance: 'Confirmed Fact', body: 'Galaxies are vast systems of stars, gas, dust, and dark matter. Nebulae are clouds of gas and dust where stars can form or where dying stars shed material.', question: 'What is a nebula?', answer: 'A nebula is a cloud of gas and dust in space. Some nebulae are star-forming regions, and others are material shed by stars.' },
  { id: 'black', category: 'Black Holes & Gravity', title: 'Black holes and gravity', stance: 'Confirmed Fact', body: 'A black hole is a region where gravity is so strong that light cannot escape from inside the event horizon. Observations of orbits and gravitational waves support their existence.', question: 'What is an event horizon?', answer: 'The event horizon is the boundary around a black hole inside which light cannot escape.' },
  { id: 'exo', category: 'Exoplanet Detection', title: 'Exoplanet detection methods', stance: 'Confirmed Fact', body: 'Transit dips, radial-velocity wobbles, direct imaging, and microlensing are established detection methods. Thousands of confirmed exoplanets are known.', question: 'How does the transit method find exoplanets?', answer: 'The transit method looks for a small, repeating dip in a star’s brightness when a planet crosses in front of it.' },
  { id: 'weather', category: 'Space Weather & Magnetospheres', title: 'Space weather and magnetospheres', stance: 'Confirmed Fact', body: 'The solar wind and solar storms interact with planetary magnetospheres. Earth’s magnetic field helps deflect charged particles and can produce auroras.', question: 'What is space weather?', answer: 'Space weather is the changing conditions in space caused by the Sun, including the solar wind and solar storms.' },
  { id: 'relativity', category: 'Relativity & Time Dilation', title: 'Relativity and time dilation', stance: 'Confirmed Fact', body: 'Special and general relativity predict time dilation from speed and gravity. GPS corrections are a confirmed engineering use. Speculative faster-than-light travel is not established physics.', question: 'What is time dilation?', answer: 'Time dilation means clocks can tick at different rates because of relative speed or gravitational potential, as predicted by relativity and confirmed by experiment.' },
  { id: 'telescopes', category: 'Deep-Space Telescopes', title: 'Deep-space telescopes conceptually', stance: 'Confirmed Fact', body: 'Space telescopes observe above most of Earth’s atmosphere. Infrared and other wavelengths reveal dust, cool objects, and distant galaxies. This card stays conceptual and uses no agency logos.', question: 'Why put a telescope in space?', answer: 'A space telescope can observe wavelengths and steadiness that Earth’s atmosphere blocks or blurs.' },
  { id: 'life', category: 'Hypotheses', title: 'Life beyond Earth remains unconfirmed', stance: 'Open Question', body: 'No confirmed extraterrestrial life has been discovered yet. Studying the question means separating verified evidence from hypotheses and unverified claims.', question: 'Has alien life been confirmed?', answer: 'No confirmed extraterrestrial life has been discovered yet. Studying the question means separating verified evidence from hypotheses and unverified claims.' },
]
