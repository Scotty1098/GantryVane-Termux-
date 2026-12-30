export type FormulaCard = {
  id: string
  category: string
  title: string
  body: string
  question: string
  answer: string
}

export const FORMULA_CATEGORIES = [
  'Arithmetic',
  'Algebra',
  'Geometry',
  'Trigonometry',
  'Calculus',
  'Linear Algebra',
  'Statistics & Probability',
  'Number Theory',
  'Discrete Math',
  'Engineering/Physics math',
] as const

export const FORMULAS: FormulaCard[] = [
  { id: 'order', category: 'Arithmetic', title: 'Order of operations', body: 'Evaluate parentheses, then exponents, then multiplication and division, then addition and subtraction. This calculator follows that order and rejects division by zero.', question: 'What is the order of operations?', answer: 'Parentheses first, then exponents, then multiplication and division, then addition and subtraction.' },
  { id: 'percent', category: 'Arithmetic', title: 'Percent change', body: 'Percent change = (new − old) / old × 100, when old is not zero.', question: 'How is percent change calculated?', answer: 'Percent change is (new minus old) divided by old, times 100, when old is not zero.' },
  { id: 'linear', category: 'Algebra', title: 'Linear equation', body: 'For ax + b = c with a ≠ 0, x = (c − b) / a.', question: 'How do you solve ax + b = c?', answer: 'If a is not zero, subtract b and divide by a: x = (c − b) / a.' },
  { id: 'quad', category: 'Algebra', title: 'Quadratic formula', body: 'For ax² + bx + c = 0 with a ≠ 0, x = (−b ± √(b² − 4ac)) / 2a. The discriminant b² − 4ac tells whether roots are real or complex.', question: 'What does the discriminant tell you?', answer: 'For a quadratic, a positive discriminant gives two real roots, zero gives one repeated root, and a negative discriminant gives complex roots.' },
  { id: 'slope', category: 'Algebra', title: 'Slope', body: 'Slope m = (y₂ − y₁) / (x₂ − x₁) when x₂ ≠ x₁. A vertical line has undefined slope.', question: 'How is slope calculated?', answer: 'Slope is the change in y divided by the change in x, when the x values are different.' },
  { id: 'circle', category: 'Geometry', title: 'Circle', body: 'Circumference = 2πr. Area = πr².', question: 'What is the area of a circle?', answer: 'The area of a circle is π times the radius squared.' },
  { id: 'pythag', category: 'Geometry', title: 'Pythagorean theorem', body: 'In a right triangle, a² + b² = c², where c is the hypotenuse.', question: 'What is the Pythagorean theorem?', answer: 'In a right triangle, the square of the hypotenuse equals the sum of the squares of the other two sides.' },
  { id: 'sphere', category: 'Geometry', title: 'Sphere', body: 'Volume = 4/3 πr³. Surface area = 4πr².', question: 'What is the volume of a sphere?', answer: 'The volume of a sphere is four thirds times π times the radius cubed.' },
  { id: 'sine', category: 'Trigonometry', title: 'Sine and cosine', body: 'In a right triangle, sin θ = opposite / hypotenuse and cos θ = adjacent / hypotenuse. This lab can use degrees or radians.', question: 'What is sine in a right triangle?', answer: 'Sine of an angle is the opposite side divided by the hypotenuse.' },
  { id: 'identity', category: 'Trigonometry', title: 'Pythagorean identity', body: 'sin²θ + cos²θ = 1.', question: 'What is the Pythagorean identity?', answer: 'Sine squared plus cosine squared equals 1.' },
  { id: 'deriv', category: 'Calculus', title: 'Numeric derivative', body: 'A local estimate of f′(x) is (f(x+h) − f(x−h)) / 2h for a small h. This is a numeric approximation, not a symbolic derivative.', question: 'How does the grapher estimate a derivative?', answer: 'It uses a central difference, (f(x+h) − f(x−h)) / 2h, which is a numeric estimate.' },
  { id: 'simpson', category: 'Calculus', title: 'Simpson’s rule', body: 'Simpson’s rule estimates a definite integral with parabolic pieces. The grapher also offers the trapezoidal rule. Both stop if the function is undefined on the interval.', question: 'What does Simpson’s rule estimate?', answer: 'Simpson’s rule estimates a definite integral by combining function values with a parabolic weighting.' },
  { id: 'det', category: 'Linear Algebra', title: '2×2 determinant', body: 'For [[a, b], [c, d]], det = ad − bc. A zero determinant means the matrix is singular and has no inverse.', question: 'When is a matrix singular?', answer: 'A square matrix is singular when its determinant is zero, and then it has no inverse.' },
  { id: 'dot', category: 'Linear Algebra', title: 'Dot product', body: 'a · b = |a| |b| cos θ. The angle formula needs nonzero vectors.', question: 'What is a dot product?', answer: 'The dot product multiplies matching components and adds them. It also equals the product of the magnitudes times the cosine of the angle.' },
  { id: 'mean', category: 'Statistics & Probability', title: 'Mean and median', body: 'The mean is the sum divided by the count. The median is the middle value after sorting, or the average of the two middle values.', question: 'What is the median?', answer: 'The median is the middle value of a sorted dataset, or the average of the two middle values when the count is even.' },
  { id: 'sd', category: 'Statistics & Probability', title: 'Standard deviation', body: 'Sample standard deviation divides by n − 1. Population standard deviation divides by n.', question: 'How do sample and population standard deviation differ?', answer: 'Sample standard deviation divides the squared deviations by n − 1. Population standard deviation divides by n.' },
  { id: 'ncr', category: 'Statistics & Probability', title: 'Combinations', body: 'nCr = n! / (r!(n − r)!). Order does not matter. nPr counts ordered arrangements.', question: 'What is the difference between nCr and nPr?', answer: 'nCr counts combinations where order does not matter. nPr counts permutations where order matters.' },
  { id: 'prime', category: 'Number Theory', title: 'Prime numbers', body: 'A prime is a whole number greater than 1 whose only positive divisors are 1 and itself.', question: 'What is a prime number?', answer: 'A prime is a whole number greater than 1 that has no positive divisors other than 1 and itself.' },
  { id: 'gcd', category: 'Number Theory', title: 'Greatest common divisor', body: 'The Euclidean algorithm replaces (a, b) with (b, a mod b) until the remainder is 0.', question: 'How does the Euclidean algorithm find a gcd?', answer: 'It repeatedly replaces the pair with the smaller number and the remainder until the remainder is zero.' },
  { id: 'sets', category: 'Discrete Math', title: 'Sets', body: 'Union contains elements in either set. Intersection contains elements in both sets.', question: 'What is a set intersection?', answer: 'The intersection of two sets contains the elements that belong to both sets.' },
  { id: 'logic', category: 'Discrete Math', title: 'Boolean logic', body: 'AND is true only when both inputs are true. OR is true when at least one input is true. NOT reverses a truth value.', question: 'When is AND true?', answer: 'AND is true only when both inputs are true.' },
  { id: 'newton', category: 'Engineering/Physics math', title: 'Newton’s second law', body: 'Force F = ma, where m is mass and a is acceleration. Keep units consistent.', question: 'What is Newton’s second law?', answer: 'Force equals mass times acceleration, with consistent units.' },
  { id: 'ohm', category: 'Engineering/Physics math', title: 'Ohm’s law', body: 'V = IR. Voltage equals current times resistance.', question: 'What is Ohm’s law?', answer: 'Voltage equals current times resistance.' },
  { id: 'energy', category: 'Engineering/Physics math', title: 'Kinetic energy', body: 'Kinetic energy = ½ mv².', question: 'What is kinetic energy?', answer: 'Kinetic energy is one half times mass times speed squared.' },
]
