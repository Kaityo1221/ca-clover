// Pure feature-only record evaluation. No network or persistence.
const time = v => typeof v === 'string' && v.trim() ? Date.parse(v) : NaN;
const validCount = v => Number.isSafeInteger(v) && v >= 0;
const jst = t => new Date(t + 9*3600000);
export const yearJST = t => jst(t).getUTCFullYear();
export function category(label) {
 const s=String(label??'').normalize('NFKC').toLowerCase();
 const rules=[['community-day',/community[ -]?day|コミュニティ[・ ]?デイ/],['raid-day',/raid[ -]?day|レイドデイ/],['raid-hour',/raid[ -]?hour|レイドアワー/],['hatch-day',/hatch[ -]?day|ふかの日/],['research-day',/research[ -]?day|リサーチデイ/],['spotlight',/spotlight|スポットライトアワー/],['max-monday',/max monday|マックスマンデー/],['max-battle-day',/max battle day|マックスバトルデイ/],['go-fest',/go fest/],['go-tour',/go tour/],['wild-area',/wild area|ワイルドエリア/],['trade',/交換会|trading event/]];
 const hits=rules.filter(([,re])=>re.test(s)); return hits.length===1?hits[0][0]:'other';
}
export function meetupCategoryLabel(m) {
 const official=String(m?.campfire_live_event_name??'').trim();
 const title=String(m?.title??'').trim();
 return m?.is_passcode_reward_eligible===false ? title : (official||title);
}
export function meetupCategory(m) {return category(meetupCategoryLabel(m));}
export function evaluateRecord({candidate:c,history,coverageComplete,observation,now,activation}) {
 const start=time(c?.starts_at),end=time(c?.ends_at),n=time(now),active=time(activation);
 const hold=reason=>({status:'HOLD',reason});
 if(!c?.id||!c.community_id||c.is_ca_meetup!==true||![start,end,n,active].every(Number.isFinite)||end<start||n<end||!validCount(c.checkin_count))return hold('invalid');
 if(end<active||c.checkin_count===0)return {status:'QUIET'};
 const earliest=end+10800000,day=jst(end);day.setUTCHours(22,0,0,0);const cutoff=day.getTime()-32400000;
 const observed=time(observation?.observed_at);
 if(n<earliest||observation?.success!==true||observation?.partial===true||observation.meetup_id!==c.id||observation.community_id!==c.community_id||observation.checkin_count!==c.checkin_count||!Number.isFinite(observed)||observed<=end||observed>n)return hold('observation');
 if(earliest>cutoff||observed>cutoff){const next=jst(end);next.setUTCDate(next.getUTCDate()+1);next.setUTCHours(5,0,0,0);const morning=next.getTime()-32400000;if(n<morning||observed<morning)return hold('morning');}
 if(coverageComplete!==true||!Array.isArray(history))return hold('coverage');
 const prior=history.filter(x=>x.community_id===c.community_id&&x.is_ca_meetup===true&&x.id!==c.id);
 if(prior.some(x=>!Number.isFinite(time(x.starts_at))))return hold('history');
 const rows=prior.filter(x=>time(x.starts_at)<start);
 if(new Set(rows.map(x=>x.id)).size!==rows.length||rows.some(x=>!x.id||!validCount(x.checkin_count)||!Number.isFinite(time(x.ends_at))||time(x.ends_at)<time(x.starts_at)||time(x.ends_at)>n))return hold('history');
 const cat=meetupCategory(c),groups={historic:rows,annual:rows.filter(x=>yearJST(time(x.starts_at))===yearJST(start)),category:rows.filter(x=>meetupCategoryLabel(x)&&meetupCategory(x)===cat)};
 if(!meetupCategoryLabel(c))groups.category=[];
 const baseline=Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length?Math.max(...v.map(x=>x.checkin_count)):null]));
 const flags=Object.keys(baseline).filter(k=>baseline[k]!==null&&c.checkin_count>baseline[k]);
 return {status:flags.length?'RECORD':'QUIET',flags,baseline,category:cat,count:c.checkin_count};
}
