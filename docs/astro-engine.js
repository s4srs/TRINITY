// Replaceable astronomy provider boundary for TRINITY.
// Current provider deliberately preserves v11 behaviour. It is approximate,
// and is NOT a Swiss Ephemeris implementation.
export const ENGINE_INFO=Object.freeze({
 id:'astronomy-engine-approx',
 label:'Astronomy Engine with approximate Lahiri ayanamsa',
 accuracy:'Approximate; validate against Jagannatha Hora before relying on boundary-sensitive results.',
 license:'Current provider is the existing Astronomy Engine dependency. No AGPL Swiss Ephemeris code is included.'
});
const norm=x=>(x%360+360)%360;
export function getSky(at,Astronomy=globalThis.Astronomy){
 if(!Astronomy)throw new Error('The astronomy library did not load. Check your connection and reload.');
 const T=(at-Date.UTC(2000,0,1,12))/3155760000000,ay=23.857+1.397*T,p={};
 for(const b of ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'])p[b]=norm(Astronomy.Ecliptic(Astronomy.GeoVector(b,at,true)).elon-ay);
 p.Rahu=norm(125.04452-1934.136261*T-ay);p.Ketu=norm(p.Rahu+180);
 return {p,ay,T};
}
export function getAscendant(at,lat,lon,Astronomy=globalThis.Astronomy){
 const r=Math.PI/180,{ay,T}=getSky(at,Astronomy),e=(23.4393-.013*T)*r,th=(Astronomy.SiderealTime(at)*15+lon)*r;
 return norm(Math.atan2(Math.cos(th),-(Math.sin(th)*Math.cos(e)+Math.tan(lat*r)*Math.sin(e)))/r-ay);
}
