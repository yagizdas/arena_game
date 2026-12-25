import { NOISE_GLSL } from "../shaders/noise.js";

const TONEMAP_END_GLSL = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const GROUND_FRAGMENT = `uniform float time;varying vec2 q;varying vec4 a;varying vec4 b;varying vec4 c;varying vec4 t;${NOISE_GLSL}
  // a: kind, progress, seed, radius in metres   b: shape or cone half angle, age, direction   c: look colour   t: team colour
  float ln(float r,float at,float w){float f=fwidth(r)*1.1;return smoothstep(w+f,w-f*.2,abs(r-at));}
  void main(){float r=length(q),an=atan(q.x,q.y),m=1./a.w,k=0.,g=a.y,s=a.z;vec3 col=c.rgb;float K=a.x;
    float wob=.012*sin(an*3.+s)+.008*sin(an*7.-s*2.);
    if(K<.5){                                               // danger zone: outline in team colour, fills from the middle until it goes off
      float R=.955+wob,edge=ln(r,R,.055*m+.008),fill=smoothstep(g*R+.01,g*R-.03,r)*step(r,R),hatch=.72+.28*smoothstep(.35,.6,abs(fract((q.x+q.y)*a.w*.8)-.5)*2.),live=step(.999,g);
      float shape=b.x,pat=1.;
      if(shape>.5&&shape<1.5){float n=0.;for(int i=0;i<3;i++){float f=float(i),w=f*1.05+s;vec2 u=mat2(cos(w),sin(w),-sin(w),cos(w))*q;float y=u.y+.13*sin(u.x*13.+f*4.+s)*(.7+.3*sin(u.x*3.));n=max(n,smoothstep(.055,.03,abs(fract(y*2.6+f*.33)-.5)*.42)*step(u.x*.5+.5,g*1.3-.1+live));}pat=1.8;fill=step(r,R)*max(g*.25,n);}
      else if(shape>1.5&&shape<2.5){float sw=fract((an+time*9.)/6.2832*3.);fill=max(fill*.35,smoothstep(0.,.9,sw)*smoothstep(.15,.6,r)*step(r,R));}
      else if(shape>2.5&&shape<3.5){float d=vn(q*3.+vec2(s,time*.25))*.5+vn(q*7.-vec2(time*.4,s))*.25,e=.93+.1*(vn(vec2(abs(an)*1.6+s,s))-.5);edge=ln(r,e-.02,.045*m+.006)*.75;fill=smoothstep(e*max(g,.05)+.02,e*max(g,.05)-.03,r);float rip=smoothstep(.08,.0,abs(fract(r*2.4-time*.45)-.5))*.5;col=mix(col*.78,col*1.35,d+rip);pat=1.6;}
      else if(shape>3.5){float cr=0.;for(int i=0;i<7;i++){float f=float(i)/7.*6.2832+s,x=abs(sin((an-f)*.5+.09*sin(r*17.+f*5.)));cr=max(cr,smoothstep(.055*(1.1-r),0.,x-.012)*step(r,g*1.02));}pat=.75+cr;col=mix(col,vec3(.16,.07,.02),cr*.85);}
      vec3 tc=t.rgb;float rim=edge*(.8+.2*sin(time*9.)*(1.-live)),dash=ln(r,.86,.02*m+.004)*step(.5,fract((an+time*(.6+g))/6.2832*18.))*.65*(1.-live)*step(shape,2.5);
      k=fill*hatch*mix(.42,.34,live)*pat+smoothstep(.55,1.,r)*step(r,R)*.18;col=mix(col,col*.6+tc*.4,smoothstep(.6,1.,r)*.7);
      float tot=max(rim,dash);col=mix(col,mix(tc,vec3(1.),.15),tot);k=max(k,tot*.95);
      float fr=ln(r,g*R,.02*m+.004)*step(g,.985)*step(.04,g);col=mix(col,vec3(1.,.95,.85),fr*.8);k=max(k,fr*.85);
    }else if(K<1.5){                                        // swept cone
      float h=b.x,sd=abs(an)-h,tt=g*1.6,sw=an/h*b.z*.5+.5,front=smoothstep(tt,tt-.10,sw)*smoothstep(tt-1.1,tt-.05,sw);
      float in_=smoothstep(.02,-.02,sd)*smoothstep(1.,.97,r)*smoothstep(.12,.3,r),str=.6+.4*smoothstep(.2,.5,abs(fract(r*9.+vn(vec2(an*4.,s))*1.5)-.5)*2.);
      k=in_*(front*str*.95+.16*(1.-g));k=max(k,(ln(r,.97,.03*m+.004)*step(sd,0.)+ln(sd,-.01,.02*m/max(r,.2))*step(r,.97)*step(.15,r))*(1.-g)*.6);col=mix(col,t.rgb,.35*step(.93,r)+.12);
    }else if(K<2.5){                                        // shock ring
      float e=1.-pow(1.-g,2.6),w=.16*(1.-g)+.01;k=smoothstep(w,0.,abs(r-e*.9))*(1.-g);k=max(k,smoothstep(e,e*.2,r)*(1.-g)*(1.-g)*.45);k*=.8+.35*vn(vec2(an*6.,s+r*4.));
    }else if(K<3.5){                                        // soft glow that follows a missile
      k=smoothstep(1.,.1,r);k=k*k*.55;k=max(k,ln(r,.72,.05)*.65);col=t.rgb;
    }else if(K<4.5){                                        // wet or burnt mark that fades
      float e=.8+.4*(vn(vec2(abs(an)*2.+s,s*3.))-.5);k=smoothstep(e,e-.35,r)*(1.-g)*.5;
    }else{                                                  // one long brush stroke, painted from the near end to the far end
      float al=q.y*.5+.5,x=abs(q.x),e=.8+.22*(vn(vec2(al*11.+s,s))-.5),n=vn(vec2(q.x*8.+s,al*2.5)),tip=1.-.13*n;
      k=smoothstep(e,e-.14,x)*smoothstep(0.,.025,al)*smoothstep(tip,tip-.03,al)*smoothstep(g+.01,g-.05,al)*(.6+.4*n);
      float wet=smoothstep(.55,.62,vn(vec2(q.x*3.-s,al*16.)))*smoothstep(.45,.1,x);col=mix(col,vec3(1.),wet*.4);col=mix(col,t.rgb,smoothstep(e-.3,e-.12,x)*.75);
      k=max(k,smoothstep(.03,0.,abs(al-g))*step(g,.99)*step(x,e));
    }
    gl_FragColor=vec4(col,clamp(k,0.,1.)*c.a);if(gl_FragColor.a<.004)discard;${TONEMAP_END_GLSL}`;

export const PILLAR_FRAGMENT = `uniform float time;varying vec2 u;varying vec4 a;varying vec4 c;varying float rim;${NOISE_GLSL}
  void main(){float k=0.;vec3 col=c.rgb;
    if(a.x<.5){k=(.5+.3*vn(vec2(u.x*14.,u.y*5.-time*7.)))*smoothstep(0.,.03,u.y)*smoothstep(1.,.5,u.y);k*=.35+.65*rim;col=mix(col,vec3(1.),rim*.55);}   // beam from above
    else if(a.x<1.5){float s=fract(u.x*3.+u.y*1.4-time*2.6);k=smoothstep(.25,.95,s)*smoothstep(1.,.35,u.y)*smoothstep(0.,.1,u.y)*.6;}                 // whirl
    else{float s=vn(vec2(u.x*22.,a.y*2.));k=smoothstep(1.,0.,u.y+(1.-s)*.45)*(.25+.6*s)*(1.-a.y);}                                                    // light that rises
    gl_FragColor=vec4(col,k*c.a);${TONEMAP_END_GLSL}`;

export const PARTICLE_FRAGMENT = `varying vec4 c;varying vec4 m;varying vec2 q;${NOISE_GLSL}
  void main(){float r=length(q),k=0.;vec3 col=c.rgb;float glow=0.;
    if(m.x<.5){float n=vn(q*2.2+m.w*17.)*.45+vn(q*5.+m.w*9.)*.2;k=smoothstep(1.,.25,r+n*.75);col*=.82+.34*smoothstep(-.6,.8,q.y+q.x*-.3+n*.4);}          // dust
    else if(m.x<1.5){k=smoothstep(1.,0.,r);k*=k;glow=.85;col=mix(col,vec3(1.),smoothstep(.45,0.,r)*.7);}                                               // spark
    else if(m.x<2.5){float a=atan(q.x,q.y),s=cos(a*5.)*.24+.62;k=smoothstep(s+.05,s-.05,r);col*=1.05;}                                                 // star
    else if(m.x<3.5){k=step(abs(q.x),.95)*step(abs(q.y),.42);col*=.8+.3*step(0.,q.y);}                                                                // scrap of reed or paper
    else if(m.x<4.5){k=smoothstep(.12,.05,abs(r-.8))*.8+smoothstep(.22,.1,length(q-vec2(-.3,.35)))*.9;}                                              // bubble
    else if(m.x<5.5){k=max(step(abs(q.x),.26)*step(abs(q.y),.85),step(abs(q.y),.26)*step(abs(q.x),.85));}                                            // plus
    else{k=smoothstep(.95,.85,r);col=mix(col*.72,col*1.15,step(.12,abs(q.x))*step(r,.75)+step(.75,r)*.6);}                                           // coin
    k*=c.a;if(k<.004)discard;gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*k,k*(1.-glow));
  }`;

export const DOME_FRAGMENT = `uniform float time;varying vec4 c;varying vec3 n;varying vec3 p;varying vec3 e;
  void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.4),h=smoothstep(.9,1.,sin(p.y*6.-time*3.)*.5+.5);gl_FragColor=vec4(mix(c.rgb,vec3(1.),f*.55),(f*.85+.07+h*.12)*c.a);${TONEMAP_END_GLSL}`;
