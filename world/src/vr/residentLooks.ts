export type ResidentLook = {
  residentId: string
  avatar: string
  skeleton: 'female' | 'male'
  scale: number
  skinTint: number
  label: string
}

// Adult Microsoft Rocketbox avatars only. Child avatars are never used.
export const RESIDENT_LOOKS: ResidentLook[] = [
  { residentId: 'aria', avatar: 'Female_Adult_01', skeleton: 'female', scale: 1, skinTint: 0xffffff, label: 'Aria' },
  { residentId: 'geologist', avatar: 'Female_Adult_08', skeleton: 'female', scale: 1.02, skinTint: 0xf0d2b4, label: 'Mara Chen' },
  { residentId: 'oceanographer', avatar: 'Male_Adult_04', skeleton: 'male', scale: 1.01, skinTint: 0xc68642, label: 'Luis Ortega' },
  { residentId: 'astronomer', avatar: 'Female_Adult_12', skeleton: 'female', scale: 0.98, skinTint: 0xe0ac69, label: 'Noor Rahman' },
  { residentId: 'historian', avatar: 'Female_Adult_02', skeleton: 'female', scale: 1.01, skinTint: 0xf1c27d, label: 'Elena Voss' },
  { residentId: 'religion-guide', avatar: 'Female_Adult_15', skeleton: 'female', scale: 1, skinTint: 0x8d5524, label: 'Samira Patel' },
  { residentId: 'librarian', avatar: 'Male_Adult_02', skeleton: 'male', scale: 0.99, skinTint: 0xffdbac, label: 'Jonah Ellis' },
  { residentId: 'coach', avatar: 'Sports_Female_01', skeleton: 'female', scale: 1.04, skinTint: 0xc68642, label: 'Priya Shah' },
  { residentId: 'health-educator', avatar: 'Medical_Male_02', skeleton: 'male', scale: 1.02, skinTint: 0x8d5524, label: 'Owen Blake' },
  { residentId: 'coding-mentor', avatar: 'Male_Adult_16', skeleton: 'male', scale: 1, skinTint: 0xf1c27d, label: 'Rin Okada' },
  { residentId: 'civic-helper', avatar: 'Business_Female_02', skeleton: 'female', scale: 1.01, skinTint: 0x8d5524, label: 'Amara Cole' },
  { residentId: 'physicist', avatar: 'Male_Adult_07', skeleton: 'male', scale: 1.02, skinTint: 0xffdbac, label: 'Theo Grant' },
  { residentId: 'chemist', avatar: 'Female_Adult_06', skeleton: 'female', scale: 0.97, skinTint: 0xf1c27d, label: 'Hana Ito' },
  { residentId: 'biologist', avatar: 'Female_Adult_09', skeleton: 'female', scale: 1, skinTint: 0xc68642, label: 'Leila Nasser' },
  { residentId: 'mathematician', avatar: 'Male_Adult_13', skeleton: 'male', scale: 1.01, skinTint: 0xffdbac, label: 'Pavel Novak' },
  { residentId: 'geographer', avatar: 'Female_Adult_04', skeleton: 'female', scale: 1.02, skinTint: 0xe0ac69, label: 'Sofia Alvarez' },
  { residentId: 'linguist', avatar: 'Female_Adult_11', skeleton: 'female', scale: 0.98, skinTint: 0xf1c27d, label: 'Mei Lin' },
  { residentId: 'philosopher', avatar: 'Male_Adult_18', skeleton: 'male', scale: 1.03, skinTint: 0x8d5524, label: 'Idris Rahman' },
  { residentId: 'artist', avatar: 'Female_Adult_17', skeleton: 'female', scale: 1, skinTint: 0xe0ac69, label: 'Clara Mendes' },
  { residentId: 'musician', avatar: 'Male_Adult_20', skeleton: 'male', scale: 1.01, skinTint: 0x8d5524, label: 'Kofi Mensah' },
]

export function lookFor(residentId: string): ResidentLook {
  return RESIDENT_LOOKS.find((item) => item.residentId === residentId) || RESIDENT_LOOKS[0]
}

export const VISEMES = [
  'AA_VI_00_Sil',
  'AA_VI_01_PP',
  'AA_VI_02_FF',
  'AA_VI_03_TH',
  'AA_VI_04_DD',
  'AA_VI_05_KK',
  'AA_VI_06_CH',
  'AA_VI_07_SS',
  'AA_VI_08_nn',
  'AA_VI_09_RR',
  'AA_VI_10_aa',
  'AA_VI_11_E',
  'AA_VI_12_I',
  'AA_VI_13_O',
  'AA_VI_14_U',
]

export function visemeForChar(char: string): string {
  const value = char.toLowerCase()
  if ('mbp'.includes(value)) return 'AA_VI_01_PP'
  if ('fv'.includes(value)) return 'AA_VI_02_FF'
  if ('tdn'.includes(value)) return 'AA_VI_04_DD'
  if ('kg'.includes(value)) return 'AA_VI_05_KK'
  if ('sz'.includes(value)) return 'AA_VI_07_SS'
  if ('a'.includes(value)) return 'AA_VI_10_aa'
  if ('e'.includes(value)) return 'AA_VI_11_E'
  if ('i'.includes(value)) return 'AA_VI_12_I'
  if ('o'.includes(value)) return 'AA_VI_13_O'
  if ('u'.includes(value)) return 'AA_VI_14_U'
  if (/\s|[.,!?]/.test(value)) return 'AA_VI_00_Sil'
  return 'AA_VI_08_nn'
}
