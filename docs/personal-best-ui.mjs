export const comments = {"community-day": "たくさんの笑顔が集まりましたね。あなたが育ててきたコミュニティの成果です。", "raid-day": "仲間と力を合わせる楽しさを、たくさんの人に届けましたね。", "raid-hour": "日々の地道な活動が、新しい記録につながりましたね。", "hatch-day": "みんなと歩んだ一歩一歩が、素敵な記録になりましたね。", "research-day": "仲間と発見する楽しさを、たくさんの人に届けましたね。", "spotlight": "何気ない日常を、みんなの特別な時間に変えましたね。", "max-monday": "毎週の積み重ねが、仲間の輪を広げていますね。", "max-battle-day": "仲間との団結が、大きな成果につながりましたね。", "go-fest": "たくさんの仲間と、忘れられない一日を作りましたね。", "go-tour": "あなたのおかげで、たくさんの冒険と思い出が生まれましたね。", "wild-area": "仲間と挑んだ冒険が、新しい記録を生み出しましたね。", "trade": "ポケモンの交換を通じて、人と人との絆を育てましたね。", "other": "あなたのアイデアと行動力が、仲間の笑顔につながりましたね。"};
export function showRecord({record,onClose,root=document.body,quiet=false}) {
 if(record?.status!=='RECORD'||!record.flags?.length)return ()=>{};
 if(quiet){
  const el=document.createElement('section');el.className='pb-record-static';
  const heading=document.createElement('h3');heading.textContent='最高記録';el.append(heading);
  const count=document.createElement('p');count.textContent=record.count+'人';el.append(count);
  const flags=document.createElement('p');flags.textContent=record.flags.map(f=>({historic:'歴代最高',annual:'年間最高',category:'カテゴリ最高'})[f]).filter(Boolean).join('・');el.append(flags);
  const button=document.createElement('button');button.type='button';button.textContent='閉じる';button.onclick=()=>{el.remove();onClose?.();};el.append(button);root.append(el);return ()=>el.remove();
 }
 const el=document.createElement('section');el.className='pb-celebration '+(record.flags.includes('historic')?'pb-gold':'pb-green');el.setAttribute('role','status');
 const heading=document.createElement('h2');heading.textContent=record.flags.length===3?'TRIPLE RECORD':record.flags.length===2?'DOUBLE RECORD':'NEW RECORD';el.append(heading);
 for(const value of [record.count+'人',comments[record.category]??comments.other,'今日の自分に、拍手を。']){const p=document.createElement('p');p.textContent=value;el.append(p);}
 const button=document.createElement('button');button.textContent='閉じる';button.onclick=()=>{el.remove();onClose?.();};el.append(button);root.append(el);return ()=>el.remove();
}
