export type KjvPassage = {
  id: string
  citation: string
  book: string
  testament: 'Old Testament' | 'New Testament'
  themes: string[]
  verses: { ref: string; text: string }[]
}

export type BibleBook = {
  name: string
  testament: 'Old Testament' | 'New Testament'
  summary: string
}

export const KJV_SOURCE = 'Public-domain King James Version, from Project Gutenberg eBook #10. This shelf holds a short starter collection, not the full Bible.'
export const KJV_POINTER = 'To read all 66 books offline, download the public-domain King James Version from Project Gutenberg (https://www.gutenberg.org/ebooks/10) or another public-domain KJV source. Do not use copyrighted modern translations in this prototype.'

export const KJV_PASSAGES: KjvPassage[] = [
  {
    id: 'gen-1',
    citation: 'Genesis 1:1–5',
    book: 'Genesis',
    testament: 'Old Testament',
    themes: ['Creation', 'Stewardship'],
    verses: [
      { ref: '1:1', text: 'In the beginning God created the heaven and the earth.' },
      { ref: '1:2', text: 'And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.' },
      { ref: '1:3', text: 'And God said, Let there be light: and there was light.' },
      { ref: '1:4', text: 'And God saw the light, that it was good: and God divided the light from the darkness.' },
      { ref: '1:5', text: 'And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day.' },
    ],
  },
  {
    id: 'ps-23',
    citation: 'Psalm 23',
    book: 'Psalms',
    testament: 'Old Testament',
    themes: ['Peace', 'Courage'],
    verses: [
      { ref: '23:1', text: 'The LORD is my shepherd; I shall not want.' },
      { ref: '23:2', text: 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.' },
      { ref: '23:3', text: 'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.' },
      { ref: '23:4', text: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.' },
      { ref: '23:5', text: 'Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.' },
      { ref: '23:6', text: 'Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.' },
    ],
  },
  {
    id: 'ps-121',
    citation: 'Psalm 121',
    book: 'Psalms',
    testament: 'Old Testament',
    themes: ['Courage', 'Peace'],
    verses: [
      { ref: '121:1', text: 'I will lift up mine eyes unto the hills, from whence cometh my help.' },
      { ref: '121:2', text: 'My help cometh from the LORD, which made heaven and earth.' },
      { ref: '121:3', text: 'He will not suffer thy foot to be moved: he that keepeth thee will not slumber.' },
      { ref: '121:4', text: 'Behold, he that keepeth Israel shall neither slumber nor sleep.' },
      { ref: '121:5', text: 'The LORD is thy keeper: the LORD is thy shade upon thy right hand.' },
      { ref: '121:6', text: 'The sun shall not smite thee by day, nor the moon by night.' },
      { ref: '121:7', text: 'The LORD shall preserve thee from all evil: he shall preserve thy soul.' },
      { ref: '121:8', text: 'The LORD shall preserve thy going out and thy coming in from this time forth, and even for evermore.' },
    ],
  },
  {
    id: 'prov-3',
    citation: 'Proverbs 3:5–6',
    book: 'Proverbs',
    testament: 'Old Testament',
    themes: ['Wisdom'],
    verses: [
      { ref: '3:5', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
      { ref: '3:6', text: 'In all thy ways acknowledge him, and he shall direct thy paths.' },
    ],
  },
  {
    id: 'prov-15',
    citation: 'Proverbs 15:1',
    book: 'Proverbs',
    testament: 'Old Testament',
    themes: ['Wisdom', 'Peace'],
    verses: [
      { ref: '15:1', text: 'A soft answer turneth away wrath: but grievous words stir up anger.' },
    ],
  },
  {
    id: 'micah-6',
    citation: 'Micah 6:8',
    book: 'Micah',
    testament: 'Old Testament',
    themes: ['Stewardship', 'Wisdom'],
    verses: [
      { ref: '6:8', text: 'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?' },
    ],
  },
  {
    id: 'matt-5',
    citation: 'Matthew 5:3–10',
    book: 'Matthew',
    testament: 'New Testament',
    themes: ['Peace', 'Love'],
    verses: [
      { ref: '5:3', text: 'Blessed are the poor in spirit: for theirs is the kingdom of heaven.' },
      { ref: '5:4', text: 'Blessed are they that mourn: for they shall be comforted.' },
      { ref: '5:5', text: 'Blessed are the meek: for they shall inherit the earth.' },
      { ref: '5:6', text: 'Blessed are they which do hunger and thirst after righteousness: for they shall be filled.' },
      { ref: '5:7', text: 'Blessed are the merciful: for they shall obtain mercy.' },
      { ref: '5:8', text: 'Blessed are the pure in heart: for they shall see God.' },
      { ref: '5:9', text: 'Blessed are the peacemakers: for they shall be called the children of God.' },
      { ref: '5:10', text: 'Blessed are they which are persecuted for righteousness’ sake: for theirs is the kingdom of heaven.' },
    ],
  },
  {
    id: 'matt-7',
    citation: 'Matthew 7:12',
    book: 'Matthew',
    testament: 'New Testament',
    themes: ['Love', 'Wisdom'],
    verses: [
      { ref: '7:12', text: 'Therefore all things whatsoever ye would that men should do to you, do ye even so to them: for this is the law and the prophets.' },
    ],
  },
  {
    id: 'john-1',
    citation: 'John 1:1–5',
    book: 'John',
    testament: 'New Testament',
    themes: ['Creation'],
    verses: [
      { ref: '1:1', text: 'In the beginning was the Word, and the Word was with God, and the Word was God.' },
      { ref: '1:2', text: 'The same was in the beginning with God.' },
      { ref: '1:3', text: 'All things were made by him; and without him was not any thing made that was made.' },
      { ref: '1:4', text: 'In him was life; and the life was the light of men.' },
      { ref: '1:5', text: 'And the light shineth in darkness; and the darkness comprehended it not.' },
    ],
  },
  {
    id: 'cor-13',
    citation: '1 Corinthians 13:4–7',
    book: '1 Corinthians',
    testament: 'New Testament',
    themes: ['Love'],
    verses: [
      { ref: '13:4', text: 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,' },
      { ref: '13:5', text: 'Doth not behave itself unseemly, seeketh not her own, is not easily provoked, thinketh no evil;' },
      { ref: '13:6', text: 'Rejoiceth not in iniquity, but rejoiceth in the truth;' },
      { ref: '13:7', text: 'Beareth all things, believeth all things, hopeth all things, endureth all things.' },
    ],
  },
  {
    id: 'gal-5',
    citation: 'Galatians 5:22–23',
    book: 'Galatians',
    testament: 'New Testament',
    themes: ['Love', 'Peace'],
    verses: [
      { ref: '5:22', text: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,' },
      { ref: '5:23', text: 'Meekness, temperance: against such there is no law.' },
    ],
  },
  {
    id: 'phil-4',
    citation: 'Philippians 4:8',
    book: 'Philippians',
    testament: 'New Testament',
    themes: ['Wisdom', 'Courage'],
    verses: [
      { ref: '4:8', text: 'Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.' },
    ],
  },
]

export const BIBLE_BOOKS: BibleBook[] = [
  { name: 'Genesis', testament: 'Old Testament', summary: 'Beginnings, family stories, and early covenant narratives.' },
  { name: 'Exodus', testament: 'Old Testament', summary: 'Departure from Egypt, wilderness journey, and law at Sinai.' },
  { name: 'Leviticus', testament: 'Old Testament', summary: 'Priestly instructions on worship, purity, and community life.' },
  { name: 'Numbers', testament: 'Old Testament', summary: 'Census, travel, and wilderness organization of the people.' },
  { name: 'Deuteronomy', testament: 'Old Testament', summary: 'Moses’ speeches restating law before entering the land.' },
  { name: 'Joshua', testament: 'Old Testament', summary: 'Entry into Canaan and division of the land among tribes.' },
  { name: 'Judges', testament: 'Old Testament', summary: 'Cycles of local leaders, crisis, and deliverance.' },
  { name: 'Ruth', testament: 'Old Testament', summary: 'A short story of loyalty, kinship, and belonging.' },
  { name: '1 Samuel', testament: 'Old Testament', summary: 'Samuel, Saul, and the rise of David.' },
  { name: '2 Samuel', testament: 'Old Testament', summary: 'David’s reign, conflict, and court narratives.' },
  { name: '1 Kings', testament: 'Old Testament', summary: 'Solomon, the temple, and the divided kingdoms.' },
  { name: '2 Kings', testament: 'Old Testament', summary: 'Later kings of Israel and Judah through exile.' },
  { name: '1 Chronicles', testament: 'Old Testament', summary: 'Genealogies and a retelling centered on David and worship.' },
  { name: '2 Chronicles', testament: 'Old Testament', summary: 'Judah’s kings, temple life, and the path to exile.' },
  { name: 'Ezra', testament: 'Old Testament', summary: 'Return from exile and rebuilding community life.' },
  { name: 'Nehemiah', testament: 'Old Testament', summary: 'Rebuilding Jerusalem’s walls and renewing the covenant.' },
  { name: 'Esther', testament: 'Old Testament', summary: 'A Jewish queen’s courage in the Persian court.' },
  { name: 'Job', testament: 'Old Testament', summary: 'A poetic dialogue on suffering, friendship, and mystery.' },
  { name: 'Psalms', testament: 'Old Testament', summary: 'Songs and prayers of praise, lament, and trust.' },
  { name: 'Proverbs', testament: 'Old Testament', summary: 'Short wisdom sayings on speech, work, and daily conduct.' },
  { name: 'Ecclesiastes', testament: 'Old Testament', summary: 'Reflections on time, labor, and the limits of control.' },
  { name: 'Song of Solomon', testament: 'Old Testament', summary: 'Poetic love songs, read in Jewish and Christian tradition.' },
  { name: 'Isaiah', testament: 'Old Testament', summary: 'Prophetic poetry on justice, hope, and the nations.' },
  { name: 'Jeremiah', testament: 'Old Testament', summary: 'Warnings, lament, and promises around Jerusalem’s fall.' },
  { name: 'Lamentations', testament: 'Old Testament', summary: 'Poems mourning the destruction of Jerusalem.' },
  { name: 'Ezekiel', testament: 'Old Testament', summary: 'Visions and oracles during exile in Babylon.' },
  { name: 'Daniel', testament: 'Old Testament', summary: 'Court stories and visions of faithfulness under empire.' },
  { name: 'Hosea', testament: 'Old Testament', summary: 'Prophetic poetry using marriage imagery for covenant loyalty.' },
  { name: 'Joel', testament: 'Old Testament', summary: 'A locust plague and a call to return and hope.' },
  { name: 'Amos', testament: 'Old Testament', summary: 'A call for justice and honest worship.' },
  { name: 'Obadiah', testament: 'Old Testament', summary: 'A short oracle concerning Edom and Judah.' },
  { name: 'Jonah', testament: 'Old Testament', summary: 'A prophet, a great fish, and mercy toward Nineveh.' },
  { name: 'Micah', testament: 'Old Testament', summary: 'Justice, mercy, and humility before God.' },
  { name: 'Nahum', testament: 'Old Testament', summary: 'An oracle concerning the fall of Nineveh.' },
  { name: 'Habakkuk', testament: 'Old Testament', summary: 'A dialogue about violence, waiting, and faith.' },
  { name: 'Zephaniah', testament: 'Old Testament', summary: 'Judgment and a remnant hope for Jerusalem.' },
  { name: 'Haggai', testament: 'Old Testament', summary: 'A call to rebuild the temple after exile.' },
  { name: 'Zechariah', testament: 'Old Testament', summary: 'Visions encouraging restoration and faithful leadership.' },
  { name: 'Malachi', testament: 'Old Testament', summary: 'Closing prophetic appeals about worship and covenant.' },
  { name: 'Matthew', testament: 'New Testament', summary: 'A Gospel presenting Jesus’ teaching, including the Sermon on the Mount.' },
  { name: 'Mark', testament: 'New Testament', summary: 'A concise Gospel narrative of Jesus’ ministry.' },
  { name: 'Luke', testament: 'New Testament', summary: 'A Gospel with attention to prayer, the poor, and outsiders.' },
  { name: 'John', testament: 'New Testament', summary: 'A Gospel of signs, discourses, and the Word made flesh.' },
  { name: 'Acts', testament: 'New Testament', summary: 'The early church’s growth from Jerusalem outward.' },
  { name: 'Romans', testament: 'New Testament', summary: 'Paul’s letter on faith, community, and life together.' },
  { name: '1 Corinthians', testament: 'New Testament', summary: 'Counsel to a divided church, including a chapter on love.' },
  { name: '2 Corinthians', testament: 'New Testament', summary: 'Paul’s defense of ministry and appeal for reconciliation.' },
  { name: 'Galatians', testament: 'New Testament', summary: 'Freedom in Christ and the fruit of the Spirit.' },
  { name: 'Ephesians', testament: 'New Testament', summary: 'Unity, household life, and spiritual maturity.' },
  { name: 'Philippians', testament: 'New Testament', summary: 'A letter of partnership, joy, and steadfastness.' },
  { name: 'Colossians', testament: 'New Testament', summary: 'Christ’s sufficiency and practical community life.' },
  { name: '1 Thessalonians', testament: 'New Testament', summary: 'Encouragement for a young church and hope.' },
  { name: '2 Thessalonians', testament: 'New Testament', summary: 'Further counsel on work, endurance, and expectation.' },
  { name: '1 Timothy', testament: 'New Testament', summary: 'Pastoral advice on teaching and church order.' },
  { name: '2 Timothy', testament: 'New Testament', summary: 'A personal charge to remain faithful in teaching.' },
  { name: 'Titus', testament: 'New Testament', summary: 'Instructions for orderly community leadership.' },
  { name: 'Philemon', testament: 'New Testament', summary: 'A short appeal for reconciliation between believers.' },
  { name: 'Hebrews', testament: 'New Testament', summary: 'A sermon-letter on faith, priesthood, and perseverance.' },
  { name: 'James', testament: 'New Testament', summary: 'Practical wisdom on speech, care for the poor, and works.' },
  { name: '1 Peter', testament: 'New Testament', summary: 'Encouragement for believers facing hardship.' },
  { name: '2 Peter', testament: 'New Testament', summary: 'A call to growth, memory, and watchfulness.' },
  { name: '1 John', testament: 'New Testament', summary: 'Fellowship, love, and assurance in community.' },
  { name: '2 John', testament: 'New Testament', summary: 'A brief letter on truth and love.' },
  { name: '3 John', testament: 'New Testament', summary: 'A brief letter on hospitality and faithful support.' },
  { name: 'Jude', testament: 'New Testament', summary: 'A short appeal to contend for the shared faith.' },
  { name: 'Revelation', testament: 'New Testament', summary: 'Apocalyptic visions addressed to churches in Asia Minor.' },
]

export const JESUS_NOTE = 'Educational historical & textual study only — GantryVane does not impersonate Jesus or any religious figure, answer prayers, or claim spiritual authority.'

export const JESUS_OVERVIEW = 'In the 1st century, Galilee and Judea were under Roman rule, with Jewish religious life centered on the Temple, synagogue teaching, and the Hebrew scriptures. Christians regard Jesus of Nazareth as the Christ. In Islam, Jesus (Isa) is honored as a prophet and messiah, not as God. Historians and ethicists also study his teachings as influential texts in the history of ideas. These descriptions are educational and do not rank faiths.'

export const GREATEST_COMMANDMENTS = [
  { ref: 'Matthew 22:37', text: 'Jesus said unto him, Thou shalt love the Lord thy God with all thy heart, and with all thy soul, and with all thy mind.' },
  { ref: 'Matthew 22:38', text: 'This is the first and great commandment.' },
  { ref: 'Matthew 22:39', text: 'And the second is like unto it, Thou shalt love thy neighbour as thyself.' },
]

export const PARABLE_SUMMARIES = [
  { title: 'Good Samaritan (Luke 10:25–37)', summary: 'Summary, not a quotation: a traveler is robbed and left hurt. Two religious passers-by go on. A Samaritan, from a group often treated as outsiders, stops, cares for the wounded man, and pays for his recovery. The story is commonly read as a lesson in neighbor-love that crosses social boundaries.' },
  { title: 'Prodigal Son (Luke 15:11–32)', summary: 'Summary, not a quotation: a younger son leaves home and wastes his inheritance. When he returns in need, his father welcomes him. The older brother is hurt by the celebration. The parable is commonly studied as a story about return, mercy, and family tension.' },
  { title: 'Serving Others & Peacemaking', summary: 'Study note: several Gospel teachings, including the Beatitudes and the command to love one’s neighbor, are often read together as calls to mercy, service, and peacemaking. This is a thematic summary, not a new quotation.' },
]

export const STUDY_CONTEXT: Record<string, { summary: string; context: string; themes: string[] }> = {
  'gen-1': { summary: 'An opening creation account in Genesis.', context: 'Ancient Near Eastern audiences heard creation stories as accounts of order, light, and a world fit for life.', themes: ['Stewardship', 'Wisdom'] },
  'ps-23': { summary: 'A psalm of trust using shepherd imagery.', context: 'Psalms were sung and prayed in ancient Israel. Shepherd language was familiar in a pastoral society.', themes: ['Peace', 'Courage'] },
  'ps-121': { summary: 'A pilgrimage song about help and protection.', context: 'Songs of ascent were associated with journeys toward Jerusalem.', themes: ['Courage', 'Peace'] },
  'prov-3': { summary: 'Wisdom sayings about trust and direction.', context: 'Proverbs collects short teachings for daily conduct.', themes: ['Wisdom', 'Humility'] },
  'prov-15': { summary: 'A saying about gentle speech.', context: 'Wisdom literature often treats speech as a moral skill.', themes: ['Peace', 'Wisdom'] },
  'micah-6': { summary: 'A prophetic summary of justice, mercy, and humility.', context: 'Micah addressed communities in the 8th century BCE.', themes: ['Humility', 'Compassion', 'Stewardship'] },
  'matt-5': { summary: 'The Beatitudes open the Sermon on the Mount.', context: 'Matthew presents Jesus teaching crowds in 1st-century Galilee.', themes: ['Compassion', 'Peace', 'Humility'] },
  'matt-7': { summary: 'The Golden Rule in Matthew.', context: 'Similar reciprocity teachings appear in several ancient ethical traditions.', themes: ['Compassion', 'Wisdom'] },
  'john-1': { summary: 'The prologue of the Gospel of John.', context: 'John opens with poetic language about the Word, life, and light.', themes: ['Wisdom'] },
  'cor-13': { summary: 'A passage on love, often called charity in the KJV.', context: 'Paul wrote to a divided church in Corinth.', themes: ['Compassion', 'Forgiveness', 'Peace'] },
  'gal-5': { summary: 'A list called the fruit of the Spirit.', context: 'Galatians discusses community life and ethical character.', themes: ['Peace', 'Compassion'] },
  'phil-4': { summary: 'An encouragement to dwell on what is true and praiseworthy.', context: 'Philippians is a letter of partnership and steadiness.', themes: ['Wisdom', 'Courage'] },
}

export const COMPANION_TEXTS = [
  { id: 'tanakh', title: 'Tanakh / Torah', note: 'The Hebrew Bible, including the Torah, is central to Jewish life. Communities differ in interpretation and practice. This card is a study pointer, not a quotation from a copyrighted translation.' },
  { id: 'quran', title: 'Qur’an', note: 'The Qur’an is the central scripture of Islam. Muslims recite it in Arabic; translations are interpretive aids. This prototype does not embed a copyrighted English translation.' },
  { id: 'gita', title: 'Bhagavad Gita', note: 'The Bhagavad Gita is a dialogue within the Mahabharata, widely studied in Hindu traditions. Themes often discussed include duty, devotion, and discernment.' },
  { id: 'dhammapada', title: 'Dhammapada', note: 'The Dhammapada is a collection of verses in the Buddhist Pali canon. It is often read for ethical conduct and mental training.' },
  { id: 'ggs', title: 'Guru Granth Sahib', note: 'The Guru Granth Sahib is the central scripture of Sikhism, revered as the living Guru. It includes hymns from the Sikh Gurus and other saints.' },
  { id: 'tao', title: 'Tao Te Ching', note: 'The Tao Te Ching is a foundational Taoist text associated with Laozi. Readers often study its short chapters on simplicity, balance, and non-forcing.' },
  { id: 'analects', title: 'Analects', note: 'The Analects collect sayings associated with Confucius and his students. They are studied for ethics, learning, and social responsibility.' },
  { id: 'humanist', title: 'Humanist / Philosophical classics', note: 'Secular ethical study can include public-domain philosophy and humanist statements about dignity, reason, and mutual care. No single classic speaks for every non-religious person.' },
]

export function passageText(passage: KjvPassage): string {
  return passage.verses.map((verse) => `${verse.ref} ${verse.text}`).join(' ')
}
