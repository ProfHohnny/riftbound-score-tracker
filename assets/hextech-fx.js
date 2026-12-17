/* Efeitos e som da máquina hextech.
   Sensação inspirada no LoL, arquivos autorais: nenhum asset da Riot.
   Imagens decorativas geradas + física/som sintetizado em código. */
window.HexFX = (() => {
  "use strict";
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const lerp = (a,b,t) => a+(b-a)*t;
  const easeOutExpo = t => t>=1 ? 1 : 1-Math.pow(2,-10*t);
  const easeInQuart = t => t*t*t*t;
  const easeOutCubic = t => 1-Math.pow(1-t,3);
  const easeInOutCubic = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
  const easeOutQuint = t => 1-Math.pow(1-t,5);
  const easeInOutSine = t => -(Math.cos(Math.PI*t)-1)/2;
  const spring = (x=0,k=170,c=16) => ({x,v:0,alvo:x,k,c,
    passo(dt){ const f=-this.k*(this.x-this.alvo)-this.c*this.v; this.v+=f*dt; this.x+=this.v*dt; },
    impulso(v){ this.v+=v; }});

  let arena=null, fx=null, ctx=null, vinheta=null, flash=null, finalPanel=null;
  let soundOn=()=>true;
  let players=[], states=[], chips=[];
  let particulas=[], ondas=[], tweens=[], timeouts=new Set();
  let trauma=0, escalaTempo=1, hitStop=0, relogio=0, tempoReal=0, cameraScale=1;
  let finalActive=false, finalToken=0, proxBrasa=0;
  const MAXP=460;
  const chipStates=new Map();
  const panel={op:spring(0,90,18),esc:spring(.94,130,16)};

  /* ================= áudio sintetizado ================= */
  const AudioFX=(() => {
    let ac=null,master=null;
    function garante(){
      if(!soundOn()) return false;
      if(!ac){
        try{
          ac=new (window.AudioContext||window.webkitAudioContext)();
          const comp=ac.createDynamicsCompressor();
          comp.threshold.value=-14; comp.ratio.value=8;
          master=ac.createGain(); master.gain.value=.5;
          master.connect(comp); comp.connect(ac.destination);
        }catch(e){ return false; }
      }
      if(ac.state==="suspended") ac.resume();
      return true;
    }
    function ruido(dur){
      const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate), d=b.getChannelData(0);
      for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      const s=ac.createBufferSource(); s.buffer=b; return s;
    }
    function tom({tipo="sine",de=440,ate=null,dur=.2,vol=.3,quando=0,filtro=null}){
      if(!ac) return;
      const t0=ac.currentTime+quando,o=ac.createOscillator(),g=ac.createGain();
      o.type=tipo;o.frequency.setValueAtTime(de,t0);
      if(ate) o.frequency.exponentialRampToValueAtTime(Math.max(ate,1),t0+dur);
      g.gain.setValueAtTime(0,t0);
      g.gain.linearRampToValueAtTime(vol,t0+.008);
      g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
      let saida=g;
      if(filtro){const f=ac.createBiquadFilter();f.type=filtro.tipo;f.frequency.value=filtro.freq;g.connect(f);saida=f;}
      o.connect(g);saida.connect(master);o.start(t0);o.stop(t0+dur+.05);
    }
    function sopro({dur=.3,vol=.3,quando=0,tipo="bandpass",freq=800,q=1,varreAte=null}){
      if(!ac) return;
      const t0=ac.currentTime+quando,s=ruido(dur),f=ac.createBiquadFilter(),g=ac.createGain();
      f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(freq,t0);
      if(varreAte) f.frequency.exponentialRampToValueAtTime(varreAte,t0+dur);
      g.gain.setValueAtTime(0,t0);
      g.gain.linearRampToValueAtTime(vol,t0+.01);
      g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
      s.connect(f);f.connect(g);g.connect(master);s.start(t0);
    }
    const base=523.25;
    return {
      garante,
      teste(){ if(garante()) tom({tipo:"triangle",de:659,dur:.28,vol:.16}); },
      chip(tipo){
        if(!garante()) return;
        if(tipo==="conquistar"){ tom({de:196,dur:.22,vol:.22}); tom({tipo:"triangle",de:392,dur:.18,vol:.12}); }
        else if(tipo==="manter"){ tom({tipo:"sine",de:880,dur:.3,vol:.14}); tom({tipo:"sine",de:1320,dur:.24,vol:.07}); }
        else { [1047,1319,1568].forEach((f,i)=>tom({tipo:"triangle",de:f,dur:.16,vol:.1,quando:i*.05})); }
      },
      tick(n=0){ if(garante()) tom({tipo:"triangle",de:660+(n%4)*60,dur:.12,vol:.05}); },
      primeiro(){ if(garante()) tom({de:1047,dur:.45,vol:.13}); },
      tirar(){ if(garante()) tom({tipo:"triangle",de:220,ate:146,dur:.25,vol:.12}); },
      pontua(tipo,pontos){
        if(!garante()) return;
        const sobe=Math.pow(2,Math.min(pontos,12)/12);
        if(tipo==="manter"){
          tom({tipo:"sine",de:131,ate:98,dur:.4,vol:.5});
          tom({tipo:"triangle",de:392*sobe,dur:.42,vol:.2,quando:.02});
          tom({tipo:"triangle",de:587*sobe,dur:.4,vol:.12,quando:.05});
        }else if(tipo==="efeito"){
          [1046,1568,2093,2637].forEach((f,i)=>tom({de:f*sobe,dur:.5,vol:.13,quando:i*.055}));
          sopro({dur:.4,vol:.1,tipo:"highpass",freq:5000});
        }else{
          tom({tipo:"triangle",de:147,ate:73,dur:.3,vol:.55});
          sopro({dur:.22,vol:.3,freq:1100,q:.8});
          tom({de:base*2*sobe,dur:.34,vol:.16,quando:.03});
          tom({de:base*3*sobe,dur:.3,vol:.08,quando:.06});
        }
      },
      matchPoint(){
        if(!garante()) return;
        [0,.16,.32].forEach(q=>tom({de:1568,dur:.3,vol:.14,quando:q}));
        tom({tipo:"triangle",de:784,dur:.7,vol:.16});
      },
      carga(){
        if(!garante()) return;
        tom({tipo:"sawtooth",de:70,ate:720,dur:.78,vol:.16,filtro:{tipo:"lowpass",freq:1400}});
        tom({de:140,ate:1440,dur:.78,vol:.1});
        sopro({dur:.78,vol:.14,freq:300,varreAte:3400,q:2});
        for(let i=0;i<7;i++) sopro({dur:.05,vol:.16,quando:.12+i*.1+Math.random()*.05,freq:2600+Math.random()*1800,q:3});
      },
      explosao(){
        if(!garante()) return;
        tom({de:130,ate:32,dur:1.1,vol:.95});
        tom({tipo:"triangle",de:196,ate:49,dur:.8,vol:.55});
        sopro({dur:.55,vol:.6,freq:750,q:.6});
        sopro({dur:1.5,vol:.32,tipo:"lowpass",freq:900,varreAte:140});
        for(let i=0;i<14;i++){
          const f=1900*Math.pow(2,Math.random()*1.6);
          tom({de:f,dur:.35+Math.random()*.4,vol:.05+Math.random()*.07,quando:.03+Math.random()*.55});
        }
      },
      vitoria(){
        if(!garante()) return;
        [130.8,196,261.6,329.6,392].forEach(f=>{
          tom({tipo:"triangle",de:f,dur:4.6,vol:.07,filtro:{tipo:"lowpass",freq:1500}});
          tom({tipo:"sine",de:f*2,dur:4.2,vol:.025,quando:.05});
        });
        [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
          tom({tipo:"sawtooth",de:f,dur:2.6,vol:.075,quando:.25+i*.34,filtro:{tipo:"lowpass",freq:2100}});
          tom({tipo:"sawtooth",de:f*1.003,dur:2.6,vol:.05,quando:.25+i*.34,filtro:{tipo:"lowpass",freq:2100}});
        });
        tom({de:261.6,dur:3.4,vol:.16,quando:.2});
        sopro({dur:2.4,vol:.045,tipo:"highpass",freq:6500,quando:.3});
        tom({de:2093,dur:2.2,vol:.035,quando:1.35});
      },
      derrota(){
        if(!garante()) return;
        [196,164.8,130.8].forEach((f,i)=>{
          tom({tipo:"triangle",de:f,dur:2.8,vol:.13,quando:i*.55,filtro:{tipo:"lowpass",freq:850}});
          tom({tipo:"sine",de:f/2,dur:3.2,vol:.1,quando:i*.55});
        });
        sopro({dur:2.6,vol:.05,tipo:"lowpass",freq:500,varreAte:120});
      }
    };
  })();

  /* ================= estado visual ================= */
  function novoEstado(){
    return {
      els:null,numEsc:spring(1,210,13),numY:spring(0,190,15),nucEsc:spring(1,150,12),
      brilho:spring(0,120,14),placaY:spring(0,140,15),veuOp:spring(0,26,10),cinza:spring(0,30,11),
      pips:[],anguloRunas:Math.random()*360,velRunas:14,fase:Math.random()*10,
      match:false,mpOp:0,morto:false,venceu:false,finalAtivo:false,carregando:false,
      raiosOp:0,raiosEsc:1.25
    };
  }
  function estado(i){ if(!states[i]) states[i]=novoEstado(); return states[i]; }
  const GLIFOS=["ᚱ","ᚨ","ᛁ","ᛞ","ᚦ","ᛟ","ᚾ","ᛊ"];
  function montaRunas(svg){
    if(!svg || svg.childNodes.length) return;
    GLIFOS.forEach((g,i)=>{
      const a=i/GLIFOS.length*Math.PI*2;
      const t=document.createElementNS("http://www.w3.org/2000/svg","text");
      t.setAttribute("x",50+Math.cos(a)*46);t.setAttribute("y",52+Math.sin(a)*46);
      t.textContent=g;svg.appendChild(t);
    });
  }
  function bind(lista,placares,meta){
    players=lista;chips=[];
    lista.forEach((els,i)=>{
      const st=estado(i);st.els=els;montaRunas(els.anel);
      while(st.pips.length<meta) st.pips.push({esc:spring(1,240,13),rot:spring(0,180,12)});
      st.pips=st.pips.slice(0,meta);
      st.match=placares[i]===meta-1 && !finalActive;
      (els.chips||[]).forEach(ch=>{
        if(chips.some(c=>c.el===ch.el)) return;
        if(!chipStates.has(ch.tipo)) chipStates.set(ch.tipo,{esc:spring(1,260,15),brilho:spring(0,90,14)});
        chips.push({el:ch.el,tipo:ch.tipo,...chipStates.get(ch.tipo)});
      });
    });
  }
  function centroDe(el){
    if(!el) return {x:innerWidth/2,y:innerHeight/2,raio:60};
    const r=el.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,raio:Math.max(24,r.width/2)};
  }
  const CORES=["#dff4ff","#8fd8ff","#2ea8ff","#0b5fd6","#f3d27a","#fff6d8"];
  const cor=()=>CORES[(Math.random()*CORES.length)|0];
  const SPRITES=[1,2,3,4,5,6].map(i=>{
    const im=new Image();im.src=`assets/fragmento-cristal-${i}.svg`;
    if(im.decode) im.decode().catch(()=>{});
    return im;
  });
  const sprite=()=>{
    const prontos=SPRITES.filter(im=>im.complete&&im.naturalWidth>0);
    return prontos.length?prontos[(Math.random()*prontos.length)|0]:null;
  };

  function nasce(p){ if(particulas.length<MAXP) particulas.push(p); }
  function faiscas(c,n,vel,corFixa=null,espalha=1){
    if(reduzido) return;
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,v=vel*(.35+Math.random()*.95);
      nasce({tipo:"faisca",x:c.x+Math.cos(a)*c.raio*.55*espalha,y:c.y+Math.sin(a)*c.raio*.55*espalha,
        vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,arrasto:2.6,grav:120,
        tam:.8+Math.random()*1.5,cor:corFixa||cor(),vida:0,max:.35+Math.random()*.55});
    }
  }
  function onda(c,corRGB,max,dur=.6,largura=8,atraso=0){
    if(!reduzido) ondas.push({x:c.x,y:c.y,r:c.raio*.5,max,vida:-atraso,dur,cor:corRGB,largura});
  }
  function converge(c,n=16){
    if(reduzido) return;
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,d=c.raio*(1.7+Math.random()*.9);
      nasce({tipo:"converge",x:c.x+Math.cos(a)*d,y:c.y+Math.sin(a)*d,alvoX:c.x,alvoY:c.y,vx:0,vy:0,
        tam:1.4+Math.random()*2.2,cor:cor(),vida:0,max:.32+Math.random()*.12});
    }
  }
  function explode(c,escala=1){
    /* Fragmentos em imagem, maiores e com fisica que os mantem na tela:
       gravidade baixa + arrasto alto = sobem, giram e descem devagar.
       Antes grav=860 fazia o lado de baixo sumir pra fora da tela em
       menos de 1s (o centro ja fica perto da borda inferior). */
    const grandes=Math.round(26*escala),medios=Math.round(16*escala);
    for(let i=0;i<grandes;i++){
      const a=Math.random()*Math.PI*2,v=120+Math.random()*380;
      nasce({tipo:"fragmento",img:sprite(),
        x:c.x+(Math.random()-.5)*c.raio*.7,y:c.y+(Math.random()-.5)*c.raio*.7,
        vx:Math.cos(a)*v,vy:Math.sin(a)*v-270,
        arrasto:.95,grav:340,tam:30+Math.random()*28,rot:Math.random()*Math.PI*2,
        vr:(Math.random()-.5)*6,cor:cor(),vida:0,max:1.7+Math.random()*1.1});
    }
    for(let i=0;i<medios;i++){
      const a=Math.random()*Math.PI*2,v=90+Math.random()*400;
      nasce({tipo:"fragmento",img:sprite(),
        x:c.x+(Math.random()-.5)*c.raio*.7,y:c.y+(Math.random()-.5)*c.raio*.7,
        vx:Math.cos(a)*v,vy:Math.sin(a)*v-200,
        arrasto:1.15,grav:380,tam:16+Math.random()*16,rot:Math.random()*Math.PI*2,
        vr:(Math.random()-.5)*9,cor:cor(),vida:0,max:1.4+Math.random()*1.0});
    }
    faiscas(c,Math.round(110*escala),980,"#dff4ff",.12);
    for(let i=0;i<Math.round(46*escala);i++){
      const a=Math.random()*Math.PI*2,v=40+Math.random()*200;
      nasce({tipo:"poeira",x:c.x,y:c.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-70,
        arrasto:1.1,grav:-30,tam:6+Math.random()*16,
        cor:Math.random()<.5?"#8fd8ff":"#f3d27a",vida:0,max:1.7+Math.random()*1.7});
    }
    const maior=Math.max(innerWidth,innerHeight);
    onda(c,"190,232,255",maior*.9,.95,12);
    onda(c,"243,210,122",maior*.62,.8,8,.12);
    onda(c,"90,190,255",maior*.44,.7,6,.24);
  }
  function energiaSubindo(c){
    for(let i=0;i<110;i++)
      nasce({tipo:"brasa",x:c.x+(Math.random()-.5)*c.raio*2.7,y:c.y+c.raio*(.4+Math.random()*.95),
        vx:(Math.random()-.5)*40,vy:-(85+Math.random()*200),arrasto:.25,grav:-14,
        tam:.9+Math.random()*2.0,cor:Math.random()<.45?"#f3d27a":"#8fd8ff",
        vida:-Math.random()*1.1,max:1.6+Math.random()*1.4});
  }
  function desenhaFx(dt){
    if(!ctx) return;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    ondas=ondas.filter(o=>{
      o.vida+=dt;if(o.vida<0) return true;
      const p=o.vida/o.dur;if(p>=1) return false;
      const r=o.r+(o.max-o.r)*easeOutExpo(p);
      ctx.beginPath();ctx.arc(o.x,o.y,r,0,Math.PI*2);
      ctx.strokeStyle=`rgba(${o.cor},${Math.pow(1-p,1.6)*.9})`;
      ctx.lineWidth=1.5+o.largura*Math.pow(1-p,2);ctx.stroke();
      return true;
    });
    ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
    particulas=particulas.filter(p=>{
      p.vida+=dt;if(p.vida<0) return true;
      const q=p.vida/p.max;if(q>=1) return false;
      if(p.tipo==="converge"){
        const dx=p.alvoX-p.x,dy=p.alvoY-p.y;
        p.vx+=dx*26*dt;p.vy+=dy*26*dt;p.vx*=(1-2.2*dt);p.vy*=(1-2.2*dt);
      }else{
        p.vy+=(p.grav||0)*dt;
        const arr=Math.exp(-(p.arrasto||0)*dt);p.vx*=arr;p.vy*=arr;
        if(p.tipo==="brasa") p.vx+=Math.sin(relogio*6+p.y*.02)*30*dt;
        if(p.rot!==undefined) p.rot+=p.vr*dt;
      }
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const alfa=p.tipo==="fragmento"?(q<.75?1:1-(q-.75)/.25):(q<.6?1:1-(q-.6)/.4);
      if(p.tipo==="fragmento"){
        const img=p.img;
        if(img&&img.complete&&img.naturalWidth>0){
          const w=p.tam,h=p.tam*img.naturalHeight/img.naturalWidth;
          ctx.save();ctx.globalCompositeOperation="source-over";
          ctx.translate(p.x,p.y);ctx.rotate(p.rot);
          ctx.shadowColor="rgba(70,190,255,.8)";ctx.shadowBlur=p.tam*.35;
          ctx.globalAlpha=alfa*.22;
          ctx.drawImage(img,-w/2-p.vx*.014,-h/2-p.vy*.014,w,h);
          ctx.globalAlpha=alfa;ctx.drawImage(img,-w/2,-h/2,w,h);
          ctx.restore();
        }else{
          /* fallback: losango de cristal com gradiente (nunca some) */
          ctx.save();ctx.globalCompositeOperation="source-over";
          ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=alfa;
          const g=ctx.createLinearGradient(0,-p.tam/2,0,p.tam/2);
          g.addColorStop(0,"#eaf8ff");g.addColorStop(.5,"#2ea8ff");g.addColorStop(1,"#0b5fd6");
          ctx.fillStyle=g;ctx.shadowColor="rgba(70,190,255,.9)";ctx.shadowBlur=p.tam*.4;
          ctx.beginPath();ctx.moveTo(0,-p.tam/2);ctx.lineTo(p.tam*.32,0);
          ctx.lineTo(0,p.tam/2);ctx.lineTo(-p.tam*.32,0);ctx.closePath();ctx.fill();
          ctx.restore();
        }
      }else if(p.tipo==="poeira"){
        const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.tam);
        g.addColorStop(0,p.cor);g.addColorStop(1,"transparent");
        ctx.globalAlpha=alfa*.15;ctx.fillStyle=g;
        ctx.beginPath();ctx.arc(p.x,p.y,p.tam,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      }else{
        const estica=p.tipo==="faisca"?.02:.012;
        ctx.strokeStyle=p.cor;ctx.globalAlpha=alfa;ctx.lineWidth=p.tam;
        ctx.beginPath();ctx.moveTo(p.x-p.vx*estica,p.y-p.vy*estica);ctx.lineTo(p.x,p.y);ctx.stroke();
        ctx.globalAlpha=1;
      }
      return true;
    });
    ctx.globalCompositeOperation="source-over";
  }
  function ambiente(dt){
    if(reduzido||!players.length) return;
    proxBrasa-=dt;
    if(proxBrasa>0) return;
    if(finalActive){
      proxBrasa=.09+Math.random()*.14;
      nasce({tipo:"brasa",x:Math.random()*innerWidth,y:innerHeight+6,
        vx:(Math.random()-.5)*14,vy:-(24+Math.random()*46),arrasto:.15,grav:-6,
        tam:.9+Math.random()*2.4,cor:Math.random()<.55?"#f3d27a":"#8fd8ff",
        vida:0,max:3.2+Math.random()*2.4});
      return;
    }
    proxBrasa=.14+Math.random()*.2;
    const vivos=players.map((_,i)=>i).filter(i=>!estado(i).morto);
    if(!vivos.length) return;
    const i=vivos[(Math.random()*vivos.length)|0],c=centroDe(players[i].nucleo);
    nasce({tipo:"brasa",x:c.x+(Math.random()-.5)*c.raio*2.2,y:c.y+c.raio*.95,
      vx:(Math.random()-.5)*16,vy:-(26+Math.random()*40),arrasto:.2,grav:-8,
      tam:.9+Math.random()*1.7,cor:Math.random()<.4?"#f3d27a":"#8fd8ff",
      vida:0,max:1.6+Math.random()*1.2});
  }
  function aplica(st,dt){
    const els=st.els;if(!els) return;
    const t=relogio+st.fase;
    const bob=reduzido||st.morto?0:Math.sin(t*1.7)*3.2;
    const respiro=reduzido?0:Math.sin(t*2.3)*.012;
    const pulso=st.match&&!reduzido?Math.sin(t*7.5)*.5+.5:0;
    [st.numEsc,st.numY,st.nucEsc,st.brilho,st.placaY,st.veuOp,st.cinza].forEach(s=>s.passo(dt));
    if(!st.carregando){
      const esc=st.nucEsc.x*(1+respiro)+(st.match?.02*pulso:0);
      els.nucleo.style.transform=`translateY(${bob}px) scale(${esc})`;
      const glow=24+st.brilho.x*46+pulso*26+(st.venceu?30:0);
      const brilhoImg=1+st.brilho.x*.5+pulso*.22;
      els.cristal.style.filter=
        `drop-shadow(0 0 ${glow}px rgba(${st.match||st.venceu?"243,210,122":"40,160,255"},${.55+st.brilho.x*.45})) brightness(${brilhoImg})`;
    }
    const sy=st.numEsc.x*(1-st.numY.x*.16),sx=st.numEsc.x*(1+st.numY.x*.1);
    els.numero.style.transform=`scale(${sx},${sy})`;
    els.placa.style.transform=`translateY(${st.placaY.x}px)`;
    const velAlvo=st.morto?0:(st.match?95:14);
    st.velRunas=lerp(st.velRunas,velAlvo,1-Math.exp(-2.4*dt));
    st.anguloRunas=(st.anguloRunas+st.velRunas*dt)%360;
    els.anel.style.transform=`rotate(${st.anguloRunas}deg)`;
    els.anel.style.opacity=.5+pulso*.45+st.brilho.x*.3;
    if(els.raiosCore&&!st.morto){
      els.raiosCore.style.transform=`translate(-50%,-50%) rotate(${relogio*(st.match?14:5)}deg) scale(${1+st.brilho.x*.12+pulso*.06})`;
      els.raiosCore.style.opacity=reduzido?.22:.3+pulso*.3+st.brilho.x*.4+(st.venceu?.25:0);
    }
    st.mpOp=lerp(st.mpOp,st.match?1:0,1-Math.exp(-10*dt));
    els.matchEl.style.opacity=st.mpOp;
    els.matchEl.style.transform=`scale(${(.7+.3*easeOutCubic(st.mpOp))*(1+pulso*.07)})`;
    st.pips.forEach((pip,i)=>{
      pip.esc.passo(dt);pip.rot.passo(dt);
      const el=els.pips[i];if(el) el.style.transform=`rotate(${45+pip.rot.x}deg) scale(${pip.esc.x})`;
    });
    els.veu.style.opacity=st.veuOp.x;
    els.conteudo.style.filter=st.cinza.x>.01
      ?`grayscale(${st.cinza.x*.85}) brightness(${1-st.cinza.x*.45})`
      :(st.venceu?"brightness(1.18) saturate(1.3)":"");
    if(st.finalAtivo&&!reduzido)
      els.raios.style.transform=`translate(-50%,-50%) rotate(${relogio*2.2}deg) scale(${st.raiosEsc})`;
  }
  function anima(atraso,dur,ease,fn,token=finalToken){
    tweens.push({inicio:tempoReal+atraso,dur,ease,fn,token});
  }
  function depois(ms,fn,token=-1){
    const id=setTimeout(()=>{timeouts.delete(id);if(token<0||token===finalToken) fn();},ms);
    if(token>=0) timeouts.add(id);
    return id;
  }
  function passoTweens(){
    for(let i=tweens.length-1;i>=0;i--){
      const tw=tweens[i];
      if(tw.token>=0&&tw.token!==finalToken){tweens.splice(i,1);continue;}
      const p=(tempoReal-tw.inicio)/tw.dur;
      if(p<0) continue;
      tw.fn(tw.ease(clamp(p,0,1)),clamp(p,0,1));
      if(p>=1) tweens.splice(i,1);
    }
  }
  let ultimoT=performance.now();
  function loop(agora){
    requestAnimationFrame(loop);
    let dtReal=Math.min((agora-ultimoT)/1000,.05);ultimoT=agora;
    tempoReal+=dtReal;passoTweens();
    if(hitStop>0){hitStop-=dtReal;dtReal=0;}
    escalaTempo=lerp(escalaTempo,1,1-Math.exp(-3.2*dtReal));
    const dt=reduzido?dtReal:dtReal*escalaTempo;
    relogio+=dt;
    const passos=Math.max(1,Math.ceil(dt/.008)),h=dt/passos;
    for(let i=0;i<passos;i++){
      players.forEach((_,j)=>aplica(estado(j),h));
      chips.forEach(c=>{c.esc.passo(h);c.brilho.passo(h);});
      panel.op.passo(h);panel.esc.passo(h);
    }
    chips.forEach(c=>{
      if(!c.el.isConnected) return;
      c.el.style.transform=`scale(${c.esc.x})`;
      c.el.style.boxShadow=c.brilho.x>.02
        ?`inset 0 0 ${15+c.brilho.x*22}px rgba(243,210,122,${.35+c.brilho.x*.45}),0 0 ${10+c.brilho.x*16}px rgba(243,210,122,.5)`
        :"";
    });
    if(finalPanel){
      finalPanel.style.opacity=clamp(panel.op.x,0,1);
      finalPanel.style.transform=`translateY(${(1-clamp(panel.op.x,0,1))*16}px) scale(${panel.esc.x})`;
    }
    if(arena){
      let tx=0,ty=0,rot=0;
      if(trauma>0&&!reduzido){
        trauma=Math.max(0,trauma-dtReal*1.9);
        const amp=trauma*trauma*22,t=agora*.055;
        tx=Math.sin(t*1.3)*amp+Math.sin(t*2.7)*amp*.5;
        ty=Math.cos(t*1.7)*amp+Math.sin(t*3.1)*amp*.5;
        rot=Math.sin(t*1.1)*amp*.05;
      }
      arena.style.transform=(tx||ty||rot||cameraScale!==1)
        ?`translate(${tx}px,${ty}px) rotate(${rot}deg) scale(${cameraScale})`:"";
    }
    ambiente(dt);desenhaFx(dt);
  }

  function pontuou(i,delta,tipo,placar,meta){
    const st=estado(i),els=players[i];if(!els) return;
    const c=centroDe(els.nucleo);
    st.match=placar===meta-1&&!finalActive;
    const chip=chips.find(x=>x.tipo===tipo);
    if(chip){chip.esc.impulso(-3.2);chip.brilho.x=1;depois(70,()=>chip.esc.impulso(3.6),-1);}
    if(delta>0){
      const pip=st.pips[placar-1];
      if(pip&&!reduzido){pip.esc.x=.2;pip.esc.impulso(7.5);pip.rot.impulso(260);}
      if(!reduzido){
        converge(c,tipo==="efeito"?24:16);
        st.numEsc.impulso(-2.6);st.numY.impulso(2.2);
        depois(110,()=>{
          st.numEsc.impulso(6.4);st.numY.impulso(-4.6);st.nucEsc.impulso(1.5);
          st.brilho.x=1;st.brilho.impulso(2);st.placaY.impulso(-26);
          onda(c,tipo==="manter"?"143,216,255":"243,210,122",c.raio*2.2,.55,7);
          faiscas(c,tipo==="efeito"?48:32,430,tipo==="efeito"?"#c9a7ff":null);
          trauma=Math.min(1,trauma+.16);
        },-1);
        const f=document.createElement("div");f.className="float-plus";f.textContent="+1";
        els.scoreWrap.appendChild(f);
        anima(0,.95,easeOutCubic,p=>{
          f.style.opacity=p<.18?p/.18:1-(p-.18)/.82;
          f.style.transform=`translate(-50%,${lerp(14,-58,p)}px) scale(${lerp(.7,1.15,p)})`;
        },-1);
        depois(1000,()=>f.remove(),-1);
      }
      AudioFX.pontua(tipo,placar);
      if(placar===meta-1) depois(300,()=>AudioFX.matchPoint(),-1);
    }else{
      if(!reduzido){st.numEsc.impulso(-3.4);st.brilho.x=Math.max(0,st.brilho.x-.4);trauma=Math.min(1,trauma+.08);}
      AudioFX.tirar();
    }
  }
  function primeiro(i,passo){
    const els=players[i];if(!els) return;
    AudioFX.tick(passo);
    if(!reduzido){const c=centroDe(els.nucleo);converge(c,10);faiscas(c,16,300,"#f3d27a");}
  }
  function limpaFinalVisual(){
    particulas=[];ondas=[];trauma=0;escalaTempo=1;hitStop=0;cameraScale=1;
    if(vinheta) vinheta.style.opacity=0;
    if(flash) flash.style.opacity=0;
    if(arena){arena.style.transform="";arena.style.setProperty("--beam-opacity","1");}
    document.body.classList.remove("final-active");
    panel.op.alvo=0;panel.esc.alvo=.94;panel.op.x=0;panel.esc.x=.94;
    states.forEach(st=>{
      st.morto=st.venceu=st.finalAtivo=st.carregando=false;
      st.veuOp.alvo=0;st.veuOp.x=0;st.cinza.alvo=0;st.cinza.x=0;st.raiosOp=0;st.raiosEsc=1.25;
      const els=st.els;if(!els) return;
      els.conteudo.style.opacity=1;els.conteudo.style.filter="";
      els.moldura.style.opacity=.96;
      els.cristal.style.opacity=1;els.cristal.style.filter="";
      els.numero.style.opacity=1;els.anel.style.opacity="";
      els.nucleo.style.transform="";els.rachaduras.style.opacity=0;
      [els.raios,els.emblema,els.letreiro,els.ornamento].forEach(el=>{
        el.style.opacity=0;el.style.transform="";
      });
      els.final.className="hex-final";
    });
  }
  function cancelarFinal(){
    finalToken++;finalActive=false;
    timeouts.forEach(id=>clearTimeout(id));timeouts.clear();tweens.length=0;
    limpaFinalVisual();
  }
  function final(vencedor,perdedores,aoMostrarAcoes){
    cancelarFinal();
    const token=++finalToken;finalActive=true;
    document.body.classList.add("final-active");
    const V=estado(vencedor);
    const Ps=perdedores.map(i=>estado(i));
    [V,...Ps].forEach(st=>st.match=false);
    const prepara=(st,txt,cls)=>{
      st.els.final.className="hex-final "+cls;
      st.els.letreiro.textContent=txt;
    };
    prepara(V,"Vitória","victory");
    Ps.forEach(st=>prepara(st,"Derrota","defeat"));
    const mostraResultado=()=>{
      if(token!==finalToken) return;
      V.venceu=true;Ps.forEach(st=>{st.morto=true;st.veuOp.alvo=.88;st.cinza.alvo=1;});
      V.els.numero.style.opacity=.16;
      if(!reduzido) energiaSubindo(centroDe(V.els.nucleo));
      if(reduzido){
        vinheta.style.opacity=1;
        [V,...Ps].forEach(st=>{
          st.finalAtivo=true;st.els.raios.style.opacity=.8;
          st.els.raios.style.transform="translate(-50%,-50%)";
          st.els.emblema.style.opacity=1;st.els.letreiro.style.opacity=1;
          st.els.letreiro.style.letterSpacing=".12em";st.els.ornamento.style.opacity=1;
          st.els.conteudo.style.opacity=.22;
        });
        panel.op.alvo=1;panel.esc.alvo=1;aoMostrarAcoes&&aoMostrarAcoes();
        AudioFX.vitoria();return;
      }
      anima(0,2,easeInOutSine,p=>{vinheta.style.opacity=p;},token);
      anima(0,5.2,easeOutQuint,p=>{cameraScale=1+p*.04;},token);
      anima(.15,1.8,easeInOutSine,p=>{arena.style.setProperty("--beam-opacity",String(1-p));},token);
      [V,...Ps].forEach(st=>anima(.15,2.4,easeInOutSine,p=>{
        st.els.conteudo.style.opacity=1-p*.86;
        st.els.moldura.style.opacity=.96-p*.68;
      },token));
      const entrada=(st,atraso,opRaios)=>{
        st.finalAtivo=true;
        anima(atraso,2.6,easeInOutSine,p=>{
          st.raiosOp=p*opRaios;st.raiosEsc=lerp(1.3,1.02,p);st.els.raios.style.opacity=st.raiosOp;
        },token);
        anima(atraso+.35,2.1,easeOutQuint,p=>{
          st.els.emblema.style.opacity=p;
          st.els.emblema.style.transform=`translateY(${(1-p)*26}px) scale(${lerp(1.16,1,p)})`;
        },token);
        anima(atraso+.7,2.3,easeInOutCubic,p=>{
          st.els.letreiro.style.opacity=p;
          st.els.letreiro.style.transform=`scale(${lerp(1.24,1,p)})`;
          st.els.letreiro.style.letterSpacing=`${lerp(.34,.12,p)}em`;
          st.els.letreiro.style.textIndent=`${lerp(.34,.12,p)}em`;
        },token);
        anima(atraso+1.5,1.7,easeInOutSine,p=>{
          st.els.letreiro.style.backgroundPosition=`${lerp(115,50,p)}% 0`;
        },token);
        anima(atraso+1.65,1.3,easeOutQuint,p=>{
          st.els.ornamento.style.opacity=p;
          st.els.ornamento.style.transform=`scaleX(${p})`;
        },token);
      };
      entrada(V,.55,.56);
      depois(650,()=>AudioFX.vitoria(),token);
      Ps.forEach((st,i)=>entrada(st,1.55+i*.22,.36));
      depois(1750,()=>AudioFX.derrota(),token);
      anima(3.6,1.2,easeInOutSine,p=>{
        panel.op.alvo=1;panel.esc.alvo=1;panel.op.x=p;panel.esc.x=lerp(.94,1,p);
        if(p>.05&&aoMostrarAcoes) aoMostrarAcoes();
      },token);
    };
    if(reduzido){
      Ps.forEach(st=>{
        st.els.cristal.style.opacity=0;st.els.numero.style.opacity=0;st.els.anel.style.opacity=0;
      });
      mostraResultado();return;
    }
    if(navigator.vibrate&&navigator.userActivation?.hasBeenActive) navigator.vibrate([50,40,90]);
    Ps.forEach(st=>{st.carregando=true;st.els.rachaduras.style.opacity=1;});
    const linhasPorPerdedor=Ps.map(st=>{
      const linhas=[...st.els.rachaduras.querySelectorAll("polyline")];
      linhas.forEach(l=>{const n=l.getTotalLength();l.style.strokeDasharray=n;l.style.strokeDashoffset=n;});
      return linhas;
    });
    AudioFX.carga();
    const t0=performance.now(),DUR=820;
    (function carga(agora){
      if(token!==finalToken) return;
      const p=clamp((agora-t0)/DUR,0,1),amp=easeInQuart(p)*7,t=agora*.09;
      Ps.forEach((st,idx)=>{
        st.els.nucleo.style.transform=
          `translate(${Math.sin(t*2.3+idx)*amp}px,${Math.cos(t*2.9+idx)*amp}px) rotate(${Math.sin(t*1.9+idx)*amp*.32}deg) scale(${1+p*.15})`;
        st.els.cristal.style.filter=
          `drop-shadow(0 0 ${30+p*70}px rgba(150,225,255,1)) brightness(${1+p*.85})`;
        linhasPorPerdedor[idx].forEach((l,i)=>{
          const lp=clamp((p-i*.07)/.55,0,1),n=l.getTotalLength();
          l.style.strokeDashoffset=n*(1-easeOutCubic(lp));
        });
      });
      if(p<1){requestAnimationFrame(carga);return;}
      const t1=performance.now();
      (function implosao(agora2){
        if(token!==finalToken) return;
        const q=clamp((agora2-t1)/140,0,1),s=lerp(1.15,.8,easeInQuart(q));
        Ps.forEach(st=>{
          st.els.nucleo.style.transform=`scale(${s})`;
          st.els.cristal.style.filter=`brightness(${1.85+q*1.4}) drop-shadow(0 0 90px rgba(200,240,255,1))`;
        });
        if(q<1){requestAnimationFrame(implosao);return;}
        const centros=Ps.map(st=>centroDe(st.els.nucleo));
        Ps.forEach(st=>{
          st.carregando=false;st.els.nucleo.style.transform="";st.els.cristal.style.filter="";
          st.els.cristal.style.opacity=0;st.els.numero.style.opacity=0;
          st.els.anel.style.opacity=0;st.els.rachaduras.style.opacity=0;
        });
        const c=centros[0];
        flash.style.background=
          `radial-gradient(circle at ${c.x}px ${c.y}px,rgba(235,250,255,.98),rgba(110,205,255,.62) 40%,rgba(243,210,122,.25) 62%,transparent 78%)`;
        flash.style.transition="none";flash.style.opacity="1";
        requestAnimationFrame(()=>{
          flash.style.transition="opacity .65s ease-out";flash.style.opacity="0";
        });
        hitStop=.085;escalaTempo=.32;trauma=1;
        const escala=Ps.length===1?1:.62;
        centros.forEach(cc=>explode(cc,escala));
        AudioFX.explosao();
        if(navigator.vibrate&&navigator.userActivation?.hasBeenActive) navigator.vibrate([30,30,240]);
        depois(860,mostraResultado,token);
      })(t1);
    })(t0);
  }

  function init(opts){
    arena=opts.arena;fx=opts.fx;ctx=fx.getContext("2d");
    vinheta=opts.vinheta;flash=opts.flash;finalPanel=opts.finalPanel;
    soundOn=opts.soundOn||soundOn;
    const dimensiona=()=>{
      const dpr=Math.min(devicePixelRatio||1,2);
      fx.width=innerWidth*dpr;fx.height=innerHeight*dpr;
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    addEventListener("resize",dimensiona);dimensiona();
    addEventListener("pointerdown",()=>AudioFX.garante(),{once:true});
    requestAnimationFrame(loop);
  }
  return {
    init,bind,pontuou,primeiro,final,cancelarFinal,
    isFinalActive:()=>finalActive,
    audioTeste:()=>AudioFX.teste(),
    audioChip:(tipo)=>AudioFX.chip(tipo),
    audioPrimeiro:()=>AudioFX.primeiro(),
    reduzido
  };
})();
