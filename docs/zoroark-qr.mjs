// Local QR encoder: byte mode, version 8-L, mask 0. No network requests.
export function qrSvg(value){
 const bytes=new TextEncoder().encode(value);if(bytes.length>192)throw Error("QR URL too long");
 const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 put(4,4);put(bytes.length,8);for(const b of bytes)put(b,8);put(0,Math.min(4,1552-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let i=0;data.length<194;i++)data.push(i%2?17:236);
 const mul=(a,b)=>{let z=0;while(b){if(b&1)z^=a;b>>=1;a=(a<<1)^((a&128)?285:0)}return z};
 let gen=[1],root=1;for(let i=0;i<24;i++){const next=Array(gen.length+1).fill(0);gen.forEach((g,j)=>{next[j]^=g;next[j+1]^=mul(g,root)});gen=next;root=mul(root,2)}
 const blocks=[data.slice(0,97),data.slice(97)],ecc=blocks.map(b=>{const rem=[...b,...Array(24).fill(0)];for(let i=0;i<97;i++){const f=rem[i];for(let j=0;j<gen.length;j++)rem[i+j]^=mul(gen[j],f)}return rem.slice(97)});
 const code=[];for(let i=0;i<97;i++)for(const b of blocks)code.push(b[i]);for(let i=0;i<24;i++)for(const b of ecc)code.push(b[i]);
 const n=49,m=Array.from({length:n},()=>Array(n).fill(null));const set=(x,y,v)=>{if(x>=0&&y>=0&&x<n&&y<n)m[y][x]=v?1:0};
 for(const [cx,cy] of [[3,3],[45,3],[3,45]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4)}
 for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}
 for(const y of [6,24,42])for(const x of [6,24,42]){if((x===6&&y===6)||(x===42&&y===6)||(x===6&&y===42))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
 const fmt=0x77c4;const bit=(v,i)=>(v>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,bit(fmt,i));set(8,7,bit(fmt,6));set(8,8,bit(fmt,7));set(7,8,bit(fmt,8));for(let i=9;i<15;i++)set(14-i,8,bit(fmt,i));
 for(let i=0;i<8;i++)set(n-1-i,8,bit(fmt,i));for(let i=8;i<15;i++)set(8,n-15+i,bit(fmt,i));set(8,n-8,1);
 let rem=8;for(let i=0;i<12;i++)rem=(rem<<1)^((rem>>>11)*0x1f25);const ver=(8<<12)|rem;for(let i=0;i<18;i++){const a=n-11+i%3,b=Math.floor(i/3);set(a,b,bit(ver,i));set(b,a,bit(ver,i))}
 let k=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<n;v++){const y=((right+1)&2)===0?n-1-v:v;for(let j=0;j<2;j++){const x=right-j;if(m[y][x]!==null)continue;const b=k<code.length*8?bit(code[k>>>3],7-(k&7)):0;k++;set(x,y,b^((x+y)%2===0?1:0))}}}
 let path="";for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y][x])path+="M"+(x+4)+" "+(y+4)+"h1v1h-1z";
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 57 57" role="img" aria-label="参加用QRコード" shape-rendering="crispEdges" style="width:min(100%,320px);height:auto;display:block;margin:16px auto"><rect width="57" height="57" fill="white"/><path d="'+path+'" fill="black"/></svg>';
}
