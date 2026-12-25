/* The drawing behind the page: one line that starts as the world and is redrawn as you scroll.
   ?f=6 freezes it and ?y=3 opens a section; both are only used to take pictures of the page. */
(() => {
const Q=new URLSearchParams(location.search),FZ=+Q.get('f')||0,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const {sin,cos,abs,min,max,floor,PI,hypot,exp}=Math,TAU=PI*2,clamp=(v,a=0,b=1)=>max(a,min(b,v)),lerp=(a,b,u)=>a+(b-a)*u,ease=u=>(u=clamp(u),u*u*(3-2*u)),mix=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u)|0),rnd=n=>{const v=sin(n*127.1+311.7)*43758.5453;return v-floor(v)};
/* position between sections: 1.5 means halfway from section 1 to section 2 */
function track(sel,k=()=>.5){const S=[...document.querySelectorAll(sel)];return()=>{if(scrollY>10&&scrollY+innerHeight>=document.documentElement.scrollHeight-4)return S.length-1;const h=innerHeight/2,m=innerHeight*k(),c=S.map(s=>{const r=s.getBoundingClientRect();return r.height>innerHeight?[r.top+h,r.bottom-h]:[(r.top+r.bottom)/2,(r.top+r.bottom)/2]});if(m<=c[0][1])return 0;for(let i=0;i<S.length-1;i++){if(m<=c[i][1])return i;if(m<c[i+1][0])return i+(m-c[i][1])/(c[i+1][0]-c[i][1])}return S.length-1}}
const at=(st,p)=>{const i=min(st.length-1,floor(p)),j=min(st.length-1,i+1),u=ease(p-i);return st[i].map((v,k)=>lerp(v,st[j][k],u))};
/* draws a canvas while it is visible; one still frame when motion is reduced */
function stage(c,draw){const x=c.getContext('2d');let W=0,H=0,on=true,M=null;
 const fit=()=>{const r=c.getBoundingClientRect(),d=min(devicePixelRatio||1,1.75);W=r.width;H=r.height;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0)};fit();
 const one=()=>W&&draw(x,W,H,FZ||6,M);addEventListener('resize',()=>{fit();if(FZ||CALM)one()});new IntersectionObserver(e=>on=e[e.length-1].isIntersecting).observe(c);
 addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=c.getBoundingClientRect();M={x:e.clientX-r.left,y:e.clientY-r.top}});document.addEventListener('pointerleave',()=>M=null);
 if(FZ||CALM){addEventListener('scroll',one,{passive:true});document.fonts?.ready.then(one);one();return}
 const go=t=>{if(on&&!document.hidden&&W)draw(x,W,H,t/1000,M);requestAnimationFrame(go)};requestAnimationFrame(go)}
if(Q.get('y')){const go=()=>{document.documentElement.style.scrollBehavior='auto';document.querySelectorAll('[data-s]')[+Q.get('y')].scrollIntoView({block:'start'})};setTimeout(go,0);addEventListener('load',go);document.fonts?.ready.then(go)}
const arc=(cx,cy,rx,ry,a,b,n=36)=>Array.from({length:n+1},(_,i)=>{const w=a+(b-a)*i/n;return[cx+cos(w)*rx,cy+sin(w)*ry]}),up=[],lo=[];for(let i=0;i<=40;i++){const X=-1+i*.05;up.push([X,-.02-cos(X*PI/2)*.66]);lo.push([X,-.02+cos(X*PI/2)*.55])}
/* unit drawings: x from -1 to 1, floor at .9. Each starts on the left of the floor and leaves on the right */
const DR={eye:[[-1,.9],[-1,-.02],...up,...lo.slice().reverse(),...lo.slice(0,21),...arc(0,-.05,.4,.4,PI/2,PI/2+TAU),...arc(0,-.05,.16,.16,PI/2,PI/2+TAU),...lo.slice(20),[1,.9]],
tower:[[-.5,.9],[-.5,-.95],[-.38,-.95],[-.38,-.83],[-.22,-.83],[-.22,-.95],[-.07,-.95],[-.07,-.83],[.07,-.83],[.07,-.95],[.22,-.95],[.22,-.83],[.38,-.83],[.38,-.95],[.5,-.95],[.5,-.45],[-.5,-.45],[.5,-.45],[.5,.9],[.22,.9],[.22,.32],...arc(0,.32,.22,.28,0,-PI),[-.22,.32],[-.22,.9],[.9,.9]],
lock:[[-.72,.9],[-.72,-.1],[-.46,-.1],...arc(0,-.42,.46,.5,PI,TAU),[.46,-.1],[-.46,-.1],[.72,-.1],[.72,.9],[.07,.9],[.07,.5],...arc(0,.34,.17,.17,1.15,1.99-TAU),[-.07,.5],[-.07,.9],[-.72,.9],[1,.9]],
laptop:[[-1,.9],[-1,.72],[-.72,.62],[-.72,-.6],[.72,-.6],[.72,.62],[-.72,.62],[-.44,.62],[-.44,.32],[-.22,.05],[0,.3],[.22,-.22],[.44,.1],[.44,.62],[.72,.62],[1,.72],[-1,.72],[1,.72],[1,.9]],
shield:[[0,.9],...arc(.1,-.05,.9,.96,PI/2+.1,PI,18).map(q=>[q[0]-0,q[1]]),[-.8,-.66],[-.35,-.75],[0,-.95],[.35,-.75],[.8,-.66],...arc(-.1,-.05,.9,.96,0,PI/2-.1,18),[0,.9],[0,.34],[-.34,-.04],[0,.34],[.42,-.32],[0,.34],[0,.9],[1,.9]],
mail:[[-.9,.9],[-.9,-.4],[0,.32],[.9,-.4],[-.9,-.4],[0,-.95],[.9,-.4],[.9,.9],[-.9,.9],[-.28,.1],[.28,.1],[.9,.9]],
loop:[[-1,.9],[0,.9],...arc(0,.02,.88,.88,PI/2,TAU,60),[.6,-.22],[.88,.02],[1.1,-.24],[.88,.02],...arc(0,.02,.88,.88,TAU,PI/2,60),[1,.9]]};
const N=7600,vec=(la,lo)=>{la*=PI/180;lo*=PI/180;return[cos(la)*sin(lo),sin(la),cos(la)*cos(lo)]};
/* spread N points evenly along a line of points */
function even(p){const d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+hypot(...p[i].map((v,k)=>v-p[i-1][k])));const T=d[d.length-1],o=[];for(let i=0,k=1;i<N;i++){const s=T*i/(N-1);while(k<d.length-1&&d[k]<s)k++;const u=(s-d[k-1])/((d[k]-d[k-1])||1);o.push(p[k-1].map((v,j)=>v+(p[k][j]-v)*u))}return o}
const w=[];for(let i=0;i<WORLD.length;i+=2)w.push(vec(WORLD[i+1],WORLD[i]));
const G=even(w).map(v=>{const l=hypot(...v);return v.map(k=>k/l)}),SH=['tower','eye','lock','laptop','loop','shield','mail'].map(k=>even(DR[k].map(q=>[q[0],-q[1]])));
const pos=track('[data-s]',()=>innerWidth<=820?.68:.5),cv=document.getElementById('bg'),side=[.7,.27,.73,.27,.73,.27,.73,.27],Z1=SH.length;let ux=0,uy=0,vx=0,dr=null,t0=null;
cv.addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!dr)return;vx=(e.clientX-dr[0])*.005;ux+=vx;uy=clamp(uy+(e.clientY-dr[1])*.004,-.9,.9);dr=[e.clientX,e.clientY]});for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>dr=null);
stage(cv,(x,W,H,t)=>{t0??=t;x.clearRect(0,0,W,H);const m=W<=820,p=m?min(pos(),scrollY/(H*.5)):pos(),i=min(Z1,floor(p)),f=p-i,u=ease((f-.15)/.7),sx=lerp(side[i],side[min(Z1,i+1)],u),cx=m?W*.5:W*sx,top=clamp(1-p*1.6),cy=m?lerp(H*.27,H*.66,top):H*.52,R=(m?min(W*.42,H*.235):min(H*.41,W*.24));
 if(!dr){ux+=vx;vx*=.94;uy*=.985}const ro=-.35+(FZ?0:(t-t0)*.13)+ux,ti=.38+uy,c=cos(ro),s=sin(ro),ct=cos(ti),st=sin(ti),rs=(m?.8:.86),wob=sin(u*PI);
 const flat=(k,n)=>{const q=SH[k-1][n];return[q[0]*rs,q[1]*rs,1]},glob=n=>{const v=G[n],a=v[0]*c+v[2]*s,z=-v[0]*s+v[2]*c;return[a,v[1]*ct-z*st,v[1]*st+z*ct]};
 const end=FZ||CALM?N:floor(N*clamp((t-t0)/5.5)),F=new Path2D(),B=new Path2D();let pr=null,last=null,pen=0;
 for(let n=0;n<end;n++){const a=i?flat(i,n):glob(n),b=i<Z1?flat(i+1,n):a,o=n*.0021,w=u&&wob?wob*.22:0;const X=lerp(a[0],b[0],u)+w*sin(o*3+t),Y=lerp(a[1],b[1],u)+w*cos(o*4.3-t*.8),Z=lerp(a[2],b[2],u),q=[cx+X*R,cy-Y*R],front=Z>=0;if(pr){const T=front?F:B;if(pen!==(front?1:2)){T.moveTo(...pr);pen=front?1:2}T.lineTo(...q)}pr=q;last=[q,front]}
 const g=i==0?1-u:0;if(g>0){x.globalAlpha=g*.5;x.strokeStyle='#fff';x.lineWidth=1.2;x.beginPath();x.arc(cx,cy,R,0,TAU);x.stroke()}
 x.lineJoin=x.lineCap='round';x.strokeStyle='#fff';x.globalAlpha=.17;x.lineWidth=1;x.stroke(B);x.globalAlpha=1;x.lineWidth=i==0?lerp(m?1.2:1.7,3.6,u):m?3:3.8;x.stroke(F);
 if(g>0){const v=vec(34,-6.8),a=v[0]*c+v[2]*s,z=-v[0]*s+v[2]*c,Z=v[1]*st+z*ct;if(Z>0){const q=[cx+a*R,cy-(v[1]*ct-z*st)*R];x.globalAlpha=g;x.fillStyle='#ffe14d';x.beginPath();x.arc(...q,6,0,TAU);x.fill();x.font='600 17px Karla,sans-serif';x.strokeStyle='#1737d6';x.lineWidth=5;x.strokeText('Rabat',q[0]+12,q[1]-8);x.fillText('Rabat',q[0]+12,q[1]-8);x.globalAlpha=1}}
 if(last&&end<N&&last[1]){x.fillStyle='#ffe14d';x.beginPath();x.arc(...last[0],7,0,TAU);x.fill()}
 if(i>0||u>.6){const n=floor((t*.09%1)*N),a=i?flat(i,n):flat(1,n),b=i<Z1?flat(i+1,n):a,k=i?u:1;x.globalAlpha=i?1-wob:clamp((u-.6)*3);x.fillStyle='#ffe14d';x.beginPath();x.arc(cx+lerp(a[0],i?b[0]:a[0],k)*R,cy-lerp(a[1],i?b[1]:a[1],k)*R,9,0,TAU);x.fill();x.globalAlpha=1}});

})();
