import {prepare2DCommunityMedal} from './year-book-medal.mjs';
import {yearJST,meetupCategory,meetupCategoryLabel} from './personal-best-core.mjs';
export function aggregateYear({history,communityId,year,coverageComplete,coverageFrom,coverageTo,allowPartial=false}) {
 if((coverageComplete!==true&&!allowPartial)||!Array.isArray(history)||!Number.isInteger(year))return {status:'HOLD'};
 const rows=history.filter(x=>x.community_id===communityId&&x.is_ca_meetup===true);
 if(rows.some(x=>!x.id||!Number.isFinite(Date.parse(x.starts_at))||!Number.isFinite(Date.parse(x.ends_at))||Date.parse(x.ends_at)<Date.parse(x.starts_at))||new Set(rows.map(x=>x.id)).size!==rows.length)return {status:'HOLD'};
 rows.sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at)||String(a.id).localeCompare(String(b.id)));
 const selected=rows.filter(x=>yearJST(Date.parse(x.starts_at))===year),months=Array(12).fill(0);
 const start=Date.UTC(year,0,1)-32400000,end=Date.UTC(year+1,0,1)-32400000-1;
 const from=Date.parse(coverageFrom),to=Date.parse(coverageTo);
 const full=coverageComplete===true&&(!allowPartial||Number.isFinite(from)&&Number.isFinite(to)&&from<=start&&to>=end);
 if(!selected.length&&full)return {status:'EMPTY',year,months,activeMonths:0,meetups:0,total:0,best:null,records:0,partial:false};
 const valid=x=>Number.isSafeInteger(x.checkin_count)&&x.checkin_count>=0;
 for(const x of selected)months[new Date(Date.parse(x.starts_at)+32400000).getUTCMonth()]++;
 if(allowPartial&&!full)for(let i=0;i<12;i++)if(months[i]===0&&!(coverageComplete===true&&from<=Date.UTC(year,i,1)-32400000&&to>=Date.UTC(year,i+1,1)-32400000-1))months[i]=null;
 const known=selected.filter(valid),complete=selected.every(valid);let best=null;
 if(complete)for(const x of selected)if(!best||x.checkin_count>best.checkin_count)best=x;
 let records=null;
 if(full&&rows.filter(x=>yearJST(Date.parse(x.starts_at))<=year).every(valid)){
 records=0;for(const x of selected){const prior=rows.filter(y=>Date.parse(y.starts_at)<Date.parse(x.starts_at));const groups=[prior,prior.filter(y=>yearJST(Date.parse(y.starts_at))===year),prior.filter(y=>meetupCategoryLabel(x)&&meetupCategoryLabel(y)&&meetupCategory(y)===meetupCategory(x))];if(x.checkin_count>0&&groups.some(g=>g.length&&g.every(y=>y.checkin_count<x.checkin_count)))records++;}}
 return {status:'READY',year,months,activeMonths:!full&&!selected.length?null:months.filter(Boolean).length,meetups:!full&&!selected.length?null:selected.length,total:complete&&selected.length?known.reduce((s,x)=>s+x.checkin_count,0):null,best,records,partial:!full||!complete};
}

const partialNotice='取得済みの活動データをもとに集計しています。未取得の実績は集計対象外です。';
const metricText=(value,unit)=>value===null||value===undefined?'集計対象外':String(value)+unit;

// Feature-only view; caller supplies authenticated, server-aggregated data.
export function showYearBook({data,communityName,medalImage,medalSources,onClose,root=document.body}) {
 if(!['READY','EMPTY'].includes(data?.status))return ()=>{};
 const el=document.createElement('section');el.className='yb-book';el.setAttribute('role','dialog');el.setAttribute('aria-label','YEAR BOOK');root.append(el);
 const add=(tag,value,parent=el)=>{const n=document.createElement(tag);n.textContent=value;parent.append(n);return n;};
 const button=(label,fn,kind='primary')=>{const b=add('button',label);b.type='button';b.className='yb-action yb-'+kind;b.onclick=fn;return b;};
 let preparedMedal=medalImage; if(!preparedMedal&&medalSources?.length)void prepare2DCommunityMedal(medalSources).then(image=>{if(el.isConnected)preparedMedal=image;});
 const close=()=>{el.remove();onClose?.();};let page=0;
 const render=()=>{el.replaceChildren();el.dataset.page=String(page+1);el.scrollTop=0;add('small',`CA CLOVER YEAR BOOK ${data.year}`).className='yb-kicker';
 if(data.partial){add('p',partialNotice).className='yb-data-note';}if(data.status==='EMPTY'){add('p','昨年のミートアップ開催数：0回');add('p','新しい一年、あなたらしい一歩から。これからの活動を応援しています。');add('p','今年も、自分らしく。');button('ホームに戻る',close,'secondary');return;}
 if(page===0){const hero=add('div','');hero.className='yb-year-hero';add('strong',String(data.year),hero).className='yb-year';add('p','🍀').className='yb-emblem';const greeting=add('h2','');greeting.className='yb-greeting';add('span','あけまして',greeting);add('span','おめでとうございます。',greeting);const copy=add('div','');copy.className='yb-cover-copy';for(const lines of [['イベントの準備、当日の運営、仲間への気配り。'],['数字には表せない努力も、','たくさんあったことでしょう。'],['一つひとつの活動を積み重ねてきた、','あなたの一年。'],['新しい一年を始めるその前に。','まずは、頑張った自分を褒めてあげましょう。'],['一年間、本当にお疲れさまでした。']]){const paragraph=add('p','',copy);for(const line of lines)add('span',line,paragraph); }}
 if(page===1){add('p','🏆').className='yb-trophy';add('h2',data.partial?'取得済みの記録で、一番仲間が集まった日':'昨年、一番仲間が集まった日');if(!data.best&&data.partial)add('p','最高チェックイン：集計対象外');if(data.best){const metric=add('div','');metric.className='yb-best';if(communityName)add('small',communityName,metric);add('p',new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',dateStyle:'long'}).format(new Date(data.best.starts_at)),metric);add('h2',`${data.best.checkin_count}人`,metric).className='yb-count';add('p',data.best.campfire_live_event_name??'',metric);for(const s of ['あの日の景色を覚えていますか？','たくさんの仲間が集い、同じ時間を楽しんだ一日。','あなたが積み重ねてきた活動の、素敵な成果ですね。'])add('p',s);}}
 if(page===2){add('h2','あなたが歩んだ一年');for(const s of ['一回一回のミートアップ。','一人ひとりとの出会い。','その積み重ねが、あなたのコミュニティを育ててきました。'])add('p',s);add('h3',data.year+' ACTIVITY CALENDAR');add('h2','あなたが育てた12か月');const grid=add('div','');grid.className='yb-months';data.months.forEach((n,i)=>{const tile=add('span','',grid);tile.className=n===null?'yb-unknown':n?'yb-active':'yb-inactive';add('small',`${i+1}月`,tile);add('b',n===null?'?':n?'🍀':'—',tile);add('span',metricText(n,'回'),tile);});add('p','一年間のミートアップ開催数');add('h2',metricText(data.meetups,'回')).className=data.meetups===null?'yb-unavailable':'yb-count';if(data.meetups!==null)add('p',`${data.meetups}回の活動、${data.meetups}回の思い出。`);add('p','一つひとつが、あなたのコミュニティの歴史です。');if(data.total!==null||data.partial)add('p',`延べチェックイン ${metricText(data.total,'人')}`);if(data.records>0||data.partial&&data.records===null)add('p',`最高記録更新 ${metricText(data.records,'回')}`);add('p',`活動した月 ${metricText(data.activeMonths,'か月')}`);}
 if(page===3){add('p','🍀').className='yb-emblem';add('h2','一年間頑張ったあなたへ');const farewellCopy=add('div','');farewellCopy.className='yb-farewell-copy';for(const lines of [['仲間の笑顔を思い浮かべながら、','イベントを企画した日。'],['みんなが楽しめるように、','準備を重ねた日。'],['仲間と笑い合い、','素敵な時間を過ごした日。'],['その一日一日が、','あなたのコミュニティを育ててきました。']]){const paragraph=add('p','',farewellCopy);for(const line of lines)add('span',line,paragraph);}for(const s of ['一年間、本当にお疲れさまでした。','頑張った自分に、 最大の拍手を。','CA Clover','今年も、自分らしく。','一年に一度くらい、 自慢しちゃいませんか？','あなたが積み重ねてきた一年間の活動。','仲間のCAにも、ぜひ紹介してみてください。']){const msg=add('p',s);if(s.startsWith('頑張った自分に、'))msg.className='yb-applause';if(s==='今年も、自分らしく。')msg.className='yb-farewell';}button('みんなに自慢する！',async()=>{try{await shareYearBook(data,communityName,el,preparedMedal);}catch(e){if(e.name!=='AbortError')add('p','画像の保存に失敗しました。');}});button('ホームに戻る',close,'secondary');add('small','○ ○ ○ ●').className='yb-pagination';return;}
 button(page===0?'一年を振り返る':'次へ',()=>{page++;render();});add('small',Array.from({length:4},(_,i)=>i===page?'●':'○').join(' ')).className='yb-pagination';};render();return ()=>el.remove();
}
export async function shareYearBook(data,communityName,previewRoot,medalImage){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;const ctx=canvas.getContext('2d');
 const gold='#e4ca91',white='#f8f3e7',green='#103d2c';
 ctx.fillStyle=green;ctx.fillRect(0,0,1080,1080);ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.strokeRect(30,30,1020,1020);
 const line=(value,x,y,size,color=white,weight='normal',max=920)=>{ctx.fillStyle=color;ctx.textAlign='center';ctx.font=weight+' '+size+'px sans-serif';ctx.fillText(String(value),x,y,max);};
 line('🍀',540,125,68);line('CA CLOVER YEAR BOOK',540,180,36,gold,'bold');
 // Thin, alternating-length radial rays with a clear central year.
 ctx.strokeStyle=gold;ctx.lineCap='round';for(let i=0;i<32;i++){const a=i*Math.PI/16;const innerX=250,innerY=74;const outerX=i%2===0?405:352,outerY=i%2===0?90:81;ctx.globalAlpha=i%2===0?.8:.48;ctx.lineWidth=i%2===0?3:2;ctx.beginPath();ctx.moveTo(540+Math.cos(a)*innerX,290+Math.sin(a)*innerY);ctx.lineTo(540+Math.cos(a)*outerX,290+Math.sin(a)*outerY);ctx.stroke();}ctx.globalAlpha=1;
 line(data.year,540,326,110,gold,'bold',480);
 // Prefer the existing community medal; otherwise use the common CA Clover icon.
 let hasMedal=false;
 if(medalImage){try{const sourceWidth=medalImage.naturalWidth||medalImage.videoWidth||medalImage.width,sourceHeight=medalImage.naturalHeight||medalImage.videoHeight||medalImage.height;if(sourceWidth>0&&sourceHeight>0){const size=102,scale=Math.min(size/sourceWidth,size/sourceHeight),w=sourceWidth*scale,h=sourceHeight*scale;const probe=document.createElement('canvas');probe.width=probe.height=size;const pc=probe.getContext('2d');pc.drawImage(medalImage,(size-w)/2,(size-h)/2,w,h);pc.getImageData(0,0,1,1);ctx.drawImage(probe,489,365);hasMedal=true;}}catch{/* unavailable or cross-origin: common clover below */}}
 if(!hasMedal){line('🍀',540,446,86);hasMedal=true;}
 const community=String(communityName??'').replace(/\s*[\r\n]+\s*/g,' ').trim();
 ctx.font='bold 50px sans-serif';const measured=ctx.measureText(community).width;const nameSize=Math.max(1,Math.min(50,Math.floor(920*50/Math.max(1,measured))));
 line(community,540,hasMedal?522:435,nameSize,white,'bold');line('あなたが歩んだ一年',540,hasMedal?567:486,36,white);
 const metrics=[['年間ミートアップ',metricText(data.meetups,'回')],...(data.total===null?(data.partial?[['延べチェックイン','集計対象外']]:[]):[['延べチェックイン',`${data.total.toLocaleString('ja-JP')}人`]]),...(data.best?[['最高チェックイン',`${data.best.checkin_count.toLocaleString('ja-JP')}人`]]:data.partial?[['最高チェックイン','集計対象外']]:[]),['活動した月',metricText(data.activeMonths,'か月')]];
 metrics.forEach(([label,value],i)=>{const col=i%2,row=Math.floor(i/2),x=col?558:72,y=(hasMedal?600:533)+row*155;ctx.fillStyle='#244e37';ctx.fillRect(x,y,450,137);line(label,x+225,y+45,31,white);line(value,x+225,y+107,53,gold,'bold',410);});
 if(data.partial){line('取得済みの活動データをもとに集計',540,912,26,gold);line('未取得の実績は集計対象外です。',540,950,26,gold);}else line('一年間頑張った自分に、拍手を。',540,926,37,white,'bold');line(`CA Clover — ${data.year} YEAR BOOK`,540,990,28,gold);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG')),'image/png'));const file=new File([blob],`CA-Clover-${data.year}.png`,{type:'image/png'});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}if(previewRoot?.isConnected&&typeof canvas.toDataURL==='function'){previewRoot.querySelector('.yb-share-preview')?.remove();const image=document.createElement('img');image.className='yb-share-preview';image.alt='年間活動シェアカード';image.style.maxWidth='100%';image.src=canvas.toDataURL('image/png');previewRoot.append(image);}const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
