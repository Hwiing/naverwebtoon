import type { Bundle } from './workflow'

// Stop at the end of the line when a generated annotation lacks its closing bracket.
// Never consume the next paragraph to find a later closing parenthesis.
export function parentMessageText(text: string): string {
  return text
    .replace(
      /[ \t]*(?:[(（][ \t]*supports[ \t]*[:：][ \t]*[^\r\n)）]*(?:[)）]|(?=\r?\n|$))|\[[ \t]*supports[ \t]*[:：][ \t]*[^\r\n\]]*(?:\]|(?=\r?\n|$)))/gi,
      '',
    )
    .trim()
}

export function presentParentMessage(message: NonNullable<Bundle['message']>) {
  return {
    ...message,
    body: parentMessageText(message.body),
    sections: message.sections
      ? {
          strength: parentMessageText(message.sections.strength),
          improvement: parentMessageText(message.sections.improvement),
          context: parentMessageText(message.sections.context),
          guidance: parentMessageText(message.sections.guidance),
        }
      : message.sections,
  }
}
