import { FileText } from 'lucide-react'
import './originalReadButton.css'

export default function OriginalReadButton({count,label='전체 원고 보기',onClick}:{count:number;label?:string;onClick:()=>void}){
 return <button className="ad-original-read-button rd-original-read-all" type="button" aria-haspopup="dialog" onClick={onClick}><span className="rd-original-read-label"><FileText size={13}/>{label}</span><span className="rd-original-read-count">{count.toLocaleString()}자</span></button>
}
