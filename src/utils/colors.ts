export type ToneId = 'red' | 'purple' | 'green' | 'orange' | 'yellow' | 'blue'

export interface ToneColorDef {
  id: ToneId
  name: string
  lightBg: string // hex without '#'
  lightFg: string // hex without '#'
  darkBg: string  // hex without '#'
  darkFg: string  // hex without '#'
}

export const TONE_COLORS: readonly ToneColorDef[] = [
  { id: 'red', name: '红', lightBg: 'f8dae1', lightFg: '93626e', darkBg: '472931', darkFg: 'e8adbb' },
  { id: 'purple', name: '紫', lightBg: 'e9def8', lightFg: '533d6f', darkBg: '392d48', darkFg: 'cab5e8' },
  { id: 'green', name: '绿', lightBg: 'e9f5d0', lightFg: '526924', darkBg: '38441f', darkFg: 'b9cf8b' },
  { id: 'orange', name: '橙', lightBg: 'fce2d7', lightFg: '764632', darkBg: '4b3126', darkFg: 'eebda8' },
  { id: 'yellow', name: '黄', lightBg: 'fbf5d6', lightFg: '837941', darkBg: '4a4425', darkFg: 'f7ebad' },
  { id: 'blue', name: '蓝', lightBg: 'd3e8fa', lightFg: '264c6f', darkBg: '23374a', darkFg: 'a0c8eb' }
] as const

const TONE_MAP: Record<ToneId, ToneColorDef> = Object.fromEntries(
  TONE_COLORS.map((c) => [c.id, c])
) as Record<ToneId, ToneColorDef>

export const isToneId = (value: string): value is ToneId => {
  return (value as ToneId) in TONE_MAP
}

export const getTonePair = (
  tone: ToneId,
  theme: 'light' | 'dark'
): { bg: string; fg: string } => {
  const def = TONE_MAP[tone]
  if (!def) return { bg: 'transparent', fg: 'inherit' }
  if (theme === 'dark') {
    return { bg: `#${def.darkBg}`, fg: `#${def.darkFg}` }
  }
  return { bg: `#${def.lightBg}`, fg: `#${def.lightFg}` }
}

export const isHexColor = (value?: string): boolean => {
  if (!value) return false
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
}

