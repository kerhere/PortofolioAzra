
/* =========================================================
   APP.JS — logika halaman (membuat kartu, memisah video, lightbox)
   Data diambil dari data.js, jadi file ini jarang perlu diubah.
   ========================================================= */

/* ---------- Helper alamat Google Drive ---------- */
// Thumbnail / gambar ukuran lebar w piksel. Ubah angka w untuk kualitas lain.
const thumb   = (id, w) => `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`;
// Pemutar video bawaan Drive (dipasang lewat iframe)
const preview = id => `https://drive.google.com/file/d/${id}/preview`;
// Halaman file di Drive
const openUrl = id => `https://drive.google.com/file/d/${id}/view`;

const pad = n => String(n).padStart(2, "0");
const $   = id => document.getElementById(id);

/* ---------- Membuat satu kartu ---------- */
function makeCard(it, type, title, orient){
  const b = document.createElement("button");
  b.className = "card";
  b.setAttribute("aria-label", title);
  Object.assign(b.dataset, { id: it.id, type, title, orient: orient || "" });

  const img = document.createElement("img");
  img.src = thumb(it.id, 640);              // ukuran thumbnail di grid
  img.alt = title;
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  b.appendChild(img);

  if(type === "video"){
    b.insertAdjacentHTML("beforeend", `<span class="play"><i></i></span><span class="badge">Video</span>`);
  }

  const cap = document.createElement("div");
  cap.className = "cap";
  cap.textContent = title;
  b.appendChild(cap);

  b.addEventListener("click", () => openLb(b));
  return b;
}

/* ---------- Foto & desain ---------- */
function renderImages(list, gridId, countId, label){
  const grid = $(gridId);
  list.forEach((it, i) => grid.appendChild(makeCard(it, "image", it.title || `${label} ${pad(i + 1)}`)));
  $(countId).textContent = list.length + " karya";
}

/* ---------- Video: pisah vertikal / horizontal ----------
   Thumbnail dimuat dulu; kalau tinggi > lebar berarti vertikal. */
function probe(it){
  return new Promise(res => {
    const im = new Image();
    im.referrerPolicy = "no-referrer";
    im.onload  = () => res(im.naturalHeight > im.naturalWidth ? "p" : "l");
    im.onerror = () => res("l");            // gagal dimuat → anggap horizontal
    im.src = thumb(it.id, 320);
  });
}

async function renderVideos(){
  const orients = await Promise.all(VIDEOS.map(probe));
  let p = 0, l = 0;

  VIDEOS.forEach((it, i) => {
    const o = it.orient || orients[i];      // orient manual menang atas deteksi otomatis
    if(o === "p"){
      p++;
      $("portGrid").appendChild(makeCard(it, "video", it.title || `Video Vertikal ${pad(p)}`, "p"));
    }else{
      l++;
      $("landGrid").appendChild(makeCard(it, "video", it.title || `Video Horizontal ${pad(l)}`, "l"));
    }
  });

  $("vloading").hidden = true;
  $("portHead").hidden = !p;
  $("landHead").hidden = !l;
  $("portCount").textContent = p + " video";
  $("landCount").textContent = l + " video";
  $("vcount").textContent = VIDEOS.length + " karya";
}

/* ---------- Jalankan ---------- */
renderVideos();
renderImages(PHOTOS,  "photoGrid",  "pcount", "Foto");
renderImages(DESIGNS, "designGrid", "dcount", "Desain");
$("yr").textContent = new Date().getFullYear();

/* ---------- Latar gradasi yang berubah saat scroll ----------
   Menghitung progres scroll (0 = atas, 1 = bawah) lalu menyimpannya
   di variabel CSS --p. style.css memakainya untuk menggeser warna latar.
   Gerakannya dibuat halus (lerp) supaya warna meluncur, tidak loncat. */
(function(){
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let target = 0, now = 0, running = false;

  function read(){
    const max = root.scrollHeight - window.innerHeight;
    target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  function tick(){
    now += (target - now) * (calm ? 1 : 0.08);
    if(Math.abs(target - now) < 0.0005) now = target;
    root.style.setProperty("--p", now.toFixed(4));
    if(now !== target) requestAnimationFrame(tick); else running = false;
  }
  function kick(){
    read();
    if(!running){ running = true; requestAnimationFrame(tick); }
  }
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick);
  window.addEventListener("load", kick);
  kick();
})();

/* ---------- Animasi teks ---------- */
(function(){
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1) Teks mengetik di hero. Ubah daftar kata di bawah sesukamu. */
  const WORDS = ["Videografer", "Fotografer", "Video Editor", "Desainer Grafis"];
  const typed = $("typed");
  if(typed && !calm){
    let w = 0, c = 0, del = false;
    (function loop(){
      const word = WORDS[w];
      c += del ? -1 : 1;
      typed.textContent = word.slice(0, c);
      let wait = del ? 45 : 95;
      if(!del && c === word.length){ del = true; wait = 1500; }
      else if(del && c === 0){ del = false; w = (w + 1) % WORDS.length; wait = 350; }
      setTimeout(loop, wait);
    })();
  }

  /* 2) Judul section: pecah jadi huruf-huruf supaya bisa muncul satu per satu */
  document.querySelectorAll(".head h2, .about h3").forEach(el => {
    el.setAttribute("aria-label", el.textContent.trim());
    let n = 0;
    Array.from(el.childNodes).forEach(node => {
      if(node.nodeType !== 3 || !node.textContent.trim()) return;
      const wrap = document.createElement("span");
      wrap.className = "chs";
      wrap.setAttribute("aria-hidden", "true");
      Array.from(node.textContent.trim()).forEach(ch => {
        const s = document.createElement("span");
        s.className = "ch";
        s.style.setProperty("--c", n++);
        s.textContent = ch === " " ? "\u00A0" : ch;
        wrap.appendChild(s);
      });
      node.replaceWith(wrap);
    });
  });

  /* 3) Paragraf ikut naik halus, dengan jeda bertahap */
  document.querySelectorAll(".hero p, .about p, .about .btn").forEach((el, i) => {
    el.classList.add("rv");
    el.style.setProperty("--d", (el.closest(".hero") ? 0.9 : 0.15 * (i % 4)) + "s");
  });

  /* 4) Mulai animasi ketika elemen terlihat di layar */
  const targets = document.querySelectorAll(".head h2, .about h3, .rv");
  if("IntersectionObserver" in window){
    const io = new IntersectionObserver(es => es.forEach(e => {
      if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.35 });
    targets.forEach(t => io.observe(t));
  }else{
    targets.forEach(t => t.classList.add("in"));
  }
})();

/* ---------- Lightbox ----------
   Urutan prev/next mengikuti urutan kartu di halaman. */
const lb = $("lb"), lbMedia = $("lbMedia"), lbTitle = $("lbTitle");
let list = [], cur = 0;

function show(i){
  cur = (i + list.length) % list.length;
  const d = list[cur].dataset;
  lbMedia.innerHTML = "";

  let el;
  if(d.type === "video"){
    el = document.createElement("iframe");
    el.src = preview(d.id);
    el.className = d.orient === "p" ? "p" : "l";
    el.allow = "autoplay; fullscreen";
    el.allowFullscreen = true;
    el.title = d.title;
  }else{
    el = document.createElement("img");
    el.src = thumb(d.id, 2000);             // ukuran gambar di lightbox
    el.alt = d.title;
    el.referrerPolicy = "no-referrer";
  }
  lbMedia.appendChild(el);

  lbTitle.textContent = d.title;
  const a = document.createElement("a");
  a.href = openUrl(d.id);
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = "Buka di Drive ↗";
  lbTitle.appendChild(a);
}

function openLb(card){
  list = Array.from(document.querySelectorAll(".card"));
  show(list.indexOf(card));
  lb.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeLb(){
  lb.classList.remove("open");
  lbMedia.innerHTML = "";                   // hentikan video
  document.body.style.overflow = "";
}

lb.querySelector(".x").onclick    = closeLb;
lb.querySelector(".prev").onclick = () => show(cur - 1);
lb.querySelector(".next").onclick = () => show(cur + 1);
lb.addEventListener("click", e => { if(e.target === lb) closeLb(); });

document.addEventListener("keydown", e => {
  if(!lb.classList.contains("open")) return;
  if(e.key === "Escape")     closeLb();
  if(e.key === "ArrowLeft")  show(cur - 1);
  if(e.key === "ArrowRight") show(cur + 1);
});
