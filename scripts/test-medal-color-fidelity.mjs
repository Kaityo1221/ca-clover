// CA Clover shared 3D medal color/glare guard, without live APIs or secrets.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const html=readFileSync(new URL("../docs/stamp-rally.html",import.meta.url),"utf8");
const rulesModule=readFileSync(new URL("../docs/medal-render-preset.js",import.meta.url),"utf8");
const {MEDAL_DESIGN_RULES:rules,createMedalFaceMaterial,createMedalFaceGlossMaterial,createMedalFaceReflectionMaterial}=await import(
 "data:text/javascript,"+encodeURIComponent(rulesModule)
);

assert(Object.isFrozen(rules)&&Object.isFrozen(rules.lights)&&Object.isFrozen(rules.face));
assert.equal(rules.version,"2026-10-17-soft-gloss-e-reflection");
assert.deepEqual(
 [rules.lights.hemisphere,rules.lights.key,rules.lights.rim,rules.lights.back],
 [1.2,1.75,.82,.4],
 "Approved light intensity values must not drift"
);
assert.equal(rules.exposure,.92);
assert.equal(rules.face.material,"MeshBasicMaterial");
assert.equal(rules.face.toneMapped,false);
assert.equal(rules.face.clearcoat,0);
assert.equal(rules.face.roughness,null);
assert.equal(rules.face.insetScale,.97);
assert.equal(rules.face.modal3DScale,.99);
assert.equal(rules.face.modal3DOffsetY,.01);
assert.equal(rules.gold.color,0xb8922e);
assert(Object.isFrozen(rules.faceGloss),"E gloss standard is immutable");
assert.deepEqual(
 [rules.faceGloss.opacity,rules.faceGloss.metalness,rules.faceGloss.roughness,rules.faceGloss.reflectivity,
  rules.faceGloss.clearcoat,rules.faceGloss.clearcoatRoughness,rules.faceGloss.zOffset],
 [.18,0,.42,.24,.30,.32,.0006],
 "E gloss standard must not drift"
);


class BasicMaterialFixture { constructor(options){Object.assign(this,options)} }
const basic=createMedalFaceMaterial({
 MeshBasicMaterial:BasicMaterialFixture,
 FrontSide:333,
});
assert(basic instanceof BasicMaterialFixture);
assert.equal(basic.color,0xffffff);
assert.equal(basic.toneMapped,false);
assert.equal(basic.side,333);
assert.equal(Object.hasOwn(basic,"metalness"),false);
assert.equal(Object.hasOwn(basic,"roughness"),false);
assert.equal(Object.hasOwn(basic,"clearcoat"),false);

// The transparent gloss is independent from the faithful base texture.
class PhysicalMaterialFixture { constructor(options){Object.assign(this,options)} }
const gloss=createMedalFaceGlossMaterial({
 MeshPhysicalMaterial:PhysicalMaterialFixture,
 FrontSide:333
});
assert(gloss instanceof PhysicalMaterialFixture);
assert.equal(gloss.color,0xffffff);
assert.equal(gloss.transparent,true);
assert.equal(gloss.opacity,.18);
assert.equal(gloss.roughness,.42);
assert.equal(gloss.reflectivity,.24);
assert.equal(gloss.clearcoat,.30);
assert.equal(gloss.clearcoatRoughness,.32);
assert.equal(gloss.metalness,0);
assert.equal(gloss.depthWrite,false);
assert.equal(gloss.polygonOffset,true);
assert.equal(gloss.side,333);
assert.equal(gloss.map,undefined,"Gloss layer must not duplicate or wash out the image");


assert.match(html,/import\("\.\/medal-render-preset\.js\?v=20261225-face99"\)/,
 "3D must load common rules explicitly");
assert.match(html,/const faceMaterial=createMedalFaceMaterial\(THREE\)/);
assert.match(html,/const activeFaceMaterial=faceMaterial\.clone\(\)/);
assert.match(html,/faceGloss=new THREE\.Mesh\(front\.geometry\.clone\(\),createMedalFaceGlossMaterial\(THREE\)\)/);
assert.match(html,/faceGloss\.name="FrontFaceGloss"/);
assert.match(html,/faceGloss\.position\.z=MEDAL_DESIGN_RULES\.faceGloss\.zOffset/);
assert.match(html,/front\.add\(faceGloss\)/,"Gloss must be child of face, not positioned in scene coordinates");
assert.match(html,/faceGloss\?\.geometry\.dispose\(\)/,"Release cloned gloss geometry");
assert.match(html,/faceGloss\?\.material\.dispose\(\)/,"Release gloss material");
assert.match(html,/faceReflection\?\.geometry\.dispose\(\)/,"Release reflection geometry");
assert.match(html,/faceReflection\?\.material\.dispose\(\)/,"Release reflection material");
assert.match(html,/front\.add\(faceReflection\)/,"Reflection must follow the artwork transform");
assert.match(html,/faceReflection\.name="FrontFaceReflection"/);
assert(html.indexOf("if(!textureApplied||token!==stamp3dToken)")<html.indexOf("faceGloss=new THREE.Mesh("),
 "Do not allocate gloss before texture succeeds");

assert.match(html,/activeFaceMaterial\.map=faceTexture/);
assert.match(html,/front\.material=activeFaceMaterial/);
assert.doesNotMatch(html,/const sourceFaceMaterial=/,
 "GLB material must not re-enable glossy physical reflection on Community artwork");
assert.doesNotMatch(rulesModule,/WebGLRenderer\.prototype\.render|__caCloverMedalPreset/,
 "Common rules may not globally patch the renderer");
for(const [label,regex] of Object.entries({
 hemisphere:/new THREE\.HemisphereLight\(0xffffff,0x6f685f,MEDAL_DESIGN_RULES\.lights\.hemisphere\)/,
 key:/new THREE\.DirectionalLight\(0xffffff,MEDAL_DESIGN_RULES\.lights\.key\)/,
 rim:/new THREE\.DirectionalLight\(0xffe5b4,MEDAL_DESIGN_RULES\.lights\.rim\)/,
 back:/new THREE\.DirectionalLight\(0xffffff,MEDAL_DESIGN_RULES\.lights\.back\)/,
 exposure:/renderer\.toneMappingExposure=MEDAL_DESIGN_RULES\.exposure/,
 toneMap:/renderer\.toneMapping=THREE\.ACESFilmicToneMapping/
})){
 assert.match(html,regex,label+" must use the approved common rule");
}
assert.match(html,/const goldMaterial=new THREE\.MeshPhysicalMaterial\(\{color:0xb8922e/,
 "Gold frame must retain its existing metallic material");
assert.match(html,/const backMaterial=new THREE\.MeshPhysicalMaterial/,
 "Back of medal must keep PBR reflection and engraving");
assert.match(html,/const pinMaterial=new THREE\.MeshPhysicalMaterial/,
 "Pin must remain metallic");
assert.match(html,/gachiMonFaceFit\?GACHI_MON_FACE\.modal3DScale:MEDAL_DESIGN_RULES\.face\.modal3DScale/,
 "Community override remains isolated, while shared default uses 99% 3D crop");
assert.match(html,/faceOffset=options\?\.gachiMonFaceFit\?resolution\*GACHI_MON_FACE\.offset:0/,
 "Gachi-mon offset unchanged");
assert.match(html,/texture\.colorSpace=THREE\.SRGBColorSpace/,
 "Input texture must be sRGB");
assert.match(html,/fitted\.colorSpace=texture\.colorSpace/,
 "Fitted CanvasTexture must preserve sRGB");
assert.match(html,/ctx\.filter="saturate\("\+MEDAL_DESIGN_RULES\.face\.saturation\+"\) contrast\("\+MEDAL_DESIGN_RULES\.face\.contrast\+"\)";/,
 "The 3D image uses the shared color adjustment");
assert(html.includes(`filter:saturate(${rules.face.saturation}) contrast(${rules.face.contrast})`),
 "2D image must have the same color filter as the 3D texture");
assert.match(html,/MEDAL_TEXTURE_FALLBACK_BEGIN[\s\S]*?unmountStampMedal3D\(\)[\s\S]*?MEDAL_TEXTURE_FALLBACK_END/,
 "2D fallback retained on failed texture");
assert.match(html,/suzukiBurned,gachiMonFaceFit,communityId:c\.id/,
 "Special engraving, per-community positioning and auth relay arguments preserved");

assert(Object.isFrozen(rules.faceReflection),"Reflection should be immutable");
assert.deepEqual(
 [rules.faceReflection.maxOpacity,rules.faceReflection.lightX,rules.faceReflection.lightY,
 rules.faceReflection.lightZ,rules.faceReflection.halfWidth,rules.faceReflection.halfLength,
 rules.faceReflection.edgeFeather,rules.faceReflection.zOffset],
 [.15,-.55,.55,2.85,.32,1.65,.26,.08],
 "Safe reflective softbox must not drift"
);
class ShaderMaterialFixture {constructor(options){Object.assign(this,options)}}
class Vector3Fixture {constructor(x,y,z){this.x=x;this.y=y;this.z=z}}
const reflection=createMedalFaceReflectionMaterial({
 ShaderMaterial:ShaderMaterialFixture,Vector3:Vector3Fixture,FrontSide:333
});
assert(reflection instanceof ShaderMaterialFixture);
assert.equal(reflection.transparent,true);
assert.equal(reflection.depthTest,true);
assert.equal(reflection.depthWrite,false);
assert.equal(reflection.side,333);
assert.equal(reflection.uniforms.uOpacity.value,.15);
assert.equal(reflection.uniforms.uLightCenter.value.z,2.85);
assert.match(reflection.fragmentShader,/reflect\(-V,N\)/);
assert.match(reflection.fragmentShader,/cameraPosition-vWorldPosition/);
assert.match(reflection.fragmentShader,/vLocalNormalZ<0\.92/);
assert.match(reflection.fragmentShader,/clamp\(uOpacity\*strip\*facing,0\.0,uOpacity\)/);
assert.match(reflection.fragmentShader,/smoothstep/);
// A face normal rotating about Y changes a fixed camera ray's reflection
// by twice the tilt angle: the softbox hit must *travel*, not stay painted on.
function reflectedHitAtTilt(tilt){
 const N=[Math.sin(tilt),0,Math.cos(tilt)], incident=[0,0,-1];
 const dot=incident[0]*N[0]+incident[2]*N[2];
 const ray=[incident[0]-2*dot*N[0],0,incident[2]-2*dot*N[2]];
 return rules.faceReflection.lightZ*ray[0]/ray[2];
}
const leftHit=reflectedHitAtTilt(-.15),rightHit=reflectedHitAtTilt(.15);
assert(leftHit<-.8&&rightHit>.8&&rightHit-leftHit>1.6,
 "Tilt must move the virtual light's projected reflection in world space");

assert.match(html,/faceReflection=new THREE\.Mesh\(front\.geometry\.clone\(\),createMedalFaceReflectionMaterial\(THREE\)\)/);
assert.match(html,/faceReflection\.position\.z=MEDAL_DESIGN_RULES\.faceReflection\.zOffset/);
assert.equal(rules.face.material,"MeshBasicMaterial","Reflected layer cannot tint saved artwork");
console.log("PASS medal E reflection: separate view-dependent softbox, opacity cap, facing mask, transform tracking and cleanup");

const allScripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
 .map(m=>m[1].trim()).filter(s=>s&&!s.startsWith('{"imports"'));
for(const script of allScripts)new Function(script);
console.log("PASS medal color fidelity: unlit sRGB artwork, metallic gold, approved lights, shared rules, special face/engraving, 2D fallback");


// Real GLB geometry smoke test. This is analytic (not a WebGL pixel test):
// validate that the deployed medal mesh has a front-facing curved surface,
// and that the E softbox highlight moves across that *actual mesh* with tilt.
{
 const glb=readFileSync(new URL("../docs/models/medal_template_final.glb",import.meta.url));
 assert.equal(glb.toString("ascii",0,4),"glTF");
 assert.equal(glb.readUInt32LE(4),2);
 const jsonLength=glb.readUInt32LE(12);
 assert.equal(glb.toString("ascii",16,20),"JSON");
 const model=JSON.parse(glb.toString("utf8",20,20+jsonLength));
 const frontNode=model.nodes.find(node=>node.name==="FrontFace");
 assert(frontNode&&Number.isInteger(frontNode.mesh),"Real medal must have FrontFace");
 const mesh=model.meshes[frontNode.mesh].primitives[0];
 const binaryStart=20+jsonLength+8;
 const points=accessorIndex=>{
  const accessor=model.accessors[accessorIndex],view=model.bufferViews[accessor.bufferView];
  assert.equal(accessor.componentType,5126,"Expected glTF float vertex attributes");
  assert.equal(accessor.type,"VEC3");
  const offset=binaryStart+(view.byteOffset||0)+(accessor.byteOffset||0);
  const stride=view.byteStride||12;
  return Array.from({length:accessor.count},(_,i)=>
   [glb.readFloatLE(offset+i*stride),glb.readFloatLE(offset+i*stride+4),glb.readFloatLE(offset+i*stride+8)]);
 };
 const normals=points(mesh.attributes.NORMAL),positions=points(mesh.attributes.POSITION);
 assert.equal(normals.length,positions.length);
 const faceVertices=positions.flatMap((p,i)=>normals[i][2]>=.92?[{p,n:normals[i]}]:[]);
 const rearVertices=normals.filter(n=>n[2]<=-.92).length;
 assert(faceVertices.length>1000&&rearVertices>100,
  "Real FrontFace must distinguish icon front from its back; do not reflect on the back");
 assert(rules.faceReflection.zOffset>rules.faceGloss.zOffset&&rules.faceReflection.zOffset<.15,
  "Reflection must sit above gloss without detaching from the real 3D face");
 const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const normalize=v=>{const length=Math.hypot(...v);return v.map(x=>x/length)};
 const body=model.meshes[model.nodes.find(n=>n.name==="MedalBody").mesh].primitives[0];
 const bodyRange=model.accessors[body.attributes.POSITION];
 const scale=1.75/(bodyRange.max[0]-bodyRange.min[0]);
 const spec=rules.faceReflection;
 // Approximate normalized medal placement, using actual vertices and normals.
 // This tests orientation response, not exact production camera pixels.
 function sampleHighlight(tilt){
  const s=Math.sin(tilt),c=Math.cos(tilt);
  let lit=0,opacitySum=0,xSum=0;
  for(const {p,n} of faceVertices){
   const X=(p[0]*c+(p[2]-80)*s)*scale;
   const Y=p[1]*scale;
   const Z=((p[2]-80)*c-p[0]*s)*scale+.10;
   const N=normalize([n[0]*c+n[2]*s,n[1],n[2]*c-n[0]*s]);
   const V=normalize([-X,.03-Y,4.10-Z]);
   const facingDot=N.reduce((sum,v,i)=>sum+v*V[i],0);
   if(facingDot<=0)continue;
   const R=normalize(N.map((v,i)=>2*facingDot*v-V[i]));
   if(R[2]<=.08)continue;
   const distance=(spec.lightZ-Z)/R[2];
   if(distance<=0)continue;
   const hx=X+R[0]*distance-spec.lightX,hy=Y+R[1]*distance-spec.lightY;
   const across=Math.abs(hx*.928+hy*.371);
   const along=Math.abs(-hx*.371+hy*.928);
   const ends=1-smooth(spec.halfLength-spec.edgeFeather,spec.halfLength+spec.edgeFeather,along);
   const core=1-smooth(spec.halfWidth*.12,spec.halfWidth,across);
   const halo=1-smooth(spec.halfWidth,spec.halfWidth*2.25,across);
   const opacity=Math.min(spec.maxOpacity,Math.max(0,spec.maxOpacity*ends*(.84*core+.16*halo)*smooth(.08,.30,R[2])));
   assert(opacity<=spec.maxOpacity+1e-9,"No model angle may exceed softbox opacity limit");
   if(opacity>.01){lit++;opacitySum+=opacity;xSum+=X*opacity}
  }
  return {lit,centroid:opacitySum?xSum/opacitySum:null};
 }
 const left=sampleHighlight(-.15),right=sampleHighlight(.15);
 assert(left.lit>50&&right.lit>50,"Virtual softbox should illuminate actual curved face at both tilts");
 assert(left.centroid-right.centroid>.25,
  "Reflected highlight must travel across actual GLB when medal tilts");
 console.log("PASS real GLB reflection geometry: front-only mask, 15% opacity cap, moving softbox");
}
