export type LabTemplate = {
  id: string
  name: string
  language: 'javascript' | 'python'
  code: string
}

export const LAB_TEMPLATES: LabTemplate[] = [
  {
    id: 'js',
    name: 'JavaScript',
    language: 'javascript',
    code: `const kwh = 75
const whPerMile = 280
const miles = (kwh * 1000) / whPerMile
console.log("Estimated range:", miles.toFixed(1), "miles")
`,
  },
  {
    id: 'py',
    name: 'Python-style pseudocode',
    language: 'python',
    code: `speed = 2
for step in range(3):
    print(speed)
    speed = speed + 1
if speed > 4:
    print("ready")
else:
    print("hold")
`,
  },
  {
    id: 'robot',
    name: 'Robotics control loop',
    language: 'python',
    code: `error = 12
for step in range(5):
    left = 40 + error
    right = 40 - error
    print(left)
    print(right)
    error = error - 2
`,
  },
  {
    id: 'ev',
    name: 'EV battery calculator',
    language: 'python',
    code: `kwh = 82
wh_per_mile = 300
payload_factor = 1.08
range_miles = (kwh * 1000) / (wh_per_mile * payload_factor)
print(range_miles)
`,
  },
  {
    id: 'hover',
    name: 'Hover PID loop',
    language: 'python',
    code: `kp = 1.2
ki = 0.1
kd = 0.4
error = 2
integral = 0
prev = 0
for step in range(4):
    integral = integral + error
    derivative = error - prev
    thrust = kp * error + ki * integral + kd * derivative
    print(thrust)
    prev = error
    error = error - 0.5
`,
  },
]
