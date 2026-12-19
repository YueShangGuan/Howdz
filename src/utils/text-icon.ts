export const TEXT_ICON_LINE_HEIGHT = 1.05

export function getFittedIconTextSize(
  text: string | undefined,
  fontSize: string | number | undefined,
  boxSize: string | number | undefined
) {
  const baseSize = Number.parseFloat(String(fontSize)) || 28
  const box = Number.parseFloat(String(boxSize || ''))
  const charCount = Array.from(String(text || '').slice(0, 4)).length
  if (!charCount || !box) return baseSize

  const charsPerLine = Math.min(2, charCount)
  const lineCount = Math.ceil(charCount / 2)
  const scale = Math.min(
    box / (charsPerLine * baseSize),
    box / (lineCount * baseSize * TEXT_ICON_LINE_HEIGHT),
    1
  )
  return Math.max(Math.floor(baseSize * scale), 1)
}
