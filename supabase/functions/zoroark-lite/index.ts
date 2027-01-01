import {createClient,type SupabaseClient} from "npm:@supabase/supabase-js@2.49.4";
const ORIGIN="https://kaityo1221.github.io";
const headers={"Cache-Control":"private, no-store","Vary":"Origin, Authorization","X-Content-Type-Options":"nosniff","Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"GET, POST, OPTIONS"};
class NotebookHttpError extends Error {constructor(public status:number,public code:string){super(code)}}
const allowNotebookOrigin=(req:Request)=>!req.headers.get("origin")||req.headers.get("origin")===ORIGIN;
const catalogRuntimeEnabled=()=>true;
async function authorizeNotebook(req:Request){
 const match=/^Bearer ([A-Za-z0-9._~-]{20,8192})$/.exec(req.headers.get("authorization")||"");
 if(!match)throw new NotebookHttpError(401,"login_required");
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!key)throw new NotebookHttpError(503,"auth_unconfigured");
 const client=createClient(url,key,{global:{headers:{Authorization:"Bearer "+match[1]}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await client.auth.getUser(match[1]);
 if(error||!data.user)throw new NotebookHttpError(401,"invalid_session");
 const {data:profile,error:pe}=await client.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
 if(pe)throw new NotebookHttpError(503,"role_unavailable");
 if(!allowedZoroarkRole(profile?.role))throw new NotebookHttpError(403,"ca_role_required");
 return {client,user:data.user,role:profile.role};
}
export type Difficulty = "easy" | "normal" | "hard";
export type DifficultyChoice = Difficulty | "all";
export type AppRole = "admin" | "ca" | "pending" | null | undefined;
export type Pair = {
  id: string;
  level: Difficulty;
  a: string;
  b: string;
  common: string;
  difference: string;
};

/** Returned only by the CA-authorized API. Do not ship a full game catalog to browsers. */
export type Round = {
  pair: Pair;
  majority: string;
  minority: string;
  wolf: number;
  prompts: string[];
  count: number;
};



/** Pure validators for the isolated Zoroark GM API. */

export function allowedZoroarkRole(value: unknown): boolean {
  return value === "ca" || value === "admin";
}
export function allowedZoroarkOrigin(origin: string | null, ownOrigin: string): boolean {
  return origin === null || origin === ownOrigin || origin === "https://kaityo1221.github.io";
}
export function validateRoundRequest(input: unknown): {
  count: number; difficulty: DifficultyChoice; recent: string[];
} | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const row = input as Record<string, unknown>;
  const count = row.count;
  const difficulty = row.difficulty ?? "all";
  const recent = row.recent ?? [];
  if (!Number.isInteger(count) || (count as number) < 3 || (count as number) > 12) return null;
  if (!["all", "easy", "normal", "hard"].includes(String(difficulty))) return null;
  if (typeof difficulty !== "string") return null;
  if (!Array.isArray(recent) || recent.length > 6 ||
      !recent.every(v => typeof v === "string" && /^[a-z][0-9]{2,4}$/.test(v))) return null;
  return {count: count as number, difficulty: difficulty as DifficultyChoice, recent: [...new Set(recent)]};
}

export type TopicCandidate = {
  a:string; b:string; aNo:string; bNo:string;
  common:string; difference:string; level:Difficulty;
};
export type PublishedTopicRecord = TopicCandidate & { id:number; status:string; version:number };
const clean=(v:unknown,max:number):string|null=>{
 if(typeof v!=="string")return null;
 const s=v.normalize("NFKC").trim();
 if(!s||s.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s))return null;
 return s;
};
export function topicPairKey(a:string,b:string):string {
 return [a.normalize("NFKC").trim().toLocaleLowerCase("ja-JP"),
  b.normalize("NFKC").trim().toLocaleLowerCase("ja-JP")].sort().join("|");
}
export function validateTopicCandidate(value:unknown):TopicCandidate|null {
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 const a=clean(v.a,80),b=clean(v.b,80);
 const common=clean(v.common,500),difference=clean(v.difference,500);
 const aNo=v.aNo===undefined||v.aNo===""?"":clean(v.aNo,8);
 const bNo=v.bNo===undefined||v.bNo===""?"":clean(v.bNo,8);
 if(!a||!b||a===b||!common||!difference||aNo===null||bNo===null)return null;
 if(!["easy","normal","hard"].includes(String(v.level))||typeof v.level!=="string")return null;
 if(aNo&&!/^\d{1,4}$/.test(aNo))return null;
 if(bNo&&!/^\d{1,4}$/.test(bNo))return null;
 return {a,b,aNo,bNo,common,difference,level:v.level as Difficulty};
}
export function isExistingCatalogPair(c:TopicCandidate,pairs:readonly Pair[]):boolean {
 const key=topicPairKey(c.a,c.b);
 return pairs.some(p=>topicPairKey(p.a,p.b)===key);
}
export function publishedTopicToPair(value:unknown):Pair {
 const candidate=validateTopicCandidate(value);
 const record=value as Partial<PublishedTopicRecord>|null;
 const id=record?.id;
 if(!candidate||record?.status!=="published"||typeof id!=="number"||!Number.isSafeInteger(id)||id<1||id>9999)
  throw new Error("Invalid published topic");
 return {id:"x"+String(id).padStart(4,"0"),...candidate};
}
function randomInt(max:number){const a=new Uint32Array(1);const limit=4294967296-4294967296%max;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%max;}
const PAIRS:readonly Pair[]=[];
export function chooseZoroarkPair(
  level: DifficultyChoice,
  recent: readonly string[],
  choose: (max: number) => number = max => randomInt(max),
  additional: readonly Pair[] = [],
  excluded: readonly string[] = [],
  dbOnly = false,
): Pair {
  const matching = [...(dbOnly ? [] : PAIRS), ...additional].filter(p => !excluded.includes(p.id) && (level === "all" || p.level === level));
  if (!matching.length) throw new Error("No catalog entries");
  const newPairs = matching.filter(p => !recent.includes(p.id));
  const pool = newPairs.length ? newPairs : matching;
  const pick = choose(pool.length);
  if (!Number.isInteger(pick) || pick < 0 || pick >= pool.length) throw new Error("Invalid pair index");
  return pool[pick];
}

export function createZoroarkRound(
  count: number,
  pair: Pair,
  choose: (max: number) => number = max => randomInt(max),
): Round {
  if (!Number.isInteger(count) || count < 3 || count > 12) throw new Error("Invalid player count");
  const wolf = choose(count);
  const flip = choose(2);
  if (!Number.isInteger(wolf) || wolf < 0 || wolf >= count || (flip !== 0 && flip !== 1)) throw new Error("Invalid choice");
  const [majority, minority] = flip ? [pair.b, pair.a] : [pair.a, pair.b];
  return {
    pair, majority, minority, wolf, count,
    prompts: Array.from({ length: count }, (_, i) => i === wolf ? minority : majority),
  };
}
export async function runtimePublishedPairs(client:SupabaseClient):Promise<Pair[]> {
 const {data,error}=await client.from("zoroark_topic_candidates")
  .select("id,a,b,aNo:a_no,bNo:b_no,common,difference,level,status,version")
  .eq("status","published").order("id",{ascending:true}).limit(10000);
 if(error||!Array.isArray(data))throw new Error("Published topic catalog unavailable");
 const keys=new Set<string>();
 return data.map((row:unknown)=>{
  const pair=publishedTopicToPair(row);
  const key=topicPairKey(pair.a,pair.b);
  if(keys.has(key))throw new Error("Catalog duplication detected");
  keys.add(key);return pair;
 });
}




const LIMIT=8192;
const allowedStatus=(v:unknown,items:readonly string[])=>typeof v==="string"&&items.includes(v);
const privateView=(x:Record<string,unknown>)=>{
 const {id,a,b,a_no,b_no,common,difference,level,edit_revision,submitted_at}=x;
 return {id,a,b,a_no,b_no,common,difference,level,edit_revision,submitted_at};
};
function rpcError(req:Request,e:{code?:string}|null,op:string){
 if(!e)return null;
 const code=e.code||"";
 return answer(req,{error:op+"_"+(code==="40001"||code==="PT409"||code==="23505"?"conflict":
   code==="42501"?"forbidden":code==="22023"?"invalid":"unavailable")},
   code==="40001"||code==="PT409"||code==="23505"?409:code==="42501"?403:code==="22023"?400:503);
}
function answer(req:Request,body:object,status=200){return Response.json(body,{status,headers});}
function errorAnswer(req:Request,e:unknown){
 if(e instanceof NotebookHttpError)return answer(req,{error:e.code},e.status);
 return answer(req,{error:"notebook_unavailable"},503);
}
function validId(v:unknown){return typeof v==="number"&&Number.isSafeInteger(v)&&v>=1&&v<=9999;}
function validRevision(v:unknown){return typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=1000000;}
function denied(req:Request){return allowNotebookOrigin(req)?null:answer(req,{error:"origin_denied"},403)}
async function notebookGet(req:Request){
 const guard=denied(req);if(guard)return guard;
 try{
  const auth=await authorizeNotebook(req);
  const scope=new URL(req.url).searchParams.get("scope")||"mine";
  if(scope!=="mine" && scope!=="all")return answer(req,{error:"invalid_scope"},400);
  if(scope==="all" && auth.role!=="admin")return answer(req,{error:"admin_only"},403);
  // SECURITY: users cannot directly SELECT unpublished rows or review status.
  // SQL RPCs re-check DB role; CA rows have review metadata removed.
  const {data,error}=await auth.client.rpc(scope==="all"?
   "zoroark_topic_admin_list":"zoroark_topic_list_mine");
  if(error||!Array.isArray(data))return answer(req,{error:"list_unavailable"},503);
  const entries=scope==="all"?data.filter(x=>x.status!=="deleted"):data.filter(x=>x.status!=="deleted").map(privateView);
  const isAdmin=scope==="all";
  const runtimeEnabled=isAdmin&&catalogRuntimeEnabled();
  const catalogVersion=isAdmin?Math.max(0,...entries.map(x=>Number(x.version)||0)):0;
  return answer(req,{entries,catalogVersion,baseCount:0,
   runtimeEnabled,publishEnabled:isAdmin&&catalogRuntimeEnabled(),
   liveIds:runtimeEnabled?entries.filter(x=>x.status==="published").map(x=>x.id):[]});
 }catch(e){return errorAnswer(req,e)}
}
async function notebookPost(req:Request){
 const guard=denied(req);if(guard)return guard;
 try{
  const auth=await authorizeNotebook(req);
  if(Number(req.headers.get("content-length")||0)>LIMIT)
   return answer(req,{error:"payload_too_large"},413);
  const raw=await req.text();
  if(raw.length>LIMIT)return answer(req,{error:"payload_too_large"},413);
  let body:unknown;
  try{body=JSON.parse(raw)}catch{return answer(req,{error:"invalid_json"},400)}
  if(!body||typeof body!=="object"||Array.isArray(body))return answer(req,{error:"invalid_body"},400);
  const input=body as Record<string,unknown>;
  const action=input.action;
  if(action==="submit"){
   const topic=validateTopicCandidate(input.topic);
   if(!topic)return answer(req,{error:"invalid_topic"},400);
   const safe={...topic,pair_key:topicPairKey(topic.a,topic.b)};
    const {data,error}=await auth.client.rpc("zoroark_topic_submit",{p_topic:safe});
    if(error)return answer(req,{error:error.code==="23505"?"duplicate_pair":
      error.code==="42501"?"submission_disabled_or_denied":"submission_unavailable"},
      error.code==="23505"?409:error.code==="42501"?403:503);
    return answer(req,{entry:auth.role==="admin"?data:privateView(data),liveInGame:false},201);
  }
  if(auth.role!=="admin")return answer(req,{error:"admin_only"},403);
  // V8 CAS-only transitions. Never silently fall back to legacy decide RPC.
  if(action!=="move-status")return answer(req,{error:"invalid_action"},400);
  if(!validId(input.id)||!validRevision(input.expectedRevision)||
     !allowedStatus(input.expectedStatus,["pending","approved","rejected","published"])||
     !allowedStatus(input.targetStatus,["published","rejected","deleted"])||
     input.expectedStatus===input.targetStatus||
     (input.expectedStatus==="published"&&input.targetStatus!=="deleted")||
     (input.expectedStatus==="rejected"&&input.targetStatus==="rejected"))
   return answer(req,{error:"invalid_transition"},400);
  if(input.targetStatus==="published"){
   if(input.confirmPublish!==true)return answer(req,{error:"publish_confirmation_required"},400);
   if(!catalogRuntimeEnabled())return answer(req,{error:"publishing_disabled"},403);
  }
  if(input.targetStatus==="deleted"&&input.confirmDelete!==true)
   return answer(req,{error:"delete_confirmation_required"},400);
  if(input.targetStatus==="deleted"){
   const {data,error}=await auth.client.rpc("zoroark_lite_delete",{p_id:input.id,p_expected_status:input.expectedStatus,p_expected_revision:input.expectedRevision,p_confirm:true});
   const failed=rpcError(req,error,"delete");if(failed)return failed;
   if(Number(data)!==input.id)return answer(req,{error:"delete_unverified"},503);
   return answer(req,{deletedId:input.id,liveInGame:false});
  }
  const {data,error}=await auth.client.rpc("zoroark_topic_move_status",{
   p_id:input.id,p_target:input.targetStatus,
   p_expected_status:input.expectedStatus,p_expected_revision:input.expectedRevision,
   p_confirm_publish:input.confirmPublish===true,p_confirm_delete:input.confirmDelete===true});
  const failed=rpcError(req,error,"move");if(failed)return failed;
  if(data?.status!==input.targetStatus)return answer(req,{error:"transition_unverified"},503);
  return answer(req,{entry:data,liveInGame:catalogRuntimeEnabled()&&data.status==="published"});
 }catch(e){return errorAnswer(req,e)}
}
async function roundPost(req:Request){try{const auth=await authorizeNotebook(req);const raw=await req.text();if(raw.length>2048)return answer(req,{error:"リクエストが大きすぎます。"},413);let body;try{body=JSON.parse(raw)}catch{return answer(req,{error:"リクエスト形式を確認してください。"},400)}const input=validateRoundRequest(body);if(!input)return answer(req,{error:"人数または難易度が不正です。"},400);const catalog=await runtimePublishedPairs(auth.client);if(!catalog.some(p=>input.difficulty==="all"||p.level===input.difficulty))return answer(req,{error:"この難易度のお題がありません。"},409);return answer(req,{round:createZoroarkRound(input.count,chooseZoroarkPair(input.difficulty,input.recent,undefined,catalog,[],true))});}catch(e){return errorAnswer(req,e)}}
Deno.serve(async req=>{if(!allowNotebookOrigin(req))return new Response(null,{status:403});if(req.method==="OPTIONS")return new Response(null,{status:204,headers});const route=new URL(req.url).pathname.split("/").pop();if(route==="round"&&req.method==="POST")return roundPost(req);if(route==="notebook"&&req.method==="GET")return notebookGet(req);if(route==="notebook"&&req.method==="POST")return notebookPost(req);return answer(req,{error:"not_found"},404);});