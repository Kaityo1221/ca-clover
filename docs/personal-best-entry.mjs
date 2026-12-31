export {communityMedalSources} from './year-book-medal.mjs';
import {showRecord} from './personal-best-ui.mjs';
import {showYearBook} from './year-book.mjs';
export function createPersonalBestEntry({invoke,root}){
 let generation=0,cleanup=()=>{};
 const clear=()=>{generation++;cleanup();cleanup=()=>{};};
 return {clear,async open({feature,communityId,meetupId,communityName,medalImage,medalSources,loadRecordContext,isCurrent=()=>true,action}){
 clear();const current=generation;
 let result;try{result=await invoke({feature,communityId,meetupId,action});}catch{return false;}
 if(current!==generation||!isCurrent()||result?.display!==true)return false;
 let context;
 if(feature==='record'&&typeof loadRecordContext==='function'){
  // Metadata read is optional and bounded; denied/missing preserves the old display.
  let timeout;
  try{context=await Promise.race([Promise.resolve().then(()=>loadRecordContext(result.key)),new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),2500)})]);}catch{context=null;}finally{clearTimeout(timeout);}
  if(current!==generation||!isCurrent())return false;
 }
 const quiet=action==='view'||result.quiet===true;
 let recordClosed=false;
 const onClose=()=>{if(feature==='record'){if(recordClosed)return;recordClosed=true;}if(!quiet)void Promise.resolve(invoke({feature,communityId,meetupId:feature==='record'?result.key:undefined,key:result.key,action:'confirm'})).catch(()=>{});};
 cleanup=feature==='record'?showRecord({record:result.data,context,root,onClose,quiet}):showYearBook({data:result.data,communityName,medalImage,medalSources,root,onClose});return true;
 }};
}
