const PROFANITY_PATTERNS = [
  /시[이]?발/,
  /씨[이]?발/,
  /ㅅㅂ/,
  /ㅆㅂ/,
  /씹/,
  /좆/,
  /ㅈㄹ/,
  /개[새세]끼/,
  /병[신싄]/,
  /ㅂㅅ/,
  /지[이]?랄/,
  /꺼[져저]/,
  /닥[쳐처]/,
  /미친[놈년]/,
  /또[라랄]이/,
  /찐[따짜]/,
  /fuck/i,
  /shit/i,
  /bitch/i,
  /ass\s?hole/i,
  /damn/i,
]

export function containsProfanity(text: string): boolean {
  const normalized = text.replace(/\s/g, '')
  return PROFANITY_PATTERNS.some((p) => p.test(normalized))
}
