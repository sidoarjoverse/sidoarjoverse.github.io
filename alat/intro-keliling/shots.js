// saben shot: kam(u) -> [x,y,h, lx,ly,lh] (koordinat donya), p = panggonan pemain (gawe LOD), bengi
module.exports=`(k,um)=>{const l=(a,b,t)=>a+(b-a)*t,L=(A,B,t)=>A.map((v,i)=>l(v,B[i],t)),al=(x,y,h)=>[...k.lok(x,y),h],o=(c,r,a,h)=>{const q=a*Math.PI/180;return al(c[0]+Math.cos(q)*r,c[1]+Math.sin(q)*r,h)};
const [st,bd,tm,ps,sd]=um.UMUM;return {
alun:{p:k.lok(0,-9),bengi:0,kam:u=>[...o([0,0],47-6*u,-128+34*u,17-3*u),...al(0,0,10)]},
alun2:{p:k.lok(0,-12),bengi:0,kam:u=>[...al(l(2,2.6,u),l(-32,-27,u),1.1),...al(0,0,l(10.5,11.5,u))]},
alunB:{p:k.lok(0,-9),bengi:1,kam:u=>[...o([0,0],34-4*u,-60-30*u,7+3*u),...al(0,0,6)]},
stadion:{p:sd.T(0,2),bengi:0,kam:u=>[...sd.T(-60+30*u,-28,38-4*u),...sd.T(4,62,7)]},
stasiun:{p:st.T(0,-6),bengi:0,kam:u=>[...st.T(-30+10*u,-20,9),...st.T(2,10,4)]},
sawah:{p:null,jl:'Jalan Lingkar Timur',f:.35,bengi:0,h:[7,5],m:[-16,-6],s:[5,5]},
gajah:{p:null,jl:'Jalan Gajah Mada',f:.12,bengi:1,h:[2.2,3],m:[14,30],s:[1.5,0],lk:[24,-5,4.2]},
utara:{p:null,jl:'Jalan Raya Buduran',f:.3,bengi:0,h:[10,6],m:[-22,-8],s:[7,5]},
bandara:{p:bd.T(0,6),bengi:0,kam:u=>[...bd.T(-70+25*u,-30,24-3*u),...bd.T(10,60,6)]}}}`;
