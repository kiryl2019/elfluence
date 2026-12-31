// Проявка: предмет новости, собранный из треугольников. Без библиотек, WebGL1.
//
// Само, по разметке:
//   главная     #stage > canvas, #txt > .n[data-f="zamok"]: фигура меняется вместе с новостью у середины экрана
//   страница    <canvas data-f="chip"></canvas>
// Руками:       const p = proyavka(canvas, 'chip'); p.pokazat('kristall-7'); p.shum(0.6)
// Ползунок:     input[type=range] внутри #stage подключается сам (min и max любые)
// Нет WebGL:    вместо холста встаёт <img> из figures/<имя>.webp рядом с этим файлом, у <html> появляется класс bez-webgl
// Имена:        ключи F ниже и kristall-0 ... kristall-23. Неизвестное имя рисуется кристаллом.
//
// Фигура это функция расстояния S(p): возвращает vec2(расстояние, материал), 1 светлый, 2 оранжевый.
// bx коробка, cy цилиндр по оси y, cap палочка между точками, el эллипсоид, un ближайшее из двух, r поворот, h1 число от номера.
// Предмет должен помещаться в куб от -1.35 до 1.35. После новой фигуры: node kartinki.js figures
(()=>{
const papka=new URL('figures/',document.currentScript.src).href;
const F={
zamok:`vec3 q=p+vec3(0,.52,0);float b=bx(q,vec3(.86,.68,.34),.16);float hole=min(length(q.xy-vec2(0,.1))-.17,bx(q-vec3(0,-.16,0),vec3(.075,.26,1.),.02));b=max(b,-max(hole,.12-q.z));
 vec3 s=p-vec3(-.52,.36,0);s.xz*=r(.95);s.x-=.52;float sh=length(vec2(length(s.xy-vec2(0,.42))-.52,s.z))-.135;sh=s.y>.42?sh:1e3;sh=min(sh,cap(s,vec3(.52,.42,0),vec3(.52,.2,0),.135));sh=min(sh,cap(s,vec3(-.52,.42,0),vec3(-.52,-.3,0),.135));return un(vec2(b,1.),vec2(sh,2.));`,
chip:`float b=bx(p,vec3(.92,.92,.13),.05),i=bx(p-vec3(0,0,.17),vec3(.56,.56,.08),.05);vec3 q=p;q.xy=abs(q.xy);if(q.y>q.x)q.xy=q.yx;float c=clamp(floor(q.y/.27+.5),0.,3.);float n=min(bx(q-vec3(1.08,c*.27,-.03),vec3(.2,.062,.045),.02),bx(q-vec3(1.27,c*.27,-.14),vec3(.045,.062,.14),.02));return un(vec2(b,1.),vec2(min(i,n),2.));`,
molotok:`vec3 q=p-vec3(-.12,.3,0);q.xy*=r(.6);float h=cy(q.yxz,.62,.36,.05);h=min(h,cy(vec3(q.y,abs(q.x)-.62,q.z),.13,.44,.04));float d=min(cap(q,vec3(0,-.3,0),vec3(0,-1.75,0),.105),length(q-vec3(0,-1.75,0))-.16);vec3 b=p-vec3(-.45,-.98,0);float l=min(cy(b,.1,.62,.05),cy(b-vec3(0,-.17,0),.09,.78,.05));return un(vec2(h,1.),un(vec2(d,2.),vec2(l,1.)));`,
kapitoliy:`p.y+=.1;float a=min(bx(p-vec3(0,-1.12,0),vec3(1.3,.1,.8),.02),bx(p-vec3(0,-.93,0),vec3(1.16,.1,.68),.02));a=min(a,bx(p-vec3(0,-.02,0),vec3(1.14,.12,.66),.02));a=min(a,bx(p-vec3(0,-.5,-.12),vec3(.92,.4,.34),.01));vec3 q=p;q.x-=.38*clamp(floor(q.x/.38+.5),-2.5,2.5);float k=1e3;q=p;float c=clamp(floor(p.x/.4),-3.,2.)+.5;q.x-=c*.4;k=cy(q-vec3(0,-.45,.5),.42,.095,.01);float d=cy(p-vec3(0,.2,0),.14,.56,.02);float o=max(length(p-vec3(0,.34,0))-.54,.32-p.y);float t=min(cy(p-vec3(0,.96,0),.12,.12,.02),cap(p,vec3(0,1.05,0),vec3(0,1.36,0),.035));return un(vec2(min(a,min(d,t)),1.),vec2(min(k,o),2.));`,
monety:`float d=1e3;float m=1.;for(int i=0;i<3;i++){float f=float(i);vec3 q=p-vec3(-.88+f*.88,-1.12,.25-abs(f-1.)*.1-f*.12);float n=f<.5?3.:(f<1.5?9.:6.);float c=clamp(floor(q.y/.2+.5),0.,n);q.y-=c*.2;q.x-=.05*sin(c*2.7+f*2.);q.z-=.04*cos(c*1.9+f);float e=max(cy(q,.082,.42,.025),-max(abs(length(q.xz)-.27)-.03,.05-q.y));if(e<d){d=e;m=mod(c+f,2.)<.5?1.:2.;}}return vec2(d,m);`,
telefon:`p.xy*=r(-.16);float b=bx(p,vec3(.68,1.28,.1),.09);b=max(b,-bx(p-vec3(0,0,.12),vec3(.58,1.1,.05),.03));float s=bx(p-vec3(0,0,.05),vec3(.56,1.08,.03),.01);float n=bx(p-vec3(0,1.,.1),vec3(.17,.045,.03),.02);float i=1e3;vec3 q=p-vec3(0,-.1,.09);q.xy-=vec2(.34)*clamp(floor(q.xy/.34+.5),-1.,1.);i=bx(q,vec3(.115,.115,.06),.03);return un(vec2(min(b,n),1.),un(vec2(s,2.),vec2(i,1.)));`,
oblachko:`vec3 q=p-vec3(0,.2,0);float b=bx(q,vec3(1.22,.78,.26),.24);vec3 t=p-vec3(-.55,-.72,0);t.xy*=r(.5);float w=max(abs(t.x)-.3*clamp((t.y+.62)/.8,0.,1.),max(abs(t.z)-.2,max(-t.y-.6,t.y-.3)));b=min(b,w*.8);q.x-=.5*clamp(floor(q.x/.5+.5),-1.,1.);return un(vec2(b,1.),vec2(length(q-vec3(0,0,.26))-.16,2.));`,
korobka:`p.yz*=r(-.4);p.y+=.12;p*=1.08;vec3 q=p-vec3(0,-.55,0);float b=max(bx(q,vec3(.85,.62,.85),.02),-bx(q-vec3(0,.2,0),vec3(.76,.72,.76),.01));vec3 f=vec3(abs(q.x)-.85,q.y-.62,q.z);f.xy*=r(.55);float l=bx(f-vec3(.27,0,0),vec3(.27,.035,.84),.01);f=vec3(abs(q.z)-.85,q.y-.62,q.x);f.xy*=r(.9);l=min(l,bx(f-vec3(.27,0,0),vec3(.27,.035,.84),.01));vec3 k=p-vec3(0,.62,0);k.xz*=r(.6);float o=(abs(k.x)+abs(k.y)*.75+abs(k.z)-.6)*.55;return un(vec2(min(b,l),1.),vec2(o,2.));`,
nota:`float h=1e3;for(int i=0;i<2;i++){float s=float(i)*2.-1.;vec3 q=p-vec3(s*.62-.18,-.86+s*.12,0);q.xy*=r(-.35);h=min(h,el(q,vec3(.42,.29,.27)));}float t=min(cap(p,vec3(-.42,-.9,0),vec3(-.42,.85,0),.075),cap(p,vec3(.82,-.68,0),vec3(.82,1.07,0),.075));vec3 b=p-vec3(.2,.86,0);b.y-=b.x*.18;t=min(t,bx(b,vec3(.68,.19,.1),.02)*.9);return un(vec2(h,2.),vec2(t,1.));`,
mikrofon:`vec3 q=p-vec3(0,.34,0);float c=cap(q,vec3(0,-.25,0),vec3(0,.48,0),.46),g=c+.035;c=max(c,-(abs(abs(q.y+.02)-.2)-.03));c=min(c,g);vec3 u=p-vec3(0,.1,0);float a=max(abs(length(u.xy)-.8)-.065,max(u.y,abs(u.z)-.1));float s=min(cap(p,vec3(0,-.7,0),vec3(0,-1.12,0),.07),cy(p-vec3(0,-1.2,0),.07,.5,.05));return un(vec2(c,1.),vec2(min(a,s),2.));`,
kartina:`float f=max(bx(p,vec3(1.3,1.02,.12),.03),-bx(p-vec3(0,0,.1),vec3(1.1,.82,.14),.01));float c=bx(p,vec3(1.12,.84,.04),.0);vec3 q=p-vec3(-.3,-.82,.08);float m=max(max(abs(q.x)*.8+q.y*.6-.62,-q.y),abs(q.z)-.07);q=p-vec3(.5,-.82,.12);m=min(m,max(max(abs(q.x)*.8+q.y*.6-.42,-q.y),abs(q.z)-.07));float s=length(p-vec3(.55,.38,.04))-.2;return un(vec2(f,1.),un(vec2(c,2.),vec2(min(m,s),1.)));`,
kamera:`p.x+=.18;float b=bx(p-vec3(0,-.42,0),vec3(.82,.46,.3),.06);float a=cy((p-vec3(-.42,.48,0)).xzy,.13,.46,.03),c=cy((p-vec3(.44,.42,0)).xzy,.13,.38,.03);float w=min(a,c);vec3 q=p-vec3(-.42,.48,0);w=max(w,-max(min(min(length(q.xy-vec2(.2,.0))-.09,length(q.xy-vec2(-.2,0))-.09),min(length(q.xy-vec2(0,.2))-.09,length(q.xy-vec2(0,-.2))-.09)),-1.));vec3 l=p-vec3(1.02,-.42,0);float o=max(max(abs(l.y),abs(l.z))-(.2+.45*(l.x+.2)),abs(l.x-.08)-.3)*.75;return un(vec2(b,1.),vec2(min(w,o),2.));`,
glaz:`float a=max(length(p.xy+vec2(0,.78))-1.5,length(p.xy-vec2(0,.78))-1.5);float l=max(abs(a)-.07,abs(p.z-.05)-.2);float w=max(a,abs(p.z+.05)-.12);float i=length(p-vec3(0,0,-.05))-.56;i=max(i,-(length(p.xy)-.2));float g=length(p-vec3(.2,.2,.4))-.09;return un(vec2(min(min(l,g),w),1.),vec2(i,2.));`,
lupa:`p-=vec3(-.28,.3,0);float t=length(vec2(length(p.xy)-.78,p.z))-.12;float h=cap(p,vec3(.62,-.62,0),vec3(.8,-.8,0),.09);h=min(h,cap(p,vec3(.86,-.86,0),vec3(1.42,-1.42,0),.17));return un(vec2(t,1.),vec2(h,2.));`,
kniga:`p.yz*=r(-.35);vec3 q=vec3(abs(p.x),p.y,p.z+.15);q.xz*=r(-.5);float c=bx(q-vec3(.64,0,-.06),vec3(.66,.98,.035),.02);float g=bx(q-vec3(.6,0,.06),vec3(.59,.9,.08),.03);float y=q.y-.24*clamp(floor(q.y/.24+.5),-3.,3.);g=max(g,-bx(vec3(q.x-.6,y,q.z-.15),vec3(.42-.09*abs(sin(floor(q.y/.24+.5)*2.3)),.04,.12),.0));return un(vec2(g,1.),vec2(c,2.));`,
server:`vec3 q=p;q.y-=.5*clamp(floor(q.y/.5+.5),-2.,2.);float b=bx(q,vec3(.82,.21,.6),.04);float f=bx(p-vec3(0,0,-.05),vec3(.74,1.2,.5),.02);vec3 v=q-vec3(-.22,0,.6);v.x-=.15*clamp(floor(v.x/.15+.5),-3.,3.);b=max(b,-bx(v,vec3(.035,.11,.08),.0));float l=min(length(q-vec3(.42,0,.6))-.075,length(q-vec3(.64,0,.6))-.075);return un(vec2(b,1.),vec2(min(f,l),2.));`,
molniya:`vec3 q=p;if(q.y<0.)q.xy=-q.xy;q=p;float d=1e3;for(int i=0;i<2;i++){vec2 z=i==0?p.xy:-p.xy;float a=dot(z-vec2(.42,1.32),normalize(vec2(-1.42,1.02)));float b=dot(z-vec2(.42,1.32),normalize(vec2(1.42,-.34)));float c=-.12-z.y;d=min(d,max(a,max(b,c)));}d=max(d,abs(p.z)-.2);return vec2(d,abs(p.z)>.19?1.:2.);`,
zhuk:`p*=1.13;p.y+=.02;p.xy*=r(.35);vec3 a=vec3(abs(p.x),p.yz);float b=el(p-vec3(0,-.2,0),vec3(.66,.9,.42));b=max(b,-max(a.x-.03,-p.z+.0));float h=el(p-vec3(0,.78,0),vec3(.36,.3,.28));float l=cap(a,vec3(.12,.95,.05),vec3(.42,1.3,.1),.045);for(int i=0;i<3;i++){float f=float(i)-1.;vec3 k=vec3(1.02,-.2+f*.62,.12);l=min(l,min(cap(a,vec3(.4,-.18+f*.4,0),k,.065),cap(a,k,vec3(1.28,-.42+f*.78,-.2),.055)));}float s=min(length(a-vec3(.32,.1,.34))-.13,length(a-vec3(.3,-.48,.33))-.13);vec2 o=un(vec2(b,2.),vec2(min(min(h,l),s),1.));return vec2(o.x/1.13,o.y);`,
maska:`p.z+=.25;p.y-=.05;float o=el(p,vec3(1.,1.28,.72)),i=el(p,vec3(.88,1.16,.6));float d=max(max(o,-i),-p.z);vec3 e=vec3(abs(p.x)-.4,p.y-.28,0);e.xy*=r(-.25);float y=max(length(e.xy+vec2(0,.22))-.36,length(e.xy-vec2(0,.22))-.36);vec2 m=p.xy-vec2(0,-.2);float s=max(abs(length(m)-.52)-.09,m.y+.18);d=max(d,-min(y,s));float n=el(p-vec3(0,-.05,.72),vec3(.11,.3,.16));return un(vec2(d,1.),vec2(n,2.));`,
robot:`vec3 q=p-vec3(0,.12,0);float h=bx(q,vec3(.88,.66,.6),.24);vec3 e=vec3(abs(q.x),q.yz);float y=length(e-vec3(.37,.1,.55))-.215;float m=bx(q-vec3(0,-.34,.6),vec3(.36,.05,.06),.03);h=max(h,-(length(e-vec3(.37,.1,.66))-.27));float g=cy((e-vec3(.95,.02,0)).yxz,.11,.24,.05);float a=min(cap(q,vec3(0,.6,0),vec3(0,1.02,0),.05),length(q-vec3(0,1.12,0))-.15);float n=min(cy(p-vec3(0,-.68,0),.2,.26,.03),bx(p-vec3(0,-1.12,0),vec3(.72,.24,.42),.16));return un(vec2(min(h,n),1.),vec2(min(min(y,m),min(g,a)),2.));`,
mashina:`p.yz*=r(-.4);p.xz*=r(-.5);p.y+=.1;float b=bx(p-vec3(0,-.16,0),vec3(1.32,.34,.6),.14);vec3 q=p-vec3(-.08,.4,0);float k=bx(vec3(q.x/(1.-.35*q.y),q.y,q.z*(1.+.2*q.y)),vec3(.72,.34,.5),.08)*.75;k=max(k,-bx(vec3(abs(q.x)-.3,q.y-.02,abs(q.z)-.5),vec3(.22,.17,.1),.02));vec3 w=vec3(abs(p.x)-.78,p.y+.42,abs(p.z)-.55);b=max(b,-max(length(w.xy)-.34,-w.z-.16));float c=cy(w.xzy,.11,.3,.04);c=min(c,cy(p-vec3(-.08,.82,0),.09,.16,.03));c=min(c,length(vec3(p.x-1.28,p.y+.08,abs(p.z)-.4))-.1);return un(vec2(min(b,k),1.),vec2(c,2.));`,
tabletka:`p.xy*=r(.72);float c=max(cap(p,vec3(0,-.62,0),vec3(0,.62,0),.52),.018-abs(p.y));return vec2(c,p.y>0.?2.:1.);`,
kristall:`float K=floor(3.+5.*h1(1.)),w=3.14159265/K;p/=1.18;p.xy*=r(.35*(h1(2.)-.5));p.xz*=r(6.*h1(3.));float a=atan(p.x,p.z),l=length(p.xz);float s=mod(a+w,2.*w)-w,u=mod(a,2.*w)-w;float A=l*cos(s),B=l*cos(u);
 float R=.55+.3*h1(4.),e1=.35+.5*h1(5.),e2=.8+.45*h1(6.),e3=.35+.6*h1(7.),t=1.22-.12*h1(8.);float y=p.y;float d=max(A-R,B-R*(1.+.12*h1(9.)));float d1=A*cos(e1)+y*sin(e1)-t*sin(e1)*(.98),d2=B*cos(e2)+y*sin(e2)-t*sin(e2)*.8;float d3=A*cos(e3)-y*sin(e3)-t*sin(e3),d4=B*cos(e2)-y*sin(e2)-t*sin(e2)*(.72+.2*h1(10.));float x=max(d,max(max(d1,d2),max(d3,d4)));float m=(x==d2||x==d3)?2.:1.;if(x==d)m=mod(floor((a+w)/(2.*w)),2.)<.5?1.:2.;return vec2(x*1.06,m);`
};
const risovat=(cv,opt)=>{
const gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:!!opt.snimok,powerPreference:'low-power'});
if(!gl||!gl.getExtension('OES_standard_derivatives'))return null;
const mq=matchMedia('(prefers-reduced-motion: reduce)');let still=opt.still||mq.matches;
const V='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}';
const A=s=>`precision highp float;varying vec2 v;uniform float t,sd;uniform vec2 m;
mat2 r(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h1(float i){return fract(sin(sd*12.9898+i*78.233)*43758.5453);}
float bx(vec3 p,vec3 b,float k){vec3 q=abs(p)-b+k;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-k;}
float cy(vec3 p,float h,float R,float k){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(R,h)+k;return min(max(d.x,d.y),0.)+length(max(d,0.))-k;}
float cap(vec3 p,vec3 a,vec3 b,float R){vec3 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-R;}
float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,.001);}
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 S(vec3 p){${s}}
void main(){vec2 u=(v*2.-1.)*1.62;vec3 ro=vec3(u*.62,4.6),rd=normalize(vec3(u*.38,-4.6));float a=.42*sin(t*.55)+m.x*.9-.28,b=.2+m.y*.55+.07*sin(t*.4);mat2 X=r(b),Y=r(a);ro.yz*=X;rd.yz*=X;ro.xz*=Y;rd.xz*=Y;
float z=2.;vec2 h;bool hit=false;for(int i=0;i<72;i++){h=S(ro+rd*z);if(h.x<.003){hit=true;break;}z+=h.x*.85;if(z>8.)break;}
if(!hit){gl_FragColor=vec4(0);return;}vec3 p=ro+rd*z;vec2 e=vec2(.006,0);vec3 n=normalize(vec3(S(p+e.xyy).x-S(p-e.xyy).x,S(p+e.yxy).x-S(p-e.yxy).x,S(p+e.yyx).x-S(p-e.yyx).x));
vec3 l1=normalize(vec3(.75,.85,.75)),l2=normalize(vec3(-1.,-.05,.35));l1.yz*=X;l1.xz*=Y;l2.yz*=X;l2.xz*=Y;float k=max(dot(n,l1),0.);float s=1.,zz=.06;for(int i=0;i<14;i++){float q=S(p+n*.02+l1*zz).x;s=min(s,9.*q/zz);zz+=clamp(q,.03,.2);}k*=clamp(s,0.,1.);
float ao=clamp(S(p+n*.16).x/.16,0.,1.);float f=max(dot(n,l2),0.);float sp=pow(max(dot(reflect(rd,n),l1),0.),18.);float al=h.y>1.5?.55:1.;gl_FragColor=vec4(clamp(k*al*.95+sp*.6+.05*ao,0.,1.),clamp((f*.85+.12*ao)*(h.y>1.5?1.25:1.),0.,1.),h.y*.3,1.);}`;
const B=`#extension GL_OES_standard_derivatives:enable
precision highp float;uniform sampler2D I;uniform vec2 R,C;uniform float s,G,g,q,am;uniform vec3 P[10];
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float H=s*.8660254;float row=floor(p.y/H);float y=p.y/H-row;float x=p.x/s+mod(row,2.)*.5;float c=floor(x);float f=x-c;bool up=true;float id;
float e=abs(f-.5)*2.;if(e<y){id=c*2.;}else{up=false;id=(f<.5?c*2.-1.:c*2.+1.);}
float cx=(id*.5+.5-mod(row,2.)*.5)*s,cyy=(row+(up?.6667:.3333))*H;vec2 o=vec2(cx,cyy);
vec2 uv=(o-C)/G*.5+.5;vec4 im=vec4(0);if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)im=texture2D(I,vec2(uv.x,1.-uv.y));
float d=0.;for(int i=0;i<10;i++){vec2 z=(o-P[i].xy)/(s*7.);d+=P[i].z*exp(-dot(z,z));}
float sg=clamp(g+d,0.,1.);float n=h(vec2(id,row)+floor(q)*17.3),n2=h(vec2(row,id)+floor(q)*7.1+5.);
float fall=smoothstep(1.55,.35,length((o-C)/G));float K=im.a>0.?im.x:0.,O=im.a>0.?im.y:0.;
float nk=step(.80,n2)*n*fall,no=step(.45,n2)*n*n*fall*.9;K=mix(K,nk,sg);O=mix(O,no,sg);
fall*=1.-smoothstep(1.05,1.45,(o.x-C.x)/G);O+=(1.-sg)*step(.975,h(vec2(id,row)))*.12*fall*(1.-im.a)*am;
float b=clamp(max(K,O*.95),0.,1.);float z=sqrt(b)*1.04;float w=K/(K+O+.001);vec3 col=mix(vec3(.94,.42,.13),vec3(.98,.93,.86),smoothstep(.35,.75,w));
vec2 l=(p-o)/s;if(!up)l.y=-l.y;float r=max(l.y,max(dot(l,vec2(.8660254,-.5)),dot(l,vec2(-.8660254,-.5))));float edge=.288675*z-r;float aa=.75/s;float k=smoothstep(-aa,aa,edge)*step(.004,b);
gl_FragColor=vec4(mix(vec3(.082,.071,.059),col,k),1.);}`;
const mk=f=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return[p,u]};
const cash={},prog=k=>cash[k]||(cash[k]=mk(A(F[k]))),raz=s=>{const[k,n]=String(s||'').split('-');return F[k]?[k,+n||0]:['kristall',0]};
const[pb,ub]=mk(B);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const centr=()=>!opt.sleva||innerWidth<=800,razmer=(w,h)=>opt.snimok?w*.5:centr()?Math.min(w*.56,h*.5):Math.min(w*.33,h*.53);
const Z=opt.setka||Math.max(64,Math.min(128,Math.round(razmer(cv.clientWidth,cv.clientHeight)*2.56/(innerWidth>800?7:5.6)))),tx=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,Z,Z,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
let W,H,dpr,cx,cy,G,cell,obj=raz(opt.fig),want=obj,nz=0,sg=still?0:1,phase=still?0:1,step=0,acc=0,tm=.6,mx=0,my=0,tmx=0,tmy=0,ti=0,seen=true,l=0,on=true,slow=0,cnt=0,raf=0;const tr=Array.from({length:10},()=>[0,0,0]);
function size(){W=cv.clientWidth;H=cv.clientHeight;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;const c=centr();G=razmer(W,H);cx=c?W/2:W*.285;cy=opt.snimok?H/2:c?H*.54:H*.53;cell=G*2/Z*1.28;if(still)draw()}
function draw(){if(gl.isContextLost())return;const[p,u]=prog(obj[0]);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,Z,Z);gl.useProgram(p);gl.uniform1f(u.sd,obj[1]+1);gl.uniform1f(u.t,tm);gl.uniform2f(u.m,mx,my);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.useProgram(pb);gl.uniform2f(ub.R,cv.width,cv.height);gl.uniform2f(ub.C,cx*dpr,cy*dpr);gl.uniform1f(ub.s,cell*dpr);gl.uniform1f(ub.G,G*dpr);gl.uniform1f(ub.g,Math.max(sg,nz));gl.uniform1f(ub.q,step);gl.uniform1f(ub.am,opt.snimok?0:1);gl.uniform3fv(ub.P,tr.flatMap(p=>[p[0]*dpr,p[1]*dpr,p[2]]));gl.drawArrays(gl.TRIANGLES,0,3)}
// спокойный режим: ни кадров, ни поворота, ни следа, только готовая фигура
function calm(){still=true;cancelAnimationFrame(raf);obj=want;sg=0;phase=0;tm=.6;mx=my=0;tr.forEach(p=>p[2]=0);draw()}
function live(){still=false;l=performance.now();raf=requestAnimationFrame(tick)}
function tick(t){if(still||!on)return;raf=requestAnimationFrame(tick);const real=t-l,dt=Math.min(.05,real/1000);l=t;if(!seen||document.hidden)return;
 if(!opt.neProveryat&&real<1000){cnt++;if(cnt>20&&real>70)slow++;if(cnt>=80){if(slow>40)return calm();cnt=20;slow=0}}
 acc+=dt;if(acc>.075){acc=0;if(sg>0||nz||tr.some(p=>p[2]>.05))step++;const same=want[0]===obj[0]&&want[1]===obj[1];
  if(!same&&phase!==2)phase=2;if(phase===2){sg+=.17;if(sg>=1){sg=1;obj=want;phase=1}}else if(phase===1){sg-=sg>.5?.045:.055;if(sg<=0){sg=0;phase=0}}}
 tm+=dt;mx+=(tmx-mx)*.06;my+=(tmy-my)*.06;for(const p of tr)p[2]*=.955;draw()}
const move=e=>{if(still)return;tmx=e.clientX/innerWidth-.5;tmy=e.clientY/innerHeight-.5;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(x<0||y<0||x>W||y>H)return;const p=tr[(ti+9)%10];if(Math.hypot(x-p[0],y-p[1])<cell*2.5)return;tr[ti]=[x,y,.85];ti=(ti+1)%10};
document.addEventListener('pointermove',move,{passive:true});new ResizeObserver(size).observe(cv);new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(cv);
mq.addEventListener('change',()=>mq.matches?calm():live());
cv.addEventListener('webglcontextlost',()=>{on=false;cv.hidden=true});
size();still?draw():live();cv.dataset.gotovo='1';
return{pokazat(s){want=raz(s);if(still){obj=want;draw()}else prog(want[0])},shum(v){nz=v;if(still)draw()},get spokoyno(){return still}}};
const mesto=s=>F[String(s||'').split('-')[0]]?s:'kristall-0';
window.proyavka=(cv,fig,opt={})=>{const p=risovat(cv,{...opt,fig});if(p)return p;
 document.documentElement.classList.add('bez-webgl');const im=new Image;im.alt='';im.className=('figura '+cv.className).trim();im.style.cssText=cv.style.cssText;cv.replaceWith(im);const pokazat=s=>{im.src=papka+mesto(s)+'.webp'};pokazat(fig);return{pokazat,shum(){},spokoyno:true}};
window.proyavka.figury=Object.keys(F);
const start=()=>{const st=document.querySelector('#stage canvas'),ns=[...document.querySelectorAll('#txt .n[data-f]')];
 if(st&&ns.length){const p=window.proyavka(st,ns[0].dataset.f,{sleva:1}),nz=document.querySelector('#stage input[type=range]');let cur=ns[0];
  if(nz){const f=()=>p.shum((nz.value-nz.min)/((nz.max||100)-nz.min));nz.addEventListener('input',f);if(+nz.value)f()}
  const near=()=>{let b=cur,bd=1e9;for(const n of ns){const r=n.getBoundingClientRect(),d=innerWidth>800?Math.abs((r.top+r.bottom)/2-innerHeight/2):r.top<innerHeight*.8?innerHeight*.8-r.top:1e8;if(d<bd){bd=d;b=n}}if(b!==cur){cur=b;p.pokazat(b.dataset.f)}};
  addEventListener('scroll',near,{passive:true});addEventListener('resize',near);near()}
 for(const c of document.querySelectorAll('canvas[data-f]'))window.proyavka(c,c.dataset.f)};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
