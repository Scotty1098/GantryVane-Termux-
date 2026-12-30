export type FossilSite = {
  id: string
  name: string
  region: string
  continent: string
  lat: number
  lon: number
  taxa: string
  period: 'Triassic' | 'Jurassic' | 'Cretaceous'
  age: string
  diet: string
  size: string
  note: string
}

export const FOSSIL_SITES: FossilSite[] = [
  { id: 'hellcreek', name: 'Hell Creek Formation', region: 'Montana, USA', continent: 'North America', lat: 47.55, lon: -106.95, taxa: 'Tyrannosaurus rex, Triceratops', period: 'Cretaceous', age: 'about 68–66 million years', diet: 'Tyrannosaurus was a large carnivore; Triceratops was a plant-eater', size: 'Tyrannosaurus about 12 m long; Triceratops about 8–9 m', note: 'Hell Creek rocks record the last million years of the Cretaceous in western North America. Famous skeletons come from careful excavation, not casual digging.' },
  { id: 'provincial', name: 'Dinosaur Provincial Park', region: 'Alberta, Canada', continent: 'North America', lat: 50.76, lon: -111.5, taxa: 'Centrosaurus, Parasaurolophus, Gorgosaurus', period: 'Cretaceous', age: 'about 77–74 million years', diet: 'Horned and duck-billed plant-eaters, plus a tyrannosaur predator', size: 'Centrosaurus about 5–6 m; Parasaurolophus about 9–10 m; Gorgosaurus about 8–9 m', note: 'A UNESCO badlands park with rich Late Cretaceous bonebeds. Collecting is regulated so specimens stay in scientific care.' },
  { id: 'ischigualasto', name: 'Ischigualasto', region: 'San Juan, Argentina', continent: 'South America', lat: -30.16, lon: -67.85, taxa: 'Eoraptor, Herrerasaurus', period: 'Triassic', age: 'about 231 million years', diet: 'Early dinosaurs with mixed or carnivorous diets, still debated for some species', size: 'Eoraptor about 1 m; Herrerasaurus about 3–6 m', note: 'One of the best windows on early dinosaur evolution. The park protects fragile Triassic layers.' },
  { id: 'neuquen', name: 'Neuquén / Patagonia', region: 'Neuquén, Argentina', continent: 'South America', lat: -38.95, lon: -69.2, taxa: 'Argentinosaurus, Giganotosaurus', period: 'Cretaceous', age: 'Cretaceous, roughly 100–95 million years for these giants', diet: 'Argentinosaurus was a giant plant-eater; Giganotosaurus was a large carnivore', size: 'Argentinosaurus estimates often exceed 30 m; Giganotosaurus about 12–13 m', note: 'Patagonian Cretaceous rocks preserve some of the largest known land animals. Size figures are scientific estimates from partial skeletons.' },
  { id: 'solnhofen', name: 'Solnhofen Limestone', region: 'Bavaria, Germany', continent: 'Europe', lat: 48.89, lon: 11, taxa: 'Archaeopteryx, Compsognathus', period: 'Jurassic', age: 'about 150 million years', diet: 'Small carnivores or insect-eaters', size: 'Archaeopteryx about 0.5 m; Compsognathus about 1 m', note: 'Fine lagoon limestone preserved feathers and delicate bones. Archaeopteryx is a key fossil for bird origins.' },
  { id: 'tendaguru', name: 'Tendaguru Formation', region: 'Lindi Region, Tanzania', continent: 'Africa', lat: -9.67, lon: 39.25, taxa: 'Giraffatitan, Kentrosaurus', period: 'Jurassic', age: 'about 150 million years', diet: 'Plant-eaters', size: 'Giraffatitan about 20+ m; Kentrosaurus about 4–5 m', note: 'Tendaguru is a major African Jurassic site. Giraffatitan was long displayed under the name Brachiosaurus; current study treats it as its own genus.' },
  { id: 'gobi', name: 'Flaming Cliffs / Gobi Desert', region: 'Ömnögovi, Mongolia', continent: 'Asia', lat: 44.14, lon: 103.71, taxa: 'Velociraptor, Protoceratops, fossil nests and eggs', period: 'Cretaceous', age: 'Late Cretaceous, about 75–71 million years', diet: 'Velociraptor was a carnivore; Protoceratops was a plant-eater', size: 'Velociraptor about 2 m; Protoceratops about 2–2.5 m', note: 'Gobi sandstones preserved skeletons, nests, and eggs. The famous fighting dinosaurs fossil shows careful excavation matters.' },
  { id: 'yixian', name: 'Yixian / Liaoning', region: 'Liaoning, China', continent: 'Asia', lat: 41.5, lon: 120.75, taxa: 'Sinosauropteryx, Microraptor', period: 'Cretaceous', age: 'about 125 million years', diet: 'Small carnivores', size: 'Sinosauropteryx about 1 m; Microraptor about 0.8 m', note: 'Liaoning lake beds preserved feathered dinosaurs. These fossils show feathers were not unique to modern birds.' },
  { id: 'eromanga', name: 'Eromanga / Dinosaur Cove', region: 'Queensland and Victoria, Australia', continent: 'Oceania', lat: -26.67, lon: 143.27, taxa: 'Australovenator, Leaellynasaura', period: 'Cretaceous', age: 'Cretaceous, about 100 million years for these Australian dinosaurs', diet: 'Australovenator was a carnivore; Leaellynasaura was a small plant-eater', size: 'Australovenator about 5–6 m; Leaellynasaura about 1–2 m', note: 'Australian Cretaceous sites include inland Eromanga and polar-circle Dinosaur Cove near 38.78°S, 143.41°E. The globe pin marks the Eromanga region.' },
  { id: 'antarctic', name: 'Antarctic Peninsula', region: 'James Ross / Vega Island', continent: 'Antarctica', lat: -64, lon: -57.5, taxa: 'Antarctopelta', period: 'Cretaceous', age: 'Late Cretaceous, about 70 million years', diet: 'Armored plant-eater', size: 'Antarctopelta about 4 m', note: 'Antarctic Peninsula fossils show dinosaurs lived on polar continents when the climate was milder. Fieldwork is seasonal and highly regulated.' },
]
