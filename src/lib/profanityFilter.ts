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

const GREETING_PATTERNS = [
  /^안녕+하?세?요?[.!?~]*$/,
  /^하이+[.!?~]*$/,
  /^헬로+[.!?~]*$/,
  /^ㅎㅇ+$/,
  /^ㅎㅎ+$/,
  /^ㅋ+$/,
  /^ㄱㄱ+$/,
  /^hi+[.!?~]*$/i,
  /^hello+[.!?~]*$/i,
  /^hey+[.!?~]*$/i,
  /^yo+[.!?~]*$/i,
  /^sup[.!?~]*$/i,
  /^반갑습니다[.!?~]*$/,
  /^감사합니다[.!?~]*$/,
  /^수고하세요[.!?~]*$/,
  /^테스트+[.!?~]*$/,
  /^test+[.!?~]*$/i,
  /^ㅇㅇ+$/,
  /^ㄴㄴ+$/,
  /^ㅎ+$/,
  /^\.+$/,
  /^ㅋㅋ+$/,
  /^ㅎㅎ+$/,
  /^ㅠㅠ+$/,
  /^ㅜㅜ+$/,
]

export function containsProfanity(text: string): boolean {
  const normalized = text.replace(/\s/g, '')
  return PROFANITY_PATTERNS.some((p) => p.test(normalized))
}

export function isGreetingOrNoise(text: string): boolean {
  const normalized = text.replace(/\s/g, '').trim()
  if (normalized.length <= 2) return true
  return GREETING_PATTERNS.some((p) => p.test(normalized))
}
