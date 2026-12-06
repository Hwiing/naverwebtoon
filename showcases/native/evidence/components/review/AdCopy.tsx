import type { TextStructure } from '../../api/textStructure'
import { basicBlocks, checkedBlocks } from '../../api/textStructure'
import { MarkedText } from './MarkedText'
import './adCopy.css'

export default function AdCopy({ text, structure, label, marks = [], active = 0, onSelect = () => {}, setRef }: {
  text: string; structure?: TextStructure | null; label: string; marks?: {term:string;n:number;kind?:string}[]; active?:number
  onSelect?: (n:number)=>void; setRef?: (n:number,el:HTMLElement|null)=>void
}) {
  const verified = checkedBlocks(text,structure)
  const blocks = verified ?? basicBlocks(text)
  const terms = marks.map(m=>({...m,start:text.indexOf(m.term)})).filter(m=>m.term && m.start>=0)
  return <article className="ad-copy" aria-label={label} data-structure-basis={verified ? 'MODEL_OBSERVATION' : 'BASIC_FORMAT'}>
    {blocks.map((block,i)=>{
      const Tag = block.role === 'H1' ? 'h3' : block.role === 'H2' ? 'h4' : block.role === 'H3' ? 'h5' : 'p'
      const fragments = terms.flatMap(m=>{
        const start=Math.max(block.start,m.start), end=Math.min(block.end,m.start+m.term.length)
        return end>start ? [{term:text.slice(start,end),n:m.n,kind:m.kind}] : []
      })
      return <Tag key={i} className={`ad-copy-${block.role.toLowerCase()}`} data-text-role={block.role}>
        <MarkedText text={block.text} marks={fragments} active={active} onSelect={onSelect} setRef={setRef}/>
      </Tag>
    })}
  </article>
}
