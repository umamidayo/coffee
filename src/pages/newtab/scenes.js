'use strict';
// The pictures behind the new tab page, drawn with code instead of shipped as
// images: they fit any window and the moving ones take no downloads.
//
// SC[name](w, h) prepares a scene of that size and returns draw(g, t), which
// paints it at t seconds. Scenes that don't move are drawn once.
(() => {
let seed = 1;
/** Math.random, but the same every time: a scene looks the same in every new tab. */
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const TAU = Math.PI*2,mk=(w,h,f) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1,w);
  c.height = Math.max(1,h);
  f(c.getContext('2d'));
  return c
};
const fillG = (g,x,y,w,h,st) => {
  const q = g.createLinearGradient(0,y,0,y+h);
  st.forEach(([o,c]) => q.addColorStop(o,c));
  g.fillStyle = q;
  g.fillRect(x,y,w,h)
};
const halo = (g,x,y,r,c,a=1) => {
  const q = g.createRadialGradient(x,y,0,x,y,r);
  q.addColorStop(0,c);
  q.addColorStop(1,c.slice(0,7)+'00');
  g.globalAlpha = a;
  g.fillStyle = q;
  g.fillRect(x-r,y-r,r*2,r*2);
  g.globalAlpha = 1
};
const ridge = (g,w,h,b,a,k,o,st) => {
  g.beginPath();
  g.moveTo(0,h);
  for (let x=0;x<=w+6;x+=6) {
    const u = x/w;
    g.lineTo(x,h*(b-a*(.5*Math.sin(u*k+o)+.3*Math.sin(u*k*2.3+o*2)+.12*Math.sin(u*k*6.1+o*3)+.05*Math.sin(u*k*15+o))))
  }
  g.lineTo(w,h);
  const q = g.createLinearGradient(0,h*(b-a),0,h*Math.min(1,b+.22));
  q.addColorStop(0,st[0]);
  q.addColorStop(1,st[1]);
  g.fillStyle = q;
  g.fill()
};
const pine = (g,x,y,z,c) => {
  g.fillStyle = c;
  for (let i=0;i<4;i++) {
    const Y = y-z*i*.21,W=z*(.2-i*.04);
    g.beginPath();
    g.moveTo(x,Y-z*.36);
    g.lineTo(x+W,Y);
    g.lineTo(x-W,Y);
    g.fill()
  }
};
const cloud = (W,H,c) => mk(W,H,g => {
  for (let i=0;i<70;i++) {
    const u = rand(),e=Math.sin(u*Math.PI),r=H*(.1+.2*e*rand()),k=2.2+rand()*1.6;
    g.save();
    g.translate(W*(.17+u*.66),H*(.64-.24*e*rand()));
    g.scale(k,1);
    halo(g,0,0,r,c,.3);
    g.restore()
  }
});
const starSky = (g,w,h,n) => {
  for (let i=0;i<n;i++) {
    g.globalAlpha = .15+rand()*.6;
    g.fillStyle = ['#fff','#cfe0ff','#ffe9cf'][i%3];
    const z = rand()<.06?2:1;
    g.fillRect(rand()*w,rand()*h,z,z)
  }
  g.globalAlpha = 1
};
const SC = {

  aurora(w,h) {
    const stars = Array.from({length:130},() => [rand()*w,rand()*h*.7,rand()*1.300+.4,rand()*6]);
    const bands = [[158,.30,.34,1,0],[172,.40,.28,-.8,2],[275,.22,.30,.6,4]];
    return(g,t) => {
      g.globalCompositeOperation = 'source-over';
      for (const[x,y,z,p]of stars) {
        g.globalAlpha = .35+.45*Math.sin(t*1.200+p);
        if (g.globalAlpha<=0)continue;
        g.fillStyle = '#fff';
        g.fillRect(x,y,z,z)
      }
      g.globalCompositeOperation = 'lighter';
      const st = 7;
      for (const[hue,y0,len,v,o]of bands)for (let x=-st;x<w+st;x+=st) {
        const u = x/w;
        const y = h*(y0+.075*Math.sin(u*5+t*.55*v+o)+.045*Math.sin(u*11-t*.8*v+o*2)+.02*Math.sin(u*23+t*1.300));
        const a = Math.max(0,.5+.5*Math.sin(u*7-t*.7*v+o))*(.62+.38*Math.sin(u*47+t*2.200*v+Math.sin(u*13+t)));
        const L = h*len*(.65+.35*Math.sin(u*9+t*.9+o));
        const q = g.createLinearGradient(0,y-L,0,y+h*.05),hh=hue+26*Math.sin(u*4+t*.35);
        q.addColorStop(0,`hsla(${hh+75},75%,58%,0)`);
        q.addColorStop(.45,`hsla(${hh+38},75%,55%,.20)`);
        q.addColorStop(.88,`hsla(${hh},85%,60%,.55)`);
        q.addColorStop(1,`hsla(${hh},85%,65%,0)`);
        g.globalAlpha = Math.max(0,a);
        g.fillStyle = q;
        g.fillRect(x,y-L,st+1,L+h*.05)
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      for (const[c,b,k]of[['#0b1826',.80,1],['#060d16',.88,2.300]]) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(0,h);
        for (let i=0;i<=40;i++) {
          const u = i/40;
          g.lineTo(u*w,h*(b-.07*Math.abs(Math.sin(u*6.500*k+k))-.03*Math.abs(Math.sin(u*17+k))))
        }
        g.lineTo(w,h);
        g.fill()
      }
    }
  },

  forest(w,h) {
    const R = rand,tree=(x,b,z,c) => ({x,b,z,c,p:R()*6});
    const trees = [];
    for (const[n,b,z,c]of[[20,.80,.34,'#1b3a30'],[14,.88,.44,'#122a22'],[9,.97,.52,'#0a1b15']])for (let i=0;i<n;i++)trees.push(tree((i+.2+R()*.6)/n*w,h*b,h*z*(.7+R()*.5),c));
    const blades = [];
    for (const[n,b,l,c]of[[260,.95,.10,['#1d4030','#24503a']],[240,1.010,.15,['#123024','#1a4030','#0e271d']]])for (let i=0;i<n;i++)blades.push({x:R()*w,b:h*b,l:h*l*(.5+R()*.7),w:2+R()*3,c:c[R()*c.length|0],lean:(R()-.5)*.5,p:R()*1.500,flower:R()<.035});
    const flies = Array.from({length:95},() => ({x:R()*w,y:h*(.38+R()*.58),a:20+R()*70,b:12+R()*45,s:.25+R()*.5,p:R()*9,z:1.100+R()*1.700,f:.6+R()*1.300}));
    const glow = document.createElement('canvas');
    glow.width = glow.height=64;
    const k = glow.getContext('2d'),q=k.createRadialGradient(32,32,0,32,32,32);
    q.addColorStop(0,'#fff8cf');
    q.addColorStop(.12,'#ffe68aee');
    q.addColorStop(.4,'#ffcf5a44');
    q.addColorStop(1,'#ffcf5a00');
    k.fillStyle = q;
    k.fillRect(0,0,64,64);
    const ground = (g,y,c) => {
      g.fillStyle = c;
      g.fillRect(0,y,w,h-y)
    };
    return(g,t) => {
      const wind = (x) => .16*Math.sin(t*1.100-x*.006)+.07*Math.sin(t*2.700-x*.017);
      for (const e of trees) {
        const sw = Math.sin(t*.8+e.p)*e.z*.012;
        g.fillStyle = e.c;
        g.fillRect(e.x-e.z*.015,e.b-e.z*.1,e.z*.03,e.z*.14);
        for (let i=0;i<5;i++) {
          const y = e.b-e.z*(.08+i*.17),W=e.z*(.21-i*.034),dx=sw*(i+1)/2;
          g.beginPath();
          g.moveTo(e.x+dx*1.600,y-e.z*.27);
          g.quadraticCurveTo(e.x+dx+W*.35,y-e.z*.05,e.x+dx+W,y);
          g.quadraticCurveTo(e.x+dx,y+e.z*.03,e.x+dx-W,y);
          g.quadraticCurveTo(e.x+dx-W*.35,y-e.z*.05,e.x+dx*1.600,y-e.z*.27);
          g.fill()
        }
      }
      ground(g,h*.945,'#16342a');
      const draw = (a,b) => {
        for (let i=a;i<b;i++) {
          const e = blades[i],m=(e.lean+wind(e.x)+.04*Math.sin(t*3+e.p*4))*e.l,tx=e.x+m,ty=e.b-e.l;
          g.fillStyle = e.c;
          g.beginPath();
          g.moveTo(e.x-e.w,e.b);
          g.quadraticCurveTo(e.x-e.w*.5+m*.25,e.b-e.l*.6,tx,ty);
          g.quadraticCurveTo(e.x+e.w*.5+m*.25,e.b-e.l*.6,e.x+e.w,e.b);
          g.fill();
          if (e.flower) {
            g.fillStyle = '#e9dcc0';
            g.beginPath();
            g.arc(tx,ty,2.600,0,7);
            g.fill()
          }
        }
      };
      const fly = (a,b) => {
        g.globalCompositeOperation = 'lighter';
        for (let i=a;i<b;i++) {
          const f = flies[i],on=Math.max(0,Math.sin(t*f.f+f.p*3));
          g.globalAlpha = .12+.88*on*on;
          const z = 13*f.z,x=f.x+f.a*Math.sin(t*f.s+f.p),y=f.y+f.b*Math.sin(t*f.s*1.600+f.p*2);
          g.drawImage(glow,x-z,y-z,z*2,z*2)
        }
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over'
      };
      fly(0,40);
      draw(0,260);
      fly(40,70);
      ground(g,h*.998,'#0e271d');
      draw(260,500);
      fly(70,95)
    }
  },

  waves(w,h) {
    const hz = h*.6,clouds=Array.from({length:6},(_,i) => ({c:cloud(w*(.2+rand()*.16)|0,h*.14|0,'#fff6ea'),x:i/6,y:.04+rand()*.3,s:.0022+rand()*.003}));
    const sun = w*.7,sky=mk(w,h,g => {
      fillG(g,0,0,w,hz,[[0,'#5f9fbd'],[.55,'#a9cbcb'],[1,'#ffd9ad']]);
      halo(g,sun,hz-h*.11,h*.5,'#fff1c9',.75);
      g.fillStyle = '#fff8e2';
      g.beginPath();
      g.arc(sun,hz-h*.11,h*.048,0,TAU);
      g.fill();
      g.globalAlpha = .6;
      ridge(g,w,hz,.985,.05,5,1,['#7fa3ad','#a7bcb9']);
      g.globalAlpha = 1;
      fillG(g,0,hz,w,h-hz,[[0,'#8fc0bd'],[.25,'#4f95a1'],[1,'#17495a']])
    });
    const L = Array.from({length:8},(_,i) => {
      const k = i/7;
      return{y:hz+(h-hz)*(.03+.85*k*k*.95),a:h*(.003+.021*k),f:26-17*k,v:(i%2?1:-1)*(.5+.4*k),p:i*1.7,c:`hsl(${190+k*6},${36+k*12}%,${55-k*35}%)`,k}
    });
    const gl = Array.from({length:150},() => ({u:(rand()+rand()-1),v:rand(),p:rand()*9,s:2+rand()*3})),gulls=Array.from({length:5},(_,i) => ({x:rand(),y:.12+rand()*.2,s:.008+rand()*.006,z:h*(.009+rand()*.007),p:i}));
    const at = (e,x,t) => e.y+e.a*(Math.sin(x/w*e.f+t*e.v+e.p)+.45*Math.sin(x/w*e.f*2.3-t*e.v*1.4+e.p));
    return(g,t) => {
      g.drawImage(sky,0,0);
      for (const c of clouds) {
        const x = ((c.x+t*c.s)%1.35-.3)*w;
        g.drawImage(c.c,x,h*c.y)
      }
      g.strokeStyle = '#3a5963';
      g.lineWidth = Math.max(1,h*.0022);
      g.lineCap = 'round';
      for (const b of gulls) {
        const x = ((b.x+t*b.s)%1.1-.05)*w,y=h*b.y+Math.sin(t*.7+b.p)*h*.012,f=Math.sin(t*5+b.p*2)*(Math.sin(t*.6+b.p)>-.2?.6:.12);
        g.beginPath();
        g.moveTo(x-b.z,y-b.z*f);
        g.quadraticCurveTo(x-b.z*.4,y-b.z*.35,x,y);
        g.quadraticCurveTo(x+b.z*.4,y-b.z*.35,x+b.z,y-b.z*f);
        g.stroke()
      }
      L.forEach((e,i) => {
        if (i===3) {
          const bx = ((t*.006+.18)%1.2-.1)*w,by=at(e,bx,t)+h*.004,z=h*.075;
          g.save();
          g.translate(bx,by);
          g.rotate(Math.sin(t*.9)*.06);
          g.fillStyle = '#fff9ee';
          g.beginPath();
          g.moveTo(0,-z*1.15);
          g.quadraticCurveTo(z*.62,-z*.6,z*.5,-z*.2);
          g.lineTo(0,-z*.2);
          g.fill();
          g.fillStyle = '#e58a5e';
          g.beginPath();
          g.moveTo(-z*.06,-z);
          g.quadraticCurveTo(-z*.42,-z*.5,-z*.4,-z*.2);
          g.lineTo(-z*.06,-z*.2);
          g.fill();
          g.fillStyle = '#5b3a2b';
          g.beginPath();
          g.moveTo(-z*.6,-z*.12);
          g.lineTo(z*.66,-z*.12);
          g.quadraticCurveTo(z*.45,z*.14,z*.2,z*.14);
          g.lineTo(-z*.35,z*.14);
          g.fill();
          g.restore()
        }
        g.beginPath();
        g.moveTo(0,h);
        for (let x=0;x<=w+10;x+=10)g.lineTo(x,at(e,x,t));
        g.lineTo(w,h);
        g.globalAlpha = .8;
        g.fillStyle = e.c;
        g.fill();
        g.globalAlpha = 1;
        const foam = (x) => {
          const s = Math.sin(x/w*e.f+t*e.v+e.p),n=Math.sin(x*.031+e.p*5+t*.35)+Math.sin(x*.0117-t*.2+e.p);
          return Math.min(1,Math.max(0,-s-.3)*2)*Math.min(1,Math.max(0,n-.2)*1.3)
        };
        g.fillStyle = '#f2fbf6';
        g.globalAlpha = .3+.35*e.k;
        g.beginPath();
        let run = [];
        for (let x=-12;x<=w+12;x+=4) {
          const a = foam(x);
          if (a>0)run.push([x,at(e,x,t),a*(1+5*e.k)]);
          if ((a<=0||x>w+8)&&run.length) {
            run.forEach(([X,Y],i) => i?g.lineTo(X,Y):g.moveTo(X,Y));
            for (let i=run.length-1;i>=0;i--)g.lineTo(run[i][0],run[i][1]+run[i][2]);
            g.closePath();
            run = []
          }
        }
        g.fill();
        g.globalAlpha = 1
      });
      g.fillStyle = '#fff4d2';
      for (const q of gl) {
        const a = Math.sin(t*q.s+q.p);
        if (a<.2)continue;
        g.globalAlpha = a*.75*(1-q.v*.6);
        const y = hz+(h-hz)*q.v*q.v*.9,x=sun+q.u*w*(.05+.16*q.v);
        g.fillRect(x,y,4+9*q.v,1+2*q.v)
      }
      g.globalAlpha = 1
    }
  },

  stars(w,h) {
    const hz = h*.77,R=rand,sky=mk(w,h,g => {
      fillG(g,0,0,w,hz,[[0,'#070b20'],[.5,'#1a2048'],[.85,'#4a3a68'],[1,'#8a5a72']]);
      g.save();
      g.translate(w*.5,hz*.42);
      g.rotate(-.42);
      g.globalCompositeOperation = 'lighter';
      for (let i=0;i<150;i++) {
        const x = (R()-.5)*w*1.3,y=(R()+R()+R()-1.5)*h*.15;
        halo(g,x,y,h*(.04+R()*.1),['#5a63b0','#8a5aa0','#3f6fa8','#c98a7a'][i%4],.075)
      }
      g.globalCompositeOperation = 'source-over';
      for (let i=0;i<1300;i++) {
        g.globalAlpha = R()*.75;
        g.fillStyle = '#e8ecff';
        const z = R()<.05?1.6:.9;
        g.fillRect((R()-.5)*w*1.3,(R()+R()+R()-1.5)*h*.2,z,z)
      }
      g.restore();
      starSky(g,w,hz,700)
    });
    const land = mk(w,h,g => {
      g.translate(0,hz-h);
      ridge(g,w,h,.95,.09,7,2,['#2b2a52','#4b3c62']);
      ridge(g,w,h,.985,.06,9,5,['#14142e','#1d1a38']);
      for (let x=0;x<w;x+=h*.016+R()*h*.02)if (Math.sin(x/w*9+1)>-.3)pine(g,x,h*1.002,h*(.03+R()*.05),'#0b0c1e')
    });
    const tw = Array.from({length:150},() => ({x:R()*w,y:R()*hz*.85,z:.8+R()*1.6,p:R()*9,s:.8+R()*2.6,c:['#ffffff','#cfe0ff','#ffe2bd'][R()*3|0]}));
    const refl = mk(w,h,g => {
      g.translate(0,hz*2);
      g.scale(1,-1);
      g.drawImage(sky,0,0);
      g.drawImage(land,0,0)
    });
    const shoot = (g,t,n,per) => {
      const c = Math.floor((t+n*3.1)/per),k=((t+n*3.1)%per)/1.1;
      if (k>1)return;
      const r = (q) => {
        const v = Math.sin(c*91.7+n*37+q*53)*9973;
        return v-Math.floor(v)
      },x=w*(.25+r(1)*.7)-k*w*.26,y=hz*(.06+r(2)*.35)+k*h*.14,q=g.createLinearGradient(x,y,x+w*.09,y-h*.048);
      q.addColorStop(0,'#fff');
      q.addColorStop(1,'#fff0');
      g.globalAlpha = Math.sin(k*Math.PI);
      g.strokeStyle = q;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x,y);
      g.lineTo(x+w*.09,y-h*.048);
      g.stroke();
      halo(g,x,y,9,'#ffffff',Math.sin(k*Math.PI));
      g.globalAlpha = 1
    };
    return(g,t) => {
      g.drawImage(sky,0,0);
      for (const s of tw) {
        const a = .5+.5*Math.sin(t*s.s+s.p);
        halo(g,s.x,s.y,s.z*(2+2.2*a),s.c,.1+.4*a);
        g.globalAlpha = .3+.7*a;
        g.fillStyle = s.c;
        g.fillRect(s.x-s.z*.5,s.y-s.z*.5,s.z,s.z);
        g.globalAlpha = 1
      }
      shoot(g,t,0,7);
      shoot(g,t,1,11);
      g.drawImage(land,0,0);
      for (let y=hz;y<h;y+=3) {
        const k = (y-hz)/(h-hz),d=Math.sin(y*.19-t*1.7)*(1+9*k)+Math.sin(y*.07+t*.9)*5*k;
        g.drawImage(refl,0,y,w,3,d-12,y,w+24,3)
      }
      fillG(g,0,hz,w,h-hz,[[0,'#0a0d2433'],[1,'#070a1ccc']]);
      g.fillStyle = '#ffe2c8';
      for (let i=0;i<34;i++) {
        const a = Math.sin(t*(1+i%5*.3)+i*2.1);
        if (a>0) {
          g.globalAlpha = a*.28;
          const y = hz+(h-hz)*((i*.618)%1);
          g.fillRect((i*.377%1)*w,y,w*(.01+.02*((y-hz)/(h-hz))),1.3)
        }
      }
      g.globalAlpha = 1
    }
  },

  rain(w,h) {
    const R = rand,cols=['#ffb066','#ffcf8a','#ff7d5c','#7fb6e8','#f0a0c0'];
    const sharp = mk(w,h,g => {
      fillG(g,0,0,w,h,[[0,'#121a30'],[.55,'#2b2f4c'],[.8,'#5a4256'],[1,'#241f30']]);
      for (let l=0;l<2;l++)for (let x=-20;x<w;) {
        const bw = w*(.035+R()*.05),bh=h*(.24+R()*.34)*(l?.75:1.1);
        g.fillStyle = l?'#12152a':'#222846';
        g.fillRect(x,h*.86-bh,bw,bh);
        const s = Math.max(7,w*.0085);
        for (let a=x+s*.6;a<x+bw-s*.7;a+=s)for (let b=h*.86-bh+s;b<h*.84;b+=s*1.35)if (R()<.34) {
          g.globalAlpha = .5+R()*.5;
          g.fillStyle = ['#ffd08a','#ffb768','#ffe6bd','#9fc6ee'][R()*4|0];
          g.fillRect(a,b,s*.48,s*.62)
        }
        g.globalAlpha = 1;
        x+=bw+w*.004
      }
      fillG(g,0,h*.86,w,h*.14,[[0,'#3c3040'],[1,'#171522']])
    });
    const blur = mk(w,h,g => {
      g.filter = `blur(${Math.round(h*.011)}px) saturate(1.25)`;
      g.drawImage(sharp,-h*.03,-h*.03,w+h*.06,h+h*.06);
      g.filter = 'none';
      g.globalCompositeOperation = 'lighter';
      for (let i=0;i<46;i++) {
        const x = R()*w,y=h*(.5+R()*.34),r=h*(.012+R()*.03);
        g.globalAlpha = .1+R()*.22;
        g.fillStyle = cols[R()*5|0];
        g.beginPath();
        g.arc(x,y,r,0,TAU);
        g.fill()
      }
      g.globalAlpha = 1
    });
    const flip = mk(w/4|0,h/4|0,g => {
      g.translate(0,h/4);
      g.scale(1,-1);
      g.drawImage(sharp,0,0,w/4,h/4)
    });
    const drop = (g,x,y,r,k=1.15) => {
      g.save();
      g.beginPath();
      g.ellipse(x,y,r,r*k,0,0,TAU);
      g.clip();
      const s = r*5;
      g.globalAlpha = .9;
      g.drawImage(flip,Math.max(0,Math.min(w/4-s,x/4-s/2)),Math.max(0,Math.min(h/4-s,(h-y)/4-s*.2)),s,s,x-r,y-r*k,r*2,r*2*k);
      g.globalAlpha = 1;
      const q = g.createRadialGradient(x,y-r*.2,r*.3,x,y,r*1.15);
      q.addColorStop(0,'#0a0c1800');
      q.addColorStop(.7,'#0a0c1818');
      q.addColorStop(1,'#0a0c1880');
      g.fillStyle = q;
      g.fillRect(x-r,y-r*k,r*2,r*2*k);
      g.globalCompositeOperation = 'lighter';
      const b = g.createLinearGradient(0,y-r*k,0,y+r*k);
      b.addColorStop(0,'#1c2438');
      b.addColorStop(.55,'#283350');
      b.addColorStop(1,'#8a86a0');
      g.fillStyle = b;
      g.globalAlpha = .75;
      g.fillRect(x-r,y-r*k,r*2,r*2*k);
      g.restore();
      g.globalAlpha = .8;
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(x-r*.32,y-r*.45,r*.2,r*.13,-.6,0,TAU);
      g.fill();
      g.globalAlpha = 1
    };
    const beads = mk(w,h,g => {
      g.fillStyle = '#dfe9ff';
      for (let i=0;i<w*h/1500;i++) {
        g.globalAlpha = .08+R()*.16;
        g.beginPath();
        g.arc(R()*w,R()*h,.5+R()*1.1,0,TAU);
        g.fill()
      }
      g.globalAlpha = 1;
      for (let i=0;i<w*h/7500;i++)drop(g,R()*w,R()*h,1.8+R()*R()*7)
    });
    const runs = Array.from({length:Math.max(10,w/75|0)},() => ({x:R()*w,r:4+R()*5,d:9+R()*13,o:R()*30,p:R()*9})),cars=Array.from({length:9},(_,i) => ({o:R(),s:(i%2?-1:1)*(.018+R()*.025),y:.885+(i%2)*.03+R()*.015,c:i%2?'#ff5a4a':'#ffe3b0'}));
    const yAt = (q,k) => {
      const n = k*5,f=n-Math.floor(n);
      return(Math.floor(n)+(f<.45?f*.25:.1125+(f-.45)/.55*.8875))/5*1.2-.08
    };
    return(g,t) => {
      g.drawImage(blur,0,0);
      g.globalCompositeOperation = 'lighter';
      for (const c of cars) {
        const x = (((c.o+t*c.s)%1.2+1.2)%1.2-.1)*w,y=h*c.y;
        for (const d of[0,h*.034]) {
          halo(g,x+d,y,h*.03,c.c,.65);
          halo(g,x+d,y+h*.05,h*.045,c.c,.2)
        }
      }
      g.globalCompositeOperation = 'source-over';
      g.drawImage(beads,0,0);
      for (const q of runs) {
        const k = ((t+q.o)%q.d)/q.d,y=yAt(q,k)*h,wob=(v) => q.x+Math.sin(v*.018+q.p)*5,n=40,len=h*.3;
        const gr = g.createLinearGradient(0,y-len,0,y);
        gr.addColorStop(0,'#d5e4ff00');
        gr.addColorStop(1,'#d5e4ff3a');
        g.fillStyle = gr;
        g.beginPath();
        for (let i=0;i<=n;i++) {
          const v = y-len*i/n;
          g.lineTo(wob(v)-q.r*.72*(1-i/n),v)
        }
        for (let i=n;i>=0;i--) {
          const v = y-len*i/n;
          g.lineTo(wob(v)+q.r*.72*(1-i/n),v)
        }
        g.fill();
        for (let i=1;i<4;i++) {
          const v = y-len*(i*.27+.06*Math.sin(q.p*i*7));
          drop(g,wob(v),v,q.r*(.42-.08*i))
        }
        drop(g,wob(y),y,q.r,1.35)
      }
    }
  },

  hills(w,h) {
    return(g) => {
      fillG(g,0,0,w,h,[[0,'#4b3a68'],[.28,'#a8566a'],[.48,'#f09a68'],[.62,'#ffd79a'],[1,'#ffd79a']]);
      const x = w*.68,y=h*.5;
      halo(g,x,y,h*.6,'#ffe9b0',.75);
      g.fillStyle = '#fff3cf';
      g.beginPath();
      g.arc(x,y,h*.058,0,TAU);
      g.fill();
      for (let i=0;i<7;i++)g.globalAlpha=.55,g.drawImage(cloud(w*.34|0,h*.07|0,i%2?'#ffc49a':'#e58a7c'),w*(i*.16-.08),h*(.1+((i*.37)%1)*.28));
      g.globalAlpha = 1;
      [[.60,.07,6,1,'#d98a72','#f3b98c'],[.67,.09,5,2.4,'#b3626a','#dc947c'],[.75,.1,4.2,4,'#80455f','#b36c6e'],[.85,.1,3.5,5.6,'#52304d','#7d4a5e']].forEach(([b,a,k,o,c,d]) => ridge(g,w,h,b,a,k,o,[c,d]));
      const R = rand;
      for (let i=0;i<60;i++) {
        const u = R();
        pine(g,u*w,h*(.955-.06*Math.sin(u*3+5.2)),h*(.05+R()*.07),'#33203a')
      }
      ridge(g,w,h,.96,.06,3,5.2,['#2c1b33','#1d1226']);
      g.strokeStyle = '#5a3550';
      g.lineWidth = h*.0028;
      for (let i=0;i<7;i++) {
        const a = w*(.42+i*.022+(i%2)*.01),b=h*(.27+Math.abs(i-3)*.014),z=h*.011;
        g.beginPath();
        g.moveTo(a-z,b-z*.5);
        g.quadraticCurveTo(a-z*.3,b-z*.5,a,b);
        g.quadraticCurveTo(a+z*.3,b-z*.5,a+z,b-z*.5);
        g.stroke()
      }
    }
  },

  sea(w,h) {
    return(g) => {
      const hz = h*.6,x=w*.66;
      fillG(g,0,0,w,hz,[[0,'#7fb3cf'],[.6,'#cfdcd2'],[1,'#ffe0b8']]);
      halo(g,x,hz-h*.07,h*.5,'#fff2cf',.85);
      g.fillStyle = '#fffaea';
      g.beginPath();
      g.arc(x,hz-h*.07,h*.042,0,TAU);
      g.fill();
      for (let i=0;i<6;i++)g.globalAlpha=.7,g.drawImage(cloud(w*.3|0,h*.1|0,'#fffaf0'),w*(i*.2-.1),h*(.06+((i*.43)%1)*.28));
      g.globalAlpha = 1;
      g.save();
      g.beginPath();
      g.rect(0,0,w,hz);
      g.clip();
      ridge(g,w,hz,1,.09,6,2,['#8fb0b8','#c3cdc6']);
      g.restore();
      fillG(g,0,hz,w,h-hz,[[0,'#c9d9c6'],[.12,'#7fb2b4'],[.5,'#3f8493'],[1,'#1c5063']]);
      const R = rand;
      for (let i=0;i<900;i++) {
        const v = R(),y=hz+(h-hz)*v*v,n=Math.abs(R()+R()-1);
        const near = R()<.45;
        g.globalAlpha = near?.35+R()*.4:.12+R()*.1;
        g.fillStyle = near?'#fff3cf':(i%2?'#dff0ea':'#164556');
        g.fillRect(near?x+(R()<.5?-1:1)*n*w*(.04+.12*v):R()*w,y,(4+26*v)*(.4+R()),1+1.8*v)
      }
      g.globalAlpha = 1;
      const L = w*.17,T=h*.5,gy=(u) => {
        const t = u/.24;
        return T+h*((1-t)*(1-t)*-.02+2*t*(1-t)*-.05+t*t*.01)
      };
      const tw = h*.03,b=gy(.17)+h*.012,t=b-h*.28;
      g.fillStyle = '#fff8ea';
      g.beginPath();
      g.moveTo(L-tw*.62,t);
      g.lineTo(L+tw*.62,t);
      g.lineTo(L+tw,b);
      g.lineTo(L-tw,b);
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = '#c9563f';
      for (const s of[.12,.45,.78])g.fillRect(L-tw,t+(b-t)*s,tw*2,(b-t)*.16);
      const sh = g.createLinearGradient(L-tw,0,L+tw,0);
      sh.addColorStop(0,'#0000004d');
      sh.addColorStop(.6,'#0000');
      g.fillStyle = sh;
      g.fillRect(L-tw,t,tw*2,b-t);
      g.restore();
      g.fillStyle = '#3a2c28';
      g.fillRect(L-tw*.85,t-h*.006,tw*1.7,h*.009);
      g.fillStyle = '#ffe9a8';
      g.fillRect(L-tw*.42,t-h*.038,tw*.84,h*.032);
      g.fillStyle = '#a8402f';
      g.beginPath();
      g.moveTo(L-tw*.65,t-h*.038);
      g.quadraticCurveTo(L,t-h*.085,L+tw*.65,t-h*.038);
      g.fill();
      halo(g,L,t-h*.022,h*.07,'#fff0b8',.8);
      const cot = (u) => {
        const W = h*.085,H=u*w-W/2,top=Math.min(gy(u-W/2/w),gy(u+W/2/w)),y=top-h*.042;
        g.fillStyle = '#8a5a48';
        g.fillRect(H+W*.7,y-h*.045,h*.011,h*.04);
        g.fillStyle = '#f1e6d6';
        g.fillRect(H,y,W,h*.075);
        g.fillStyle = '#00000018';
        g.fillRect(H,y,W*.28,h*.075);
        g.fillStyle = '#8f4434';
        g.beginPath();
        g.moveTo(H-h*.009,y+h*.003);
        g.lineTo(H+h*.014,y-h*.034);
        g.lineTo(H+W-h*.014,y-h*.034);
        g.lineTo(H+W+h*.009,y+h*.003);
        g.fill();
        g.fillStyle = '#4a5f6a';
        g.fillRect(H+W*.14,y+h*.012,h*.013,h*.014);
        g.fillRect(H+W*.72,y+h*.012,h*.013,h*.014);
        g.fillStyle = '#7a4a38';
        g.fillRect(H+W*.43,y+h*.011,h*.014,h*.06)
      };
      cot(.085);
      g.fillStyle = '#5d6b4f';
      g.beginPath();
      g.moveTo(0,T-h*.02);
      g.quadraticCurveTo(w*.12,T-h*.05,w*.24,T+h*.01);
      g.quadraticCurveTo(w*.29,T+h*.06,w*.3,h*.7);
      g.lineTo(w*.36,h*.8);
      g.lineTo(0,h);
      g.fill();
      const q = g.createLinearGradient(0,T,w*.1,h*.85);
      q.addColorStop(0,'#8a7460');
      q.addColorStop(1,'#3d3733');
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0,T+h*.05);
      g.quadraticCurveTo(w*.14,T,w*.25,T+h*.05);
      g.lineTo(w*.295,h*.7);
      g.lineTo(w*.35,h*.79);
      g.quadraticCurveTo(w*.2,h*.86,w*.13,h);
      g.lineTo(0,h);
      g.fill();
      g.strokeStyle = '#2c282633';
      g.lineWidth = 2;
      for (let i=0;i<40;i++) {
        const a = R()*w*.26,b=T+h*(.07+R()*.25);
        g.beginPath();
        g.moveTo(a,b);
        g.lineTo(a+w*.012,b+h*.05);
        g.stroke()
      }
      g.strokeStyle = '#6f7d5c';
      g.lineWidth = 1.5;
      for (let i=0;i<90;i++) {
        const u = .002+R()*.225,y=gy(u);
        g.beginPath();
        g.moveTo(u*w,y+h*.004);
        g.lineTo(u*w+(R()-.5)*4,y-h*(.003+R()*.006));
        g.stroke()
      }
    }
  },

  night(w,h) {
    return(g) => {
      const R = rand;
      fillG(g,0,0,w,h,[[0,'#080e24'],[.45,'#1b2750'],[.75,'#4a4a7c'],[1,'#4a4a7c']]);
      starSky(g,w,h*.6,900);
      const x = w*.72,y=h*.22,r=h*.062;
      halo(g,x,y,h*.45,'#cfd9ff',.4);
      halo(g,x,y,h*.14,'#fff8e0',.6);
      g.fillStyle = '#fbf3da';
      g.beginPath();
      g.arc(x,y,r,0,TAU);
      g.fill();
      g.fillStyle = '#d9cfb4';
      for (const[a,b,z]of[[-.3,-.2,.2],[.25,.1,.27],[-.1,.45,.16],[.35,-.4,.12]]) {
        g.globalAlpha = .55;
        g.beginPath();
        g.arc(x+a*r,y+b*r,z*r,0,TAU);
        g.fill()
      }
      for (let i=0;i<4;i++)g.globalAlpha=.16,g.drawImage(cloud(w*.4|0,h*.08|0,'#aab6e8'),w*(i*.28-.1),h*(.18+((i*.37)%1)*.2));
      g.globalAlpha = 1;
      [[.64,.1,6,1,'#3a4272','#59608f'],[.73,.1,4.6,3,'#262d58','#434b7c'],[.82,.08,3.7,5,'#171c3d','#2b325c']].forEach(([b,a,k,o,c,d]) => ridge(g,w,h,b,a,k,o,[c,d]));
      for (let i=0;i<55;i++)pine(g,R()*w,h*(.9+R()*.04),h*(.06+R()*.09),'#0d1129');
      const H = w*.2,z=h*.05,hy=(x) => {
        const u = x/w*3;
        return h*(.94-.04*(.5*Math.sin(u+1)+.3*Math.sin(u*2.3+2)+.12*Math.sin(u*6.1+3)+.05*Math.sin(u*15+1)))
      },b=Math.min(...[0,.4,.8,1.2,1.5].map(q => hy(H+z*q)));
      halo(g,H+z*.6,b-z*.4,h*.16,'#ffb85c',.4);
      g.fillStyle = '#1c1620';
      g.fillRect(H,b-z*.8,z*1.5,z*1.3);
      g.fillStyle = '#0b0a14';
      g.beginPath();
      g.moveTo(H-z*.2,b-z*.75);
      g.lineTo(H+z*.75,b-z*1.5);
      g.lineTo(H+z*1.7,b-z*.75);
      g.fill();
      g.fillRect(H+z*1.1,b-z*1.65,z*.2,z*.6);
      g.fillStyle = '#ffcf7a';
      g.fillRect(H+z*.25,b-z*.55,z*.32,z*.32);
      g.fillRect(H+z*.9,b-z*.55,z*.32,z*.32);
      for (let i=0;i<6;i++)halo(g,H+z*(1.2+Math.sin(i)*.15+i*.09),b-z*(1.9+i*.42),z*(.2+i*.07),'#c9d0f0',.16);
      ridge(g,w,h,.94,.04,3,1,['#0e132d','#080b1c']);
      g.save();
      g.beginPath();
      g.moveTo(0,h);
      for (let x=0;x<=w;x+=6)g.lineTo(x,hy(x));
      g.lineTo(w,h);
      g.clip();
      g.translate(H+z*.75,b);
      g.scale(2.4,1);
      halo(g,0,0,z*.75,'#ffc070',.3);
      g.restore();
      for (let i=0;i<5;i++) {
        const x = H+z*[-1.1,-.55,2.1,2.6,3.2][i];
        pine(g,x,hy(x)+z*.08,z*[1.6,1.1,1.3,1.9,1.2][i],'#0a0e22')
      }
    }
  }
};

const MOVING = new Set(['waves', 'stars', 'rain', 'aurora', 'forest']);
const MOST = { aurora: 0.9e6 }; // pixels a moving scene draws at most: it's scaled up from there
// The sky behind the two scenes that only draw what's in front of it.
const SKY = {
  aurora: 'radial-gradient(70% 45% at 45% 30%, #3fae8a88, transparent 75%), linear-gradient(#07101f, #12283a)',
  forest: 'radial-gradient(70% 60% at 50% 60%, #3f6a4a, transparent 75%), linear-gradient(#10241f, #0c1814)',
};

/** Show a scene in `canvas`; `move` false holds it still. Returns stop(). */
function show(canvas, name, move) {
  const g = canvas.getContext('2d');
  const moving = MOVING.has(name);
  let draw = null;
  let time = 20; // past the start, so nothing is seen entering all at once
  let last = 0;
  let raf = 0;
  canvas.style.background = SKY[name] || '';
  const fit = () => {
    const w = innerWidth;
    const h = innerHeight;
    const z = moving ? Math.min(1, Math.sqrt((MOST[name] || 2.3e6) / (w * h))) : Math.min(2, devicePixelRatio);
    canvas.width = Math.round(w * z);
    canvas.height = Math.round(h * z);
    seed = 7;
    if (moving) { draw = SC[name](canvas.width, canvas.height); return; }
    const still = SC[name](w, h);
    draw = () => { g.setTransform(z, 0, 0, z, 0, 0); still(g, 0); };
  };
  const frame = (now) => {
    raf = 0;
    if (!innerWidth || !innerHeight) return;
    // Thirty pictures a second are plenty. The browser runs none while the tab is hidden.
    if (!draw || now - last > 31) {
      if (draw) time += Math.min(0.1, (now - last) / 1000);
      else fit();
      last = now;
      if (moving) g.clearRect(0, 0, canvas.width, canvas.height);
      draw(g, time);
    }
    if (moving && move) next();
  };
  const next = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const resized = () => { draw = null; next(); };
  addEventListener('resize', resized);
  next();
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', resized); };
}

const thumbs = {};
/** A small picture of a scene, for choosing it. */
function thumb(name) {
  if (thumbs[name]) return thumbs[name];
  const big = mk(960, 540, (g) => {
    fillG(g, 0, 0, 960, 540, name === 'aurora' ? [[0, '#07101f'], [1, '#12283a']] : [[0, '#10241f'], [0.6, '#2f5540'], [1, '#0c1814']]);
    seed = 7;
    SC[name](960, 540)(g, 23);
  });
  return thumbs[name] = mk(192, 108, (g) => { g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, 192, 108); }).toDataURL('image/jpeg', 0.85);
}

window.Scenes = { show, thumb };
})();
