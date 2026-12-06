import { PictureInPicture2 } from 'lucide-react'
import './agentWindowControl.css'

export default function AgentWindowControl({detached=false,onClick,label:customLabel}:{label?:string;detached?:boolean;onClick:()=>void}){
 const label=customLabel??(detached?'원래 화면에 붙이기':'별도 창으로 열기')
 return <button type="button" className={`rd-agent-corner-control ${detached?'is-detached':''}`} title={label} aria-label={label} onClick={onClick}><PictureInPicture2 size={15} strokeWidth={1.5} aria-hidden="true"/></button>
}
