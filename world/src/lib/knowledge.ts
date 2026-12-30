export type KnowledgeTab =
  | 'engineering'
  | 'space'
  | 'time'
  | 'religions'
  | 'credit'
  | 'computing'
  | 'earth'
  | 'biology'
  | 'history'

export type KnowledgeCard = {
  id: string
  tab: KnowledgeTab
  title: string
  tags: string[]
  body: string
  stance?: 'established' | 'theoretical'
}

export const KNOWLEDGE_TABS: { id: KnowledgeTab; label: string }[] = [
  { id: 'engineering', label: 'Engineering' },
  { id: 'space', label: 'Space & satellites' },
  { id: 'time', label: 'Time & dimensions' },
  { id: 'religions', label: 'World religions' },
  { id: 'credit', label: 'Credit basics' },
  { id: 'computing', label: 'Computing' },
  { id: 'earth', label: 'Earth & materials' },
  { id: 'biology', label: 'Biology & health' },
  { id: 'history', label: 'History & peace' },
]

export const KNOWLEDGE_CARDS: KnowledgeCard[] = [
  { id: 'mech', tab: 'engineering', title: 'Mechanical engineering', tags: ['forces', 'machines'], body: 'Mechanical engineering applies statics, dynamics, materials, and thermodynamics to machines. Stress is force over area. A safe design stays below material yield with a margin for uncertainty, fatigue, and misuse.' },
  { id: 'elec-eng', tab: 'engineering', title: 'Electrical engineering', tags: ['circuits', 'power'], body: 'Electrical engineering covers circuits, power, signals, and control. Ohm’s law is V = IR. Power is P = VI. Real systems also have heat, insulation limits, grounding, and protection devices.' },
  { id: 'civil', tab: 'engineering', title: 'Civil engineering', tags: ['structures', 'infrastructure'], body: 'Civil engineering plans structures, water, transport, and sites. Loads include dead load, live load, wind, and seismic demand. Codes and licensed review govern real construction.' },
  { id: 'chem-eng', tab: 'engineering', title: 'Chemical engineering', tags: ['process', 'reactors'], body: 'Chemical engineering scales reactions, separations, and heat or mass transfer. Mass and energy balances come first. Safety depends on pressure, temperature, toxicity, and runaway-reaction control.' },
  { id: 'aero', tab: 'engineering', title: 'Aerospace engineering', tags: ['flight', 'orbit'], body: 'Aerospace work covers aircraft and spacecraft. Lift, drag, thrust, and weight set flight balance. Orbit is continuous free-fall around a body, not the absence of gravity.' },
  { id: 'soft', tab: 'engineering', title: 'Software engineering', tags: ['code', 'systems'], body: 'Software engineering turns requirements into tested, maintainable systems. Useful practice includes version control, small changes, automated tests, and clear interfaces.' },
  { id: 'bio-eng', tab: 'engineering', title: 'Biomedical engineering', tags: ['devices', 'biology'], body: 'Biomedical engineering joins engineering with living systems: imaging, prosthetics, biomaterials, and clinical devices. Patient safety and regulation sit beside performance.' },
  { id: 'electronics', tab: 'engineering', title: 'Electronics', tags: ['semiconductors', 'signals'], body: 'Electronics uses components such as resistors, capacitors, diodes, and transistors to shape signals and power. Digital circuits switch between logic levels. Analog circuits work with continuous voltages and currents.' },
  { id: 'electricity', tab: 'engineering', title: 'Electricity', tags: ['current', 'voltage'], body: 'Electric current is moving charge. Voltage is the energy per charge. Conductors carry current easily; insulators resist it. Household and vehicle systems need correct ratings, grounding, and qualified work.' },
  { id: 'battery', tab: 'engineering', title: 'Batteries and stored energy', tags: ['battery', 'kwh', 'soc'], body: 'A battery stores chemical energy and releases it as electricity. Usable capacity is often stated in kilowatt-hours. State of charge is the remaining share of that capacity. Heat, age, high current, and deep discharge reduce life. Pack design also needs fusing, thermal management, and a battery management system. These notes are educational estimates, not a design certification.' },
  { id: 'robotics', tab: 'engineering', title: 'Robotics', tags: ['sensors', 'actuators'], body: 'A robot senses, decides, and acts. Common pieces are mechanisms, motors, motor drivers, controllers, and sensors such as encoders, cameras, LIDAR, and IMUs. Feedback control compares a target with a measurement and adjusts the actuator.' },

  { id: 'orbit', tab: 'space', title: 'Orbits', tags: ['gravity', 'leo'], body: 'A satellite stays in orbit when its sideways speed matches the curve of free-fall around Earth. Low Earth orbit is a few hundred kilometers up. Higher orbits have longer periods. Drag, gravity variations, and debris matter in real missions.' },
  { id: 'launch', tab: 'space', title: 'Launch and space travel', tags: ['rocket', 'delta-v'], body: 'Rockets change velocity by throwing mass backward. The rocket equation links exhaust speed, mass ratio, and delta-v. Reaching orbit needs far more speed than merely reaching space altitude. Crewed travel also needs life support, radiation planning, and abort options.' },
  { id: 'sat-types', tab: 'space', title: 'Satellite roles', tags: ['gps', 'weather', 'comms'], body: 'Satellites support communications, Earth observation, weather, navigation, and science. GNSS such as GPS uses precise timing from multiple satellites. Operators track conjunctions and plan disposal or graveyard orbits.' },
  { id: 'comms', tab: 'space', title: 'Space communications', tags: ['radio', 'latency'], body: 'Spacecraft talk by radio or optical links. Distance adds delay and weakens signals, so antennas, coding, and scheduled contacts matter. Deep-space links can take minutes each way.' },
  { id: 'astro-evidence', tab: 'space', title: 'Astrobiology evidence status', tags: ['life', 'astrobiology'], body: 'No confirmed extraterrestrial life has been discovered yet. Studying the question means separating verified evidence from hypotheses and unverified claims.' },
  { id: 'exoplanets', tab: 'space', title: 'Exoplanets and habitable zones', tags: ['exoplanet', 'biosignature'], body: 'Thousands of confirmed exoplanets are known. Some orbit in habitable zones where liquid water could exist under the right conditions. Atmospheric biosignature gases are a research method, and false positives matter because geology can mimic some signals.' },
  { id: 'ocean-worlds', tab: 'space', title: 'Ocean worlds and Mars', tags: ['mars', 'europa', 'enceladus'], body: 'Mars shows strong evidence of ancient lakes. Europa and Enceladus show strong evidence of subsurface oceans. Titan has rich prebiotic chemistry. None of these is a confirmed detection of life.' },

  { id: 'time-phys', tab: 'time', title: 'Time in established physics', tags: ['relativity', 'clocks'], stance: 'established', body: 'In established physics, time is measured by clocks and is tied to spacetime. Special relativity says moving clocks and clocks in different gravitational settings do not tick identically. GPS corrects for those effects. The arrow of everyday time is linked to entropy increase in ordinary thermodynamics.' },
  { id: 'time-measure', tab: 'time', title: 'How time is kept', tags: ['utc', 'atomic'], stance: 'established', body: 'Civil time uses UTC, based on atomic clocks, with leap-second history managed by international time services. Calendars are conventions for days, months, and years. A second is defined by a cesium atom transition.' },
  { id: 'time-travel', tab: 'time', title: 'Time travel hypotheses', tags: ['speculation', 'causality'], stance: 'theoretical', body: 'Travel into the past is not an established capability. Some solutions of general relativity, such as certain closed timelike curves, are studied as mathematical possibilities under extreme assumptions. They are theoretical, face causality problems, and are not demonstrated engineering.' },
  { id: 'dimensions', tab: 'time', title: 'Other dimensions', tags: ['spacetime', 'speculation'], stance: 'theoretical', body: 'Established physics uses three space dimensions plus time. Extra spatial dimensions appear in some theoretical models, including string-theory research, as mathematical structure. Those ideas are not confirmed by everyday measurement and should be labeled speculative.' },

  { id: 'rel-note', tab: 'religions', title: 'How to read these summaries', tags: ['respect', 'neutral'], body: 'These cards are short factual overviews of major world religions. They are not endorsements, rankings, or complete theology. Communities inside each tradition are diverse.' },
  { id: 'christianity', tab: 'religions', title: 'Christianity', tags: ['abrahamic'], body: 'Christianity centers on Jesus of Nazareth, whom Christians regard as the Christ. Major branches include Catholic, Orthodox, and Protestant traditions. Shared sources include the Bible, with differences in canon, worship, and authority.' },
  { id: 'islam', tab: 'religions', title: 'Islam', tags: ['abrahamic'], body: 'Islam teaches monotheism and regards Muhammad as a prophet. The Quran is the central scripture. Major branches include Sunni and Shia traditions. Practice commonly includes prayer, charity, fasting in Ramadan, and pilgrimage for those who are able.' },
  { id: 'judaism', tab: 'religions', title: 'Judaism', tags: ['abrahamic'], body: 'Judaism is the religion and peoplehood rooted in the Hebrew Bible and later rabbinic tradition. Practice and belief vary across communities. The Torah, festivals, and ethical teaching are central for many Jews.' },
  { id: 'hinduism', tab: 'religions', title: 'Hindu traditions', tags: ['dharmic'], body: 'Hindu traditions are a diverse family of beliefs and practices originating in South Asia. Many include dharma, karma, and moksha, with varied deities, philosophies, and texts such as the Vedas and Upanishads.' },
  { id: 'buddhism', tab: 'religions', title: 'Buddhism', tags: ['dharmic'], body: 'Buddhism begins with the teachings of Siddhartha Gautama, the Buddha. Core themes include suffering, its causes, and a path of ethical conduct, meditation, and insight. Major branches include Theravada, Mahayana, and Vajrayana.' },
  { id: 'other-rel', tab: 'religions', title: 'Other traditions', tags: ['sikh', 'indigenous'], body: 'Other living traditions include Sikhism, with the Guru Granth Sahib and teachings of the Sikh Gurus; Jainism, with ahimsa; Taoist and Confucian traditions; Shinto; and many Indigenous religions tied to particular peoples and places.' },
  { id: 'sikh', tab: 'religions', title: 'Sikhism', tags: ['sikh'], body: 'Sikhism began in Punjab with Guru Nanak and later Gurus. The Guru Granth Sahib is revered as the living Guru. Many Sikhs emphasize devotion, honest work, and service.' },
  { id: 'jain', tab: 'religions', title: 'Jainism', tags: ['jain', 'ahimsa'], body: 'Jain traditions emphasize non-violence, or ahimsa, toward living beings, along with truthfulness and restraint. Communities differ in practice and interpretation.' },
  { id: 'tao-conf', tab: 'religions', title: 'Taoist and Confucian traditions', tags: ['tao', 'confucius'], body: 'Taoist traditions often study harmony with the Dao. Confucian traditions often study ethics, learning, and social responsibility. Both have long histories and diverse schools.' },
  { id: 'secular', tab: 'religions', title: 'Secular and humanist study', tags: ['humanist', 'secular'], body: 'Many people study ethics without a religious framework. Humanist statements commonly emphasize dignity, reason, and mutual care. This card is a study pointer, not a ranking of beliefs.' },

  { id: 'punic', tab: 'history', title: 'Punic Wars', tags: ['rome', 'carthage'], body: 'From 264 to 146 BCE, Rome and Carthage fought over trade, Sicily, and regional influence. The wars ended with Carthage’s defeat. Later Mediterranean diplomacy grew from the cost of repeated rivalry.' },
  { id: 'ww2-peace', tab: 'history', title: 'World War II and later peace institutions', tags: ['un', 'geneva'], body: 'World War II ended in 1945. The United Nations Charter and the Geneva Conventions set later standards for peace, humanitarian protection, and the laws of war. This card is educational and non-graphic.' },
  { id: 'cold-peace', tab: 'history', title: 'Cold War restraint', tags: ['arms control'], body: 'The Cold War was a global ideological rivalry without direct war between the main rivals. Arms-control talks and communication reduced the central risk. Nuclear danger made restraint essential.' },

  { id: 'credit-what', tab: 'credit', title: 'What credit is', tags: ['borrowing'], body: 'Credit is borrowed money or a promise to pay later. Lenders look at income, debts, payment history, and the requested amount. Interest is the cost of borrowing. This card is educational, not a credit offer or personal financial advice.' },
  { id: 'credit-score', tab: 'credit', title: 'Credit reports and scores', tags: ['score', 'report'], body: 'In the United States, credit reports summarize accounts and payment history. Scores such as FICO or VantageScore estimate repayment risk from report data. On-time payments, low revolving balances, and limited new applications generally help. Errors can be disputed with the bureaus.' },
  { id: 'credit-cost', tab: 'credit', title: 'APR, fees, and utilization', tags: ['apr', 'cards'], body: 'APR is a yearly borrowing rate. Credit cards may also charge annual or penalty fees. Utilization is the share of a revolving limit in use. Paying more than the minimum reduces interest cost. Missing payments can add fees and harm future borrowing options.' },
  { id: 'credit-safe', tab: 'credit', title: 'Safer credit habits', tags: ['privacy'], body: 'Share account numbers only with institutions you contacted yourself. GantryVane never asks for card numbers, SSNs, or bank passwords. If you suspect fraud, contact the issuer using a number from your card or statement.' },

  { id: 'cpu', tab: 'computing', title: 'How a computer is organized', tags: ['cpu', 'memory'], body: 'A computer uses a processor, memory, storage, and input/output. The CPU executes instructions. RAM holds working data and loses it without power. Storage keeps files. An operating system shares hardware among programs.' },
  { id: 'network', tab: 'computing', title: 'Networks', tags: ['internet', 'wifi'], body: 'Networks move packets between devices. Local Wi-Fi connects devices to a router. The internet routes traffic among networks. Encryption such as HTTPS protects data in transit. A browser sandbox limits what a page can do.' },
  { id: 'data', tab: 'computing', title: 'Data and representation', tags: ['bits', 'files'], body: 'Computers store information as bits. Text, images, and sound are encodings of those bits. Compression reduces size. Backups protect against loss. Checksums help detect accidental corruption.' },
  { id: 'software-stack', tab: 'computing', title: 'Software layers', tags: ['apps', 'os'], body: 'Applications run on libraries and an operating system. A web app adds a browser, network, and often a server. Updates patch bugs and security issues. Least privilege means giving a program only the access it needs.' },

  { id: 'minerals', tab: 'earth', title: 'Minerals, rocks, stones, and pebbles', tags: ['geology'], body: 'A mineral is a naturally occurring solid with a characteristic chemistry and crystal structure. A rock is an aggregate of minerals or mineral-like material. Stones and pebbles are everyday names for rock fragments; pebbles are typically water-rounded. Igneous, sedimentary, and metamorphic rocks form by different processes.' },
  { id: 'metals', tab: 'earth', title: 'Precious metals', tags: ['gold', 'silver', 'platinum'], body: 'Gold, silver, and platinum-group metals are valued for rarity, workability, and resistance to corrosion. They conduct electricity and are used in jewelry, industry, and some electronics. Purity is often marked in karats for gold or fineness for other metals.' },
  { id: 'gems', tab: 'earth', title: 'Gems, jewels, and diamonds', tags: ['gemology'], body: 'A gem is a mineral or organic material valued for beauty, durability, and rarity. Jewels are gems prepared for adornment. Diamond is crystalline carbon and the hardest common natural gem. Cut, color, clarity, and carat weight affect appearance and trade grading. Imitations and lab-grown stones exist and should be labeled honestly.' },
  { id: 'water', tab: 'earth', title: 'Water', tags: ['hydrology'], body: 'Water is H2O. It cycles through evaporation, condensation, precipitation, runoff, and groundwater. Ice, liquid, and vapor are the common phases on Earth. Safe drinking water depends on source protection and treatment.' },
  { id: 'oxygen', tab: 'earth', title: 'Oxygen', tags: ['atmosphere'], body: 'Oxygen is about 21 percent of dry air. Animals and many microbes use it in respiration. Plants and algae release oxygen in photosynthesis. Pure oxygen supports combustion more readily than air, so handling rules matter.' },
  { id: 'fire', tab: 'earth', title: 'Fire', tags: ['combustion'], body: 'Fire is rapid oxidation that releases heat and light. It needs fuel, oxygen, and enough heat. Removing any one of those can stop a fire. Smoke and carbon monoxide are serious hazards.' },
  { id: 'clouds', tab: 'earth', title: 'Clouds and cloud formation', tags: ['weather'], body: 'Clouds form when moist air cools to its dew point and water vapor condenses onto tiny particles, making droplets or ice crystals. Cooling often happens as air rises and expands. Cloud type depends on height, stability, and whether the cloud is liquid, ice, or mixed.' },
  { id: 'algae', tab: 'earth', title: 'Algae', tags: ['photosynthesis'], body: 'Algae are a diverse group of photosynthetic organisms, from microscopic cells to large seaweeds. Many live in water and produce oxygen. Some blooms can harm water quality. Algae are studied in ecology, food webs, and materials research.' },

  { id: 'health-note', tab: 'biology', title: 'Educational use only', tags: ['disclaimer'], body: 'Health, anatomy, and surgery notes in this hub are educational only. They are not medical or veterinary advice, diagnosis, or treatment. For personal symptoms, emergencies, or animal care, contact a qualified clinician or veterinarian.' },
  { id: 'cold-flu', tab: 'biology', title: 'Colds, viruses, and flu', tags: ['infection'], body: 'Colds and influenza are caused by viruses. They often spread through respiratory droplets and contaminated hands or surfaces. Typical signs include cough, congestion, fever, and fatigue, but illness varies. Vaccination, hand hygiene, and staying home when sick reduce spread. Severe breathing trouble or emergency signs need urgent professional care.' },
  { id: 'blood', tab: 'biology', title: 'Blood and blood cells', tags: ['circulation'], body: 'Blood carries oxygen, nutrients, hormones, and wastes, and it helps with clotting and immune defense. Red blood cells carry oxygen with hemoglobin. White blood cells help fight infection. Platelets help form clots. Plasma is the liquid portion.' },
  { id: 'heart', tab: 'biology', title: 'Heart, arteries, and veins', tags: ['cardiovascular'], body: 'The heart pumps blood. Arteries carry blood away from the heart, usually under higher pressure. Veins return blood toward the heart and often have valves. Capillaries are tiny vessels where exchange with tissues occurs. Coronary vessels supply the heart muscle itself.' },
  { id: 'brain-nerves', tab: 'biology', title: 'Brain and nervous system', tags: ['neurons'], body: 'The nervous system includes the brain, spinal cord, and peripheral nerves. Neurons carry electrical and chemical signals. The brain supports sensation, movement, memory, emotion, and autonomic control such as breathing and heart rate. Injury or sudden neurological change needs professional evaluation.' },
  { id: 'stomach-digest', tab: 'biology', title: 'Stomach and digestion', tags: ['gut'], body: 'Digestion breaks food into absorbable nutrients. The stomach mixes food with acid and enzymes. The small intestine absorbs most nutrients. The liver, pancreas, and gut microbes also contribute. Pain, bleeding, or persistent vomiting should be assessed by a clinician.' },
  { id: 'waste', tab: 'biology', title: 'Urine and feces physiology', tags: ['kidney', 'colon'], body: 'Kidneys filter blood and form urine, which travels through ureters to the bladder and out the urethra. Urine removes water-soluble wastes and helps regulate fluid and electrolytes. The colon absorbs water and forms feces from undigested material, fiber, microbes, and shed cells. Lasting changes in urine or stool can have many causes and are not diagnosed here.' },
  { id: 'surgery', tab: 'biology', title: 'Surgery overview', tags: ['clinical'], body: 'Surgery is a clinical procedure that treats disease, injury, or structural problems, usually with informed consent, sterile technique, anesthesia when needed, and a trained team. Recovery includes wound care and monitoring for complications. This is a high-level overview only, not instructions and not medical or veterinary advice.' },
  { id: 'animals', tab: 'biology', title: 'Animal biology note', tags: ['veterinary'], body: 'Animals share many organ systems with humans, but normal values, diets, and diseases differ by species. A dog, bird, or horse is not a small human. Animal health questions belong with a veterinarian. This hub does not provide veterinary treatment advice.' },
]

function hasTerm(hay: string, term: string): boolean {
  if (hay.includes(term)) return true
  if (term.endsWith('ies') && term.length > 4 && hay.includes(`${term.slice(0, -3)}y`)) return true
  if (term.endsWith('s') && term.length > 3 && hay.includes(term.slice(0, -1))) return true
  return false
}

export function searchKnowledge(query: string, tab?: KnowledgeTab): KnowledgeCard[] {
  const needle = query.trim().toLowerCase()
  const terms = needle.split(/[^a-z0-9]+/).filter((term) => term.length > 2 && !['the', 'and', 'for', 'how', 'what', 'why', 'does', 'with', 'are'].includes(term))
  const scored = KNOWLEDGE_CARDS.flatMap((card) => {
    if (tab && card.tab !== tab) return []
    if (!needle) return [{ card, score: 1 }]
    const hay = `${card.title} ${card.body} ${card.tags.join(' ')}`.toLowerCase()
    if (hay.includes(needle)) return [{ card, score: 100 }]
    const title = card.title.toLowerCase()
    if (terms.length === 0) return hay.includes(needle) ? [{ card, score: 100 }] : []
    if (!terms.every((term) => hasTerm(hay, term))) return []
    const score = terms.reduce((sum, term) => sum + 1 + (hasTerm(title, term) ? 3 : 0), 0)
    return [{ card, score }]
  })
  return scored.sort((a, b) => b.score - a.score).map((item) => item.card)
}
