/* ══════════════════════════════════════════════════════════════
   Noray — el mapa manda.
   El scroll no pasa páginas: reencuadra el mismo dibujo.
   ══════════════════════════════════════════════════════════════ */
(function(){
"use strict";
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const angosto = () => matchMedia("(max-width:860px)").matches;

/* ── hilo de progreso y sección activa ─────────────── */
(function(){
  const hilo = document.getElementById("hilo");
  const barra = document.querySelector("header");
  const enlaces = [...document.querySelectorAll("header nav a")];
  const secs = enlaces.map(a => document.querySelector(a.getAttribute("href")));
  const paseo = document.getElementById("paseo");
  let pedido = false;
  function pintar(){
    pedido = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    hilo.style.width = (h > 0 ? scrollY/h*100 : 0) + "%";
    let i = -1;
    secs.forEach((s,k) => { if(s && s.getBoundingClientRect().top <= innerHeight*0.42) i = k; });
    enlaces.forEach((a,k) => k === i ? a.setAttribute("data-on","") : a.removeAttribute("data-on"));
    const r = paseo.getBoundingClientRect();
    barra.classList.toggle("oscuro", r.top <= 60 && r.bottom > 120);
  }
  addEventListener("scroll", () => { if(!pedido){ pedido = true; requestAnimationFrame(pintar); } }, { passive:true });
  addEventListener("resize", pintar);
  pintar();
})();

/* ── los trazos del fondo se mueven con el scroll ──── */
(function(){
  const quietos = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const trazos = [...document.querySelectorAll(".trazo[data-vel]")];
  if(!trazos.length || quietos) return;
  const vivos = [];
  const io = new IntersectionObserver(es => es.forEach(e => {
    const i = vivos.indexOf(e.target);
    if(e.isIntersecting && i < 0) vivos.push(e.target);
    if(!e.isIntersecting && i >= 0) vivos.splice(i,1);
  }), { rootMargin:"30% 0px 30% 0px" });
  trazos.forEach(t => { t.dataset.base = t.getBoundingClientRect().top + scrollY; io.observe(t); });
  let pedido = false;
  function mover(){
    pedido = false;
    const centro = scrollY + innerHeight/2;
    vivos.forEach(t => {
      const d = centro - (+t.dataset.base);
      t.style.transform = `translate3d(0,${(d * +t.dataset.vel).toFixed(1)}px,0)`;
    });
  }
  addEventListener("scroll", () => { if(!pedido){ pedido = true; requestAnimationFrame(mover); } }, { passive:true });
  addEventListener("resize", () => { trazos.forEach(t => { t.style.transform=""; t.dataset.base = t.getBoundingClientRect().top + scrollY; }); mover(); });
  mover();
})();

/* ── entradas ──────────────────────────────────────── */
(function(){
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("vista"); io.unobserve(e.target); } });
  }, { rootMargin:"-6% 0px -8% 0px" });
  document.querySelectorAll(".ent").forEach((el,i) => {
    el.style.transitionDelay = Math.min(i % 4, 3) * 70 + "ms";
    io.observe(el);
  });
})();

/* ── el paseo ──────────────────────────────────────── */
fetch("data/paradas.json").then(r => r.json()).then(datos => {
  const seccion = document.getElementById("paseo");
  const escena  = document.getElementById("escena");
  const visor   = document.getElementById("visor");
  const lienzo  = document.getElementById("lienzo");
  const capaPin = document.getElementById("pines");
  const relatos = document.getElementById("relatos");
  const conteo  = document.getElementById("conteo");
  if(!seccion) return;

  /* relatos y pines */
  datos.forEach((d,i) => {
    const art = document.createElement("article");
    art.className = "relato";
    if(i === 0) art.setAttribute("data-on","");
    art.innerHTML =
      `<div class="foto"><img src="${d.foto}" alt="${d.alt}" loading="lazy"></div>` +
      `<span class="cifra">${d.num} · ${d.rotulo}</span>` +
      `<h3>${d.nombre}</h3>` +
      `<p class="frase">${d.frase}</p>` +
      `<p class="cuerpo">${d.texto}</p>` +
      `<p class="quien">${d.quien}</p>` +
      `<div class="ficha">
         <div><dt>Medidas</dt><dd>${d.medidas}</dd></div>
         <div><dt>Materialidad</dt><dd>${d.material}</dd></div>
       </div>`;
    relatos.appendChild(art);

    const b = document.createElement("button");
    b.type = "button";
    b.className = "pin" + (d.principal ? " grande" : "");
    b.textContent = d.num;
    b.setAttribute("aria-label", d.nombre);
    b.style.left = (d.pin[0]*100) + "%";
    b.style.top  = (d.pin[1]*100) + "%";
    if(i === 0) b.setAttribute("data-on","");
    b.addEventListener("click", () => irA(i));
    capaPin.appendChild(b);

    conteo.appendChild(document.createElement("i"));
  });

  const arts = [...relatos.children];
  const pins = [...capaPin.children];
  const marcas = [...conteo.children];

  seccion.style.height = (datos.length * 100) + "svh";

  /* encuadre: lleva el pin de la parada al centro del visor */
  function encuadre(d){
    const W = visor.clientWidth, H = visor.clientHeight;
    const alto = W * (lienzo.firstElementChild.naturalHeight || 1225) / (lienzo.firstElementChild.naturalWidth || 2600);
    const s = d.zoom;
    const fx = d.pin[0]*W;
    const fy = (H-alto)/2 + d.pin[1]*alto;
    return { s, x: W*0.5 - fx*s, y: H*0.52 - fy*s };
  }
  const suave = t => t*t*(3-2*t);
  const entre = (a,b,t) => a + (b-a)*t;

  let activo = -1, pedido = false;
  function pintar(){
    pedido = false;
    if(angosto()){
      arts.forEach(a => a.setAttribute("data-on",""));
      return;
    }
    const r = seccion.getBoundingClientRect();
    const total = r.height - escena.clientHeight;
    const p = Math.max(0, Math.min(1, total > 0 ? (-r.top)/total : 0));
    const tramo = p * (datos.length - 1);
    const i = Math.min(datos.length - 2, Math.floor(tramo));
    const t = suave(Math.max(0, Math.min(1, tramo - i)));

    const a = encuadre(datos[i]), b = encuadre(datos[i+1] || datos[i]);
    const s = entre(a.s,b.s,t), x = entre(a.x,b.x,t), y = entre(a.y,b.y,t);
    lienzo.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    /* los pines no se deforman con el acercamiento */
    const inv = (1/s).toFixed(4);
    pins.forEach(pn => pn.style.transform = `translate(-50%,-50%) scale(${inv})`);

    const n = Math.round(tramo);
    if(n !== activo){
      activo = n;
      arts.forEach((el,k) => k === n ? el.setAttribute("data-on","") : el.removeAttribute("data-on"));
      pins.forEach((el,k) => k === n ? el.setAttribute("data-on","") : el.removeAttribute("data-on"));
      marcas.forEach((el,k) => el.classList.toggle("on", k <= n));
    }
  }
  function irA(i){
    const total = seccion.offsetHeight - escena.clientHeight;
    scrollTo({ top: seccion.offsetTop + (i/(datos.length-1))*total, behavior: quieto ? "auto" : "smooth" });
  }
  function acomodar(){
    if(angosto()){
      seccion.style.height = "auto";
      lienzo.style.transform = "none";
      pins.forEach(pn => pn.style.transform = "translate(-50%,-50%)");
      arts.forEach(a => a.setAttribute("data-on",""));
    } else {
      seccion.style.height = (datos.length * 100) + "svh";
      activo = -1;
      pintar();
    }
  }
  addEventListener("scroll", () => { if(!pedido){ pedido = true; requestAnimationFrame(pintar); } }, { passive:true });
  addEventListener("resize", acomodar);
  const img = lienzo.firstElementChild;
  if(img.complete) acomodar(); else img.addEventListener("load", acomodar, { once:true });
  acomodar();
});
})();
