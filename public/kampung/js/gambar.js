// Susunan gambar akhir: pantulan bidang datar, ambient occlusion layar, cahaya berpendar (bloom), lalu ACES.
// Dunia digambar dulu ke kanvas dalam bernilai terang tinggi; HP lemah melewati semua ini dan menggambar langsung.
import * as T from '../vendor/three.js';
import { alam, HP, HEMAT } from './bahan.js';
const INGAT = 'kampung-indonesia-lensa', HALF = 1016, VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}';

export function buatGambar(R, dunia, kam) {
  const gl = R.getContext(), bisa = !HEMAT && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'));
  let akhir = bisa && !sessionStorage.getItem(INGAT), ao = akhir, cermin = akhir, kunci = false, W = 0, H = 0, layar, aoA, aoB, mip = [], nF = 0;
  const datar = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), panggung = new T.Scene(), kotak = new T.Mesh(new T.PlaneGeometry(2, 2)); kotak.frustumCulled = false; panggung.add(kotak);
  const saring = (uniforms, fs, o = {}) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...o });
  const lukis = (m, ke) => { kotak.material = m; R.setRenderTarget(ke); R.render(panggung, datar); };
  const rt = (w, h, o = {}) => { const t = new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HALF, depthBuffer: false, ...o }); t.texture.generateMipmaps = !!o.mip; return t; };

  // ---------- ambient occlusion: sudut dan celah yang sulit dimasuki cahaya langit ----------
  const mAO = saring({ d: null, px: new T.Vector2(), pj: new T.Vector4(), nf: new T.Vector2(), jr: .8 }, `uniform highp sampler2D d;uniform vec2 px,nf;uniform vec4 pj;uniform float jr;
float zz(vec2 q){return nf.x*nf.y/((nf.y-nf.x)*texture2D(d,q).r-nf.y);}
vec3 pp(vec2 q){q=(floor(q/px)+.5)*px;float z=zz(q);return vec3((q*2.-1.)*pj.xy*-z,z);}
/* pusat gambar kecil jatuh di sudut piksel gambar besar: digeser agar pembulatannya pasti */
void main(){vec2 u0=u+px*.25;vec3 P=pp(u0);if(P.z<-85.){gl_FragColor=vec4(1.);return;}
vec3 a=pp(u0+vec2(px.x,0.))-P,b=P-pp(u0-vec2(px.x,0.)),c=pp(u0+vec2(0.,px.y))-P,e=P-pp(u0-vec2(0.,px.y));
vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
float s=min(jr/(-P.z*pj.y)*.5,.16),t=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.2832,o=0.;
for(int i=0;i<${HP ? 7 : 12};i++){float r=(float(i)+.6)/${HP ? '7.' : '12.'},g=t+float(i)*2.39996;vec3 v=pp(u0+vec2(cos(g)*pj.y/pj.x,sin(g))*s*r)-P;float L=dot(v,v);o+=max(0.,dot(v,N)-.012*-P.z*.12-.015)/(L+.02)*max(0.,1.-L/(jr*jr))*.72;}
float A=clamp(1.-o*${HP ? '.36' : '.21'},0.,1.);A=mix(A,1.,smoothstep(45.,85.,-P.z));float k=clamp(-P.z/90.,0.,1.)*255.;gl_FragColor=vec4(A,floor(k)/255.,fract(k),1.);}`);
  const mKabur = saring({ t: null, s: new T.Vector2() }, `uniform sampler2D t;uniform vec2 s;void main(){vec4 q=texture2D(t,u);float z=q.g*90.+q.b*.353,a=q.r*.3,w=.3;for(int i=-3;i<4;i++){if(i==0)continue;vec4 k=texture2D(t,u+s*float(i));float g=(.26-.05*abs(float(i)))*max(0.,1.-abs(k.g*90.+k.b*.353-z)*(5./(1.+z*.25)));a+=k.r*g;w+=g;}gl_FragColor=vec4(a/w,q.gba);}`);

  // ---------- bloom: hanya yang benar-benar bercahaya yang berpendar ----------
  const TURUN = 'uniform sampler2D t;uniform vec2 px;uniform float awal;vec3 a(vec2 q){vec3 c=min(texture2D(t,u+q*px).rgb,vec3(24.));if(awal>.5){float l=max(c.r,max(c.g,c.b)),k=clamp(l-1.15,0.,1.2);c*=max(k*k*.42,l-1.75)/max(l,.001);c/=1.+l*.06;}return max(c,0.);}';
  const mTurun = saring({ t: null, px: new T.Vector2(), awal: 0 }, TURUN + 'void main(){gl_FragColor=vec4(a(vec2(0.))*.25+(a(vec2(-1.,-1.))+a(vec2(1.,-1.))+a(vec2(-1.,1.))+a(vec2(1.,1.)))*.125+(a(vec2(-2.,0.))+a(vec2(2.,0.))+a(vec2(0.,-2.))+a(vec2(0.,2.)))*.0625,1.);}');
  const mNaik = saring({ t: null, px: new T.Vector2(), k: .8 }, 'uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}', { transparent: true, blending: T.AdditiveBlending });

  // ---------- gabungan: AO, bloom, ACES, warna layar ----------
  const mAkhir = saring({ t: null, a: null, b: null, ka: 1, kb: .5 }, `uniform sampler2D t,a,b;uniform float ka,kb;void main(){vec3 c=texture2D(t,u).rgb;float o=texture2D(a,u).r,l=dot(c,vec3(.2126,.7152,.0722));o=mix(1.,o,ka*(1.-smoothstep(.9,2.4,l)*.7));c*=mix(vec3(o),vec3(1.),(1.-o)*vec3(.12,.05,0.));c+=texture2D(b,u).rgb*kb;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
{vec3 g=gl_FragColor.rgb;float y=dot(g,vec3(.299,.587,.114));g=mix(vec3(y),g,.88);g=mix(g,g*g*(3.-2.*g),.16);g+=vec3(.012,.004,-.012)*smoothstep(.35,.9,y)-vec3(.006,0.,-.01)*(1.-smoothstep(0.,.35,y));vec2 e=u-.5;gl_FragColor.rgb=g*(1.-dot(e,e)*.26);}
gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;}`, { toneMapped: true });
  const buang = () => { for (const t of [layar, aoA, aoB, ...mip]) { t?.depthTexture?.dispose(); t?.dispose(); } layar = null; mip = []; };
  function ukur() { const v = R.getDrawingBufferSize(new T.Vector2()); if (layar && v.x === W && v.y === H) return; buang(); W = v.x; H = v.y; layar = rt(W, H, { depthBuffer: true, samples: HP ? 2 : 4, depthTexture: new T.DepthTexture(W, H) }); aoA = rt(W / 2, H / 2, { type: 1009 }); aoB = rt(W / 2, H / 2, { type: 1009 }); let w = W / 2, h = H / 2; for (let i = 0; i < (HP ? 4 : 5) && h > 8 && w > 8; i++, w /= 2, h /= 2) mip.push(rt(w, h)); }

  // ---------- pantulan bidang datar: dunia digambar dari kamera di balik permukaan ----------
  const kosong = new T.DataTexture(new Uint8Array(4), 1, 1); kosong.needsUpdate = true; alam.uCermin.value = kosong; const kc = new T.PerspectiveCamera(), v3 = new T.Vector3(), v4 = new T.Vector4(), q4 = new T.Vector4(), bidang = new T.Plane(), atas = new T.Vector3(0, 1, 0), pusat = new T.Vector3(); let cs = null;
  function pantulkan(y, sembunyi, jauh) {
    if (!cs) { cs = rt(16, 16, { depthBuffer: true, mip: true }); cs.texture.minFilter = T.LinearMipmapLinearFilter; } const w = Math.min(HP ? 400 : 900, W * .5) | 0, h = Math.max(1, w * H / W | 0); if (cs.width !== w || cs.height !== h) cs.setSize(w, h);
    kam.updateMatrixWorld(); kc.fov = kam.fov; kc.aspect = kam.aspect; kc.near = kam.near; kc.far = jauh; kc.updateProjectionMatrix(); kc.position.copy(kam.position); kc.position.y = 2 * y - kam.position.y; kam.getWorldDirection(v3); v3.y *= -1; v3.add(kc.position); kc.up.set(0, 1, 0); kc.lookAt(v3); kc.updateMatrixWorld();
    alam.uCM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(kc.projectionMatrix).multiply(kc.matrixWorldInverse);
    // yang di bawah permukaan dipotong tepat di bidangnya (bidang dekat dimiringkan)
    pusat.set(0, y - .02, 0); bidang.setFromNormalAndCoplanarPoint(atas, pusat).applyMatrix4(kc.matrixWorldInverse); v4.set(bidang.normal.x, bidang.normal.y, bidang.normal.z, bidang.constant); const p = kc.projectionMatrix, e = p.elements; q4.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(q4)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w; kc.projectionMatrixInverse.copy(p).invert();
    const lama = sembunyi.map(o => o.visible), lb = dunia.background, bo = R.shadowMap.autoUpdate; for (const o of sembunyi) o.visible = false; alam.uCermin.value = kosong; alam.uCK.value = 0; R.shadowMap.autoUpdate = false; dunia.background = lb || dunia.fog.color; R.setRenderTarget(cs); R.clear(); R.render(dunia, kc); dunia.background = lb; R.shadowMap.autoUpdate = bo; sembunyi.forEach((o, i) => o.visible = lama[i]); alam.uCermin.value = cs.texture; alam.uCY.value = y;
  }

  /* o: {cermin: tinggi bidang atau null, sembunyi: benda yang tidak ikut dipantulkan, dalam, malam} */
  function gambar(o) {
    nF++; if (cermin && o.cermin != null) { if (nF > 2 && (!HP || nF % 2 || alam.uCY.value !== o.cermin || !alam.uCK.value)) pantulkan(o.cermin, o.sembunyi, o.dalam ? 60 : HP ? 170 : 420); alam.uCK.value = cs ? 1 : 0; } else alam.uCK.value = 0;
    if (!akhir) { R.setRenderTarget(null); R.render(dunia, kam); return; } ukur();
    R.setRenderTarget(layar); R.clear(); R.render(dunia, kam);
    if (nF === 1 && gl.getError()) { akhir = ao = cermin = false; alam.uCK.value = 0; buang(); R.setRenderTarget(null); R.render(dunia, kam); return; }
    if (ao) { const q = mAO.uniforms, t = Math.tan(kam.fov * Math.PI / 360); q.d.value = layar.depthTexture; q.px.value.set(1 / W, 1 / H); q.pj.value.set(t * kam.aspect, t, 0, 0); q.nf.value.set(kam.near, kam.far); q.jr.value = o.dalam ? .7 : 1.1; lukis(mAO, aoA); for (const [a, b, x, y] of [[aoA, aoB, 2 / W, 0], [aoB, aoA, 0, 2 / H]]) { mKabur.uniforms.t.value = a.texture; mKabur.uniforms.s.value.set(x, y); lukis(mKabur, b); } }
    let s = layar; for (let i = 0; i < mip.length; i++) { const q = mTurun.uniforms; q.t.value = s.texture; q.px.value.set(1 / s.width, 1 / s.height); q.awal.value = i ? 0 : 1; lukis(mTurun, mip[i]); s = mip[i]; }
    const ac = R.autoClear; R.autoClear = false; for (let i = mip.length - 1; i > 0; i--) { const q = mNaik.uniforms; q.t.value = mip[i].texture; q.px.value.set(1 / mip[i].width, 1 / mip[i].height); lukis(mNaik, mip[i - 1]); } R.autoClear = ac;
    const q = mAkhir.uniforms; q.t.value = layar.texture; q.a.value = aoA.texture; q.ka.value = ao ? 1 : 0; q.b.value = mip[0]?.texture || kosong; q.kb.value = mip.length ? .3 + o.malam * .25 : 0; lukis(mAkhir, null);
  }
  /* dipanggil saat perangkat kewalahan: lepas satu demi satu, yang paling berat lebih dulu */
  function kurangi(f) { if (kunci) return true; if (f < 13 && akhir) { ao = cermin = false; alam.uCK.value = 0; return lepas(); } if (cermin) { cermin = false; alam.uCK.value = 0; cs?.dispose(); cs = null; alam.uCermin.value = kosong; return true; } if (ao) { ao = false; return true; } return false; }
  function lepas() { if (kunci || !akhir) return false; akhir = false; buang(); try { sessionStorage.setItem(INGAT, 1); } catch { /* tidak apa-apa */ } return true; }
  return { gambar, kurangi, lepas, get keadaan() { return { akhir, ao, cermin, ck: alam.uCK.value, cy: alam.uCY.value }; }, atur(a) { kunci = true; if ('akhir' in a) akhir = a.akhir && bisa; if ('ao' in a) ao = a.ao; if ('cermin' in a) cermin = a.cermin; if (!cermin) alam.uCK.value = 0; } };
}
