export type TextRole = 'H1' | 'H2' | 'H3' | 'BODY' | 'SUBCOPY'
export interface TextBlock { role: TextRole; text: string; start_line?: number; end_line?: number }
export interface TextStructure { basis: 'MODEL_OBSERVATION' | 'UNAVAILABLE'; blocks: TextBlock[] }
export interface PositionedBlock extends TextBlock { start: number; end: number }
const ROLES: TextRole[] = ['H1','H2','H3','BODY','SUBCOPY']

/** Validate that role metadata covers the exact transcript, without adding, losing or changing words. */
export function checkedBlocks(text: string, structure?: TextStructure | null): PositionedBlock[] | null {
  if (structure?.basis !== 'MODEL_OBSERVATION' || !structure.blocks?.length) return null
  let cursor = 0
  const blocks: PositionedBlock[] = []
  for (const block of structure.blocks) {
    if (!ROLES.includes(block.role) || typeof block.text !== 'string') return null
    const start = text.indexOf(block.text, cursor)
    if (start < cursor || text.slice(cursor, start).trim()) return null
    blocks.push({...block,start,end:start+block.text.length})
    cursor = start + block.text.length
  }
  return text.slice(cursor).trim() ? null : blocks
}

/** A display fallback for old runs, not a claim about the original image's typography. */
export function basicBlocks(text: string): PositionedBlock[] {
  const lines = text.split('\n')
  const nonempty = lines.filter(l => l.trim()).length
  let offset = 0, visible = 0
  const blocks: PositionedBlock[] = []
  for (const line of lines) {
    const start = offset; offset += line.length + 1
    if (!line.trim()) continue
    let role: TextRole = 'BODY'
    if (/^\s*(?:※|\*|†|‡|\[|출처\s*[:：]|기준\s*[:：]|문의\s*[:：]|주의\s*[:：]|유의사항)/.test(line)) role = 'SUBCOPY'
    else if (nonempty > 1 && visible === 0 && line.length <= 90) role = 'H1'
    else if (nonempty > 2 && visible === 1 && line.length <= 60) role = 'H2'
    blocks.push({text:line,role,start,end:start+line.length}); visible++
  }
  return blocks
}
