import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const root=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x102b3b);
scene.fog=new THREE.FogExp2(0x102b3b,.008);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,1000);
camera.position.set(0,27,35);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;root.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.055;controls.maxPolarAngle=Math.PI*.46;controls.minDistance=12;controls.maxDistance=75;controls.target.set(0,0,0);
scene.add(new THREE.HemisphereLight(0xb7d8e4,0x253b35,2.0));
const sun=new THREE.DirectionalLight(0xffe3b5,3.1);sun.position.set(-24,35,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;scene.add(sun);
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x17465b,roughness:.34,metalness:.12}));ocean.rotation.x=-Math.PI/2;ocean.position.y=-.35;scene.add(ocean);
const grid=new THREE.GridHelper(220,44,0x477080,0x31596a);grid.position.y=-.32;grid.material.transparent=true;grid.material.opacity=.13;scene.add(grid);
const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const materials={sand:mat(0xd0b77e),grass:mat(0x547b50),grass2:mat(0x3e6847),rock:mat(0x596b68),road:mat(0x555b59),concrete:mat(0x8a9693),dark:mat(0x263944),roof:mat(0x59666b),red:mat(0x9b5b48),white:mat(0xc5c9bd),metal:mat(0x596b75,.45)};
const islands=[
{name:'Ilha Aurora',short:'AURORA',owner:'SEU TERRITÓRIO',color:0x70b993,x:0,z:-19,home:true},
{name:'Ilha Bastion',short:'BASTION',owner:'TERRITÓRIO NEUTRO',color:0xb58a65,x:18,z:-6},
{name:'Ilha Haven',short:'HAVEN',owner:'TERRITÓRIO NEUTRO',color:0x8c9f70,x:11,z:16},
{name:'Ilha Vanguard',short:'VANGUARD',owner:'TERRITÓRIO NEUTRO',color:0x9a7770,x:-12,z:15},
{name:'Ilha Outpost',short:'OUTPOST',owner:'TERRITÓRIO NEUTRO',color:0x7897a8,x:-19,z:-7}
];
const islandGroups=[];const islandMeshes=[];const buildings=Array.from({length:5},()=>[]);
let selected=0,credits=2500,energy=120,minuteIncome=120,pendingBuild=null,soundOn=true,audioCtx=null;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function seeded(i){return (Math.sin(i*127.1+311.7)*43758.5453)%1}
function createIsland(data,index){
 const group=new THREE.Group();group.position.set(data.x,0,data.z);scene.add(group);
 const rings=9,segments=64,verts=[],indices=[];
 for(let r=0;r<=rings;r++){const t=r/rings;for(let s=0;s<=segments;s++){const a=s/segments*Math.PI*2;const n=Math.sin(a*3+index)*.08+Math.cos(a*5+index*2)*.045;const radius=7.3*t*(1+n);const y=(1-t)*1.8+Math.sin(a*4+index)*.12*t;verts.push(Math.cos(a)*radius,y,Math.sin(a)*radius);if(r<rings&&s<segments){const p=r*(segments+1)+s;indices.push(p,p+segments+1,p+1,p+1,p+segments+1,p+segments+2)}}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 const land=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:index===0?0x5b8150:0x627a57,roughness:1,flatShading:false}));land.receiveShadow=true;land.castShadow=true;group.add(land);islandMeshes.push(land);land.userData.islandIndex=index;
 const beach=new THREE.Mesh(new THREE.CylinderGeometry(7.1,7.6,1.35,64,1),materials.sand);beach.position.y=.55;beach.scale.y=1;beach.receiveShadow=true;group.add(beach);
 const lower=new THREE.Mesh(new THREE.CylinderGeometry(7.5,8.1,.8,64),materials.rock);lower.position.y=-.25;group.add(lower);
 // irregular tree clusters
 for(let i=0;i<22;i++){const a=i*2.399+index;const r=2.8+(i%5)*.72;const x=Math.cos(a)*r,z=Math.sin(a)*r;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.7,5),mat(0x65503b));trunk.position.set(x,1.35,z);trunk.castShadow=true;group.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.55+(i%3)*.12,1),mat(i%4===0?0x426b49:0x527d4c));crown.position.set(x,1.85,z);crown.castShadow=true;group.add(crown)}
 // central command building on the player's island, small outposts elsewhere
 const base=createBuildingMesh('command');base.position.set(0,1.9,0);group.add(base);
 const runway=new THREE.Mesh(new THREE.BoxGeometry(5.8,.12,1.05),materials.road);runway.position.set(0,1.17,3.4);group.add(runway);
 const dock=new THREE.Group();const pier=new THREE.Mesh(new THREE.BoxGeometry(1.1,.25,3.5),materials.road);pier.position.set(0,.3,-8.2);dock.add(pier);group.add(dock);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(8.1,.035,6,80),new THREE.MeshBasicMaterial({color:data.color,transparent:true,opacity:.8}));ring.rotation.x=Math.PI/2;ring.position.y=.1;group.add(ring);
 if(index===0){for(let i=0;i<3;i++){const h=new THREE.Mesh(new THREE.BoxGeometry(.9,.8,.8),materials.concrete);h.position.set(-2+i*2,1.6,2.5);h.castShadow=true;group.add(h)}}
 islandGroups.push(group);
 const label=makeLabel(data.short,index===0?'#70b993':'#d5c49f');label.position.set(0,4.2,0);group.add(label);
 return group;
}
function createBuildingMesh(type){
 const g=new THREE.Group();const box=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 if(type==='command'){box(2.1,.8,1.8,materials.concrete,0,0,0);box(1.25,.65,1.15,materials.dark,0,.68,0);box(.55,.22,.55,materials.red,0,1.1,0);box(.08,1.2,.08,materials.metal,.75,1.15,-.55)}
 if(type==='mine'){box(1.7,.65,1.5,materials.rock,0,0,0);box(.7,.9,.7,materials.concrete,.1,.72,0);box(.1,1.4,.1,materials.metal,.65,.8,.35)}
 if(type==='power'){box(1.8,.6,1.5,materials.dark,0,0,0);box(.22,1.6,.22,materials.concrete,-.4,.8,0);box(.22,1.6,.22,materials.concrete,.4,.8,0);box(1.3,.12,.15,materials.red,0,1.25,0)}
 if(type==='radar'){box(1.3,.5,1.2,materials.concrete,0,0,0);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,1.8,8),materials.metal);pole.position.y=1.05;g.add(pole);const dish=new THREE.Mesh(new THREE.SphereGeometry(.65,16,8,0,Math.PI*2,0,Math.PI/2),materials.white);dish.position.set(0,1.9,0);dish.rotation.x=Math.PI;g.add(dish)}
 if(type==='missile'||type==='aa'){box(1.7,.35,1.3,materials.dark,0,0,0);const tube=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,1.8,10),materials.metal);tube.rotation.z=-.7;tube.position.set(0,.7,0);g.add(tube);if(type==='missile'){const tube2=tube.clone();tube2.position.x=.42;g.add(tube2)}}
 if(type==='factory'){box(2.1,.8,1.7,materials.concrete,0,0,0);box(.8,.8,.8,materials.dark,0,.8,0);const chimney=new THREE.Mesh(new THREE.CylinderGeometry(.13,.17,1.4,8),materials.rock);chimney.position.set(.65,1.5,-.4);g.add(chimney)}
 return g;
}
function makeLabel(text,color){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='rgba(5,15,22,.75)';x.fillRect(5,8,246,48);x.strokeStyle=color;x.strokeRect(5,8,246,48);x.font='bold 22px Arial';x.fillStyle='#e9eef0';x.textAlign='center';x.fillText(text,128,39);const tex=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));s.scale.set(5,1.25,1);return s}
islands.forEach(createIsland);
function addClouds(){for(let i=0;i<24;i++){const cloud=new THREE.Group();const x=(Math.sin(i*21)*.5+.5)*160-80,z=(Math.cos(i*17)*.5+.5)*150-75;for(let j=0;j<3;j++){const p=new THREE.Mesh(new THREE.SphereGeometry(1.2+j*.3,8,6),new THREE.MeshBasicMaterial({color:0xc4d5d8,transparent:true,opacity:.055,depthWrite:false}));p.position.set(j*1.1,0,j%2*.25);cloud.add(p)}cloud.position.set(x,12+(i%5)*1.4,z);scene.add(cloud)}}
addClouds();
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2300)}
function playTone(freq=180,duration=.13,type='sine',gain=.035){if(!soundOn)return;try{audioCtx??=new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration)}catch{}}
const configs={mine:{name:'Complexo de mineração',cost:650,income:85,energy:-8,defense:0,icon:'⌁'},power:{name:'Usina de energia',cost:500,income:0,energy:65,defense:0,icon:'ϟ'},radar:{name:'Radar costeiro',cost:800,income:0,energy:-18,defense:8,icon:'◎'},missile:{name:'Lançador de mísseis',cost:1200,income:0,energy:-24,defense:35,icon:'↗'},aa:{name:'Bateria antiaérea',cost:950,income:0,energy:-16,defense:28,icon:'⌖'},factory:{name:'Fábrica militar',cost:1500,income:0,energy:-30,defense:5,icon:'▦'}};
function refreshUI(){const d=islands[selected];document.querySelector('#islandName').textContent=d.name;document.querySelector('#islandOwner').textContent=d.owner;document.querySelector('#money').textContent='$ '+Math.floor(credits).toLocaleString('pt-BR');document.querySelector('#income').textContent='+'+minuteIncome+' / min';document.querySelector('#power').textContent=energy+' MW';document.querySelector('#health').textContent='100%';const def=buildings[0].reduce((a,b)=>a+b.defense,0);document.querySelector('#defense').textContent=selected===0?def:0;document.querySelector('#defenseMeter').style.width=Math.min(100,def*1.5)+'%';document.querySelector('#buildingCount').textContent=String(buildings[selected].length).padStart(2,'0');document.querySelector('#buildingList').innerHTML=buildings[selected].length?buildings[selected].map(b=>'<div class="building-row"><i>'+b.icon+'</i>'+b.name+'<small>OPERACIONAL</small></div>').join(''):'<div class="empty-state">Nenhuma instalação construída.<br>Desenvolva sua ilha para crescer.</div>';document.querySelectorAll('[data-island]').forEach(b=>b.classList.toggle('active',Number(b.dataset.island)===selected))}
function selectIsland(i){selected=i;controls.target.set(islands[i].x,0,islands[i].z);refreshUI();playTone(420,.07,'triangle',.02)}
function build(type){const c=configs[type];if(selected!==0){toast('Você só pode construir na sua própria ilha.');return}if(credits<c.cost){toast('Créditos insuficientes.');playTone(90,.2,'square');return}credits-=c.cost;energy+=c.energy;minuteIncome+=c.income;const item={...c};buildings[0].push(item);const g=createBuildingMesh(type);const idx=buildings[0].length-1;const angle=idx*2.4,r=3.2+(idx%3)*.7;g.position.set(Math.cos(angle)*r,1.7,Math.sin(angle)*r);islandGroups[0].add(g);if(type==='missile'||type==='aa')g.rotation.y=angle;refreshUI();toast(c.name+' construído.');playTone(260,.18,'triangle',.04);pendingBuild=null;document.querySelectorAll('.build-card').forEach(b=>b.classList.remove('selected'));document.querySelector('#actionNote').textContent='INSTALAÇÃO CONCLUÍDA.'}
document.querySelectorAll('[data-build]').forEach(b=>b.addEventListener('click',()=>{const type=b.dataset.build;document.querySelectorAll('.build-card').forEach(x=>x.classList.toggle('selected',x===b));pendingBuild=type;document.querySelector('#actionNote').textContent='CONFIRME A CONSTRUÇÃO: '+configs[type].name.toUpperCase();build(type)}));
document.querySelectorAll('[data-island]').forEach(b=>b.addEventListener('click',()=>selectIsland(Number(b.dataset.island))));
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button!==0)return;pointer.x=e.clientX/innerWidth*2-1;pointer.y=-(e.clientY/innerHeight)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(islandMeshes);if(hits.length)selectIsland(hits[0].object.userData.islandIndex)});
document.querySelector('#zoomIn').onclick=()=>{camera.position.multiplyScalar(.88);playTone(320,.05)};document.querySelector('#zoomOut').onclick=()=>{camera.position.multiplyScalar(1.12);playTone(240,.05)};document.querySelector('#resetCamera').onclick=()=>{controls.target.set(0,0,0);camera.position.set(0,27,35)};
document.querySelector('#soundToggle').onclick=()=>{soundOn=!soundOn;document.querySelector('#soundToggle').style.opacity=soundOn?1:.4;toast(soundOn?'Áudio ativado':'Áudio desativado')};
let last=performance.now(),incomeTimer=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;incomeTimer+=dt;if(incomeTimer>=5){credits+=minuteIncome/12;incomeTimer=0;refreshUI()}controls.update();renderer.render(scene,camera)}
refreshUI();requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))});
setTimeout(()=>document.querySelector('#loading').classList.add('hide'),950);
