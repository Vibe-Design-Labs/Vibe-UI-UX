import {motionAllowed} from './motion.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
// Event listeners belong to the scene's AbortController; no global timers or RAF.
export function mimo(c){
 const {canvas,p,id,on,s,root}=c;
 root.style.setProperty('--mimo-duration',p.duration_ms+'ms');
 const applyMotion=()=>root.classList.toggle('mimo-static',!motionAllowed());applyMotion();
 on(window,'intentkit-motion-change',applyMotion);
 on(matchMedia('(prefers-reduced-motion: reduce)'),'change',applyMotion);
 const interactive=(n)=>{
  let hovered=false,focused=false,pinned=false;
  const update=()=>n.classList.toggle('is-active',hovered||focused||pinned);
  on(n,'pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;update();}});
  on(n,'pointerleave',()=>{hovered=false;update();});
  on(n,'focus',()=>{focused=n.matches(':focus-visible');update();});
  on(n,'blur',()=>{focused=false;pinned=false;n.setAttribute('aria-pressed','false');update();});
  on(n,'click',e=>{if(e.detail>0)focused=false;pinned=!pinned;n.setAttribute('aria-pressed',String(pinned));update();});
  n.setAttribute('aria-pressed','false');
 };
 if(id==='perspective-panel-flip'){
  const frame=el('div','mimo-flip-frame'),inner=el('div','mimo-flip-inner'),front=el('div','mimo-flip-face'),back=el('div','mimo-flip-face mimo-flip-back');
  front.append(el('h3','',s('grow')),el('p','',s('small')));back.append(el('h3','',s('notes')),el('p','',s('breathe')));
  inner.append(front,back);frame.append(inner);const toggle=c.button('explore',()=>{const flipped=frame.classList.toggle('is-flipped');toggle.setAttribute('aria-expanded',String(flipped));front.setAttribute('aria-hidden',String(flipped));back.setAttribute('aria-hidden',String(!flipped));toggle.textContent=s(flipped?'back':'explore');});
  toggle.setAttribute('aria-expanded','false');back.setAttribute('aria-hidden','true');root.style.setProperty('--mimo-tilt',p.tilt_deg+'deg');
  canvas.append(frame,toggle);return;
 }
 if(id==='tiled-text-hover'){
  const tiles=el('div','mimo-tiles');root.style.setProperty('--mimo-shadow',p.shadow_px+'px');
  for(let row=0;row<4;row++){const line=el('div','mimo-tile-row');for(let col=0;col<4;col++){const tile=el('button','mimo-tile','IDEA');tile.type='button';interactive(tile);line.append(tile);}tiles.append(line);}
  canvas.append(tiles);return;
 }
 if(id==='image-color-reveal'){
  root.style.setProperty('--mimo-saturation',p.saturation);
  const card=el('button','mimo-color-card');card.type='button';card.setAttribute('aria-label',s('explore'));
  // Original abstract landscape, no remote image or brand asset dependency.
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 420 210');svg.setAttribute('aria-hidden','true');
  for(const [tag,attrs] of [['rect',{width:420,height:210,fill:'#87BFC3'}],['circle',{cx:310,cy:62,r:34,fill:'#F4AE34'}],['path',{d:'M0 180L125 38L280 210H0Z',fill:'#476E55'}],['path',{d:'M110 210L300 90L420 170V210Z',fill:'#B7472F'}]]){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);}
  card.append(svg,el('span','mimo-color-overlay'),el('span','mimo-color-label',s('explore')));interactive(card);canvas.append(card);return;
 }
 if(id==='inverting-arrow-row'){
  root.style.setProperty('--mimo-distance',p.distance_px+'px');
  for(const [i,key] of ['first','second','third'].entries()){const row=el('button','mimo-arrow-row');row.type='button';row.append(el('span','mimo-row-number','0'+(i+1)),el('span','mimo-row-title',s(key)),el('span','mimo-row-arrow','•'));interactive(row);canvas.append(row);}return;
 }
 throw new Error('Unknown MiMo scene: '+id);
}
