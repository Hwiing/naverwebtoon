import { needsReviewAnswers } from '../../api/reviewPresentation'
import type { ReviewSummary } from '../../api/types'
import { isReviewRead, unreadCount } from '../../api/readState'
export interface WorkspaceRecord {
 id:string;title:string;brand:string;format:string;files?:number;date:string;time:string;
 state:'ready'|'running'|'failed';image:string;text:string;note:string;needsAnswer:boolean;issueCount?:number;questionCount?:number;fixCount?:number;checkCount?:number
 waiting?:boolean;when?:string;createdAt?:string;sufficiency?:ReviewSummary['sufficiency'];selfChecked?:boolean;read?:boolean;cardTotal?:number;unread?:number
}
const day=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit'})
/* 날짜·시간 표시 (2026-11-30): 오늘이면 '오늘 11:25', 아니면 '26.11.27 14:33' (한국 시간) */
const ymdParts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'})
export function formatWhen(iso?:string,now=new Date()):string{
 const d=new Date(iso??''); if(!Number.isFinite(d.getTime()))return '날짜 미확인'
 const [y,m,dd]=ymdParts.format(d).split('-'),t=clock.format(d)
 return ymdParts.format(d)===ymdParts.format(now)?`오늘 ${t}`:`${y.slice(2)}.${m}.${dd} ${t}`
}
const clock=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false})
export function workspaceRecord(row:ReviewSummary):WorkspaceRecord {
 const date=new Date(row.updatedAt??row.createdAt),valid=Number.isFinite(date.getTime())
 const needsAnswer=needsReviewAnswers(row.aiStatus,row.questionCount)
 const state=row.status==='FAILED'||row.aiStatus==='failed'?'failed':!needsAnswer&&(row.status==='PENDING'||row.status==='RUNNING')?'running':'ready'
 return {when:formatWhen(row.updatedAt??row.createdAt),createdAt:row.createdAt,waiting:row.status==='PENDING',sufficiency:row.sufficiency,selfChecked:!!row.selfCheck,read:isReviewRead(row.reviewId,row.updatedAt),cardTotal:row.cardKeys?.length,unread:row.cardKeys?unreadCount(row.reviewId,row.cardKeys):undefined,id:row.reviewId,title:row.title.trim()||'제목 없는 광고',brand:row.requester,format:row.format==='IMAGE'?'이미지':'문구',files:row.imageCount,date:valid?day.format(date):'날짜 미확인',time:valid?clock.format(date):'',state,image:row.thumbnailUrl??'',questionCount:row.questionCount,fixCount:row.fixCount,checkCount:row.checkCount,text:row.adText,needsAnswer,
 note:state==='failed'?'분석을 완료하지 못했어요. 원본 자료와 실행 상태를 확인해 주세요.':state==='running'?'광고를 분석하고 있어요. 상태는 자동으로 갱신됩니다.':needsAnswer?'광고만으로 확인하지 못한 내용이 있어요. 질문을 확인해 주세요.':'분석 결과와 연결된 근거를 확인할 수 있어요.'}
}
export function sortWorkspaceRows(rows:ReviewSummary[]){return [...rows].sort((a,b)=>{const x=Date.parse(a.updatedAt??a.createdAt),y=Date.parse(b.updatedAt??b.createdAt);return (Number.isFinite(y)?y:0)-(Number.isFinite(x)?x:0)})}
