// ===== Netflix clone – interactions =====

// ---------------------------------------------------------------
// VIDEOS: choose what plays for each title.
//  - Put your own file in a "videos" folder, e.g.  "Dasara": "videos/dasara.mp4"
//  - Or use any direct .mp4/.webm link, or a YouTube link (trailer):
//        "Kalki": "https://www.youtube.com/watch?v=XXXXXXXXXXX"
// Titles you don't list here play a free sample video so the player always works.
// ---------------------------------------------------------------
const VIDEOS = {
  // "PUSHPA 1": "videos/pushpa.mp4",
  // "Bahubali": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
};
const SAMPLE_VIDEOS = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
];
function videoFor(title) {
  if (VIDEOS[title]) return VIDEOS[title];
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SAMPLE_VIDEOS[h % SAMPLE_VIDEOS.length];
}
function youtubeId(url) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}
document.addEventListener("DOMContentLoaded", () => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // ---- Navbar turns solid on scroll ----
  const navbar = $("#navbar");
  const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 60);
  window.addEventListener("scroll", onScroll);
  onScroll();

  // ---- Dropdowns (bell + profile) ----
  const menus = [
    { btn: $("#bellBtn"), menu: $("#notifMenu") },
    { btn: $("#profileBtn"), menu: $("#profileMenu") },
  ];
  const closeMenus = () => menus.forEach((m) => m.menu.classList.remove("show"));
  menus.forEach(({ btn, menu }) =>
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = menu.classList.contains("show");
      closeMenus();
      if (!wasOpen) menu.classList.add("show");
    })
  );
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dropdown")) closeMenus();
    if (!e.target.closest("#searchBox") && !$("#searchInput").value) $("#searchBox").classList.remove("open");
  });

  // ---- Notifications: clear all ----
  $("#clearNotif").addEventListener("click", (e) => {
    e.stopPropagation();
    $("#notifCount").textContent = "";
    $$(".notif-item").forEach((n) => n.remove());
    $("#clearNotif").remove();
    const empty = document.createElement("div");
    empty.className = "notif-empty";
    empty.textContent = "Notifications cleared!";
    $("#notifMenu").appendChild(empty);
  });

  // ---- Row scroll arrows ----
  $$(".row-wrap").forEach((wrap) => {
    const row = $(".content-row", wrap);
    $(".handle-left", wrap).addEventListener("click", () => row.scrollBy({ left: -row.clientWidth * 0.85, behavior: "smooth" }));
    $(".handle-right", wrap).addEventListener("click", () => row.scrollBy({ left: row.clientWidth * 0.85, behavior: "smooth" }));
  });


  // ===================== VIDEO PLAYER =====================
  const player = $("#player");
  const vid = $("#playerVideo");
  const frame = $("#playerFrame");
  const PKEY = "netflix-clone-progress";
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (_) {}
  let currentTitle = "";
  let lastSave = 0;
  let hideTimer;

  const fmt = (t) => {
    if (!isFinite(t)) t = 0;
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };
  const setIcon = (btn, cls) => { $("i", btn).className = `fa-solid ${cls}`; };

  function showControls() {
    player.classList.add("show-controls");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!vid.paused) player.classList.remove("show-controls");
    }, 3000);
  }

  function playTitle(title, poster) {
    closeModal();
    currentTitle = title;
    $("#playerTitle").textContent = title;
    $("#playerError").hidden = true;
    $("#playerSpinner").hidden = false;
    const src = videoFor(title);
    const yt = youtubeId(src);
    player.hidden = false;
    player.classList.toggle("yt", !!yt);
    document.body.style.overflow = "hidden";

    if (yt) {
      vid.removeAttribute("src"); vid.load(); vid.hidden = true;
      frame.hidden = false;
      frame.src = `https://www.youtube.com/embed/${yt}?autoplay=1&rel=0`;
      $("#playerSpinner").hidden = true;
    } else {
      frame.hidden = true; frame.src = "";
      vid.hidden = false;
      if (poster) vid.poster = poster;
      vid.src = src;
      const saved = progress[title];
      vid.onloadedmetadata = () => {
        if (saved && saved > 5 && saved < vid.duration - 10) vid.currentTime = saved;
      };
      vid.play().catch(() => {});
    }
    showControls();
  }

  function closePlayer() {
    if (player.hidden) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    vid.pause(); vid.removeAttribute("src"); vid.load();
    frame.src = "";
    player.hidden = true;
    document.body.style.overflow = "";
  }

  function togglePlay() {
    if (vid.hidden) return;
    if (vid.paused) vid.play().catch(() => {}); else vid.pause();
  }
  const seekBy = (s) => { if (!vid.hidden) vid.currentTime = Math.max(0, Math.min(vid.duration || 0, vid.currentTime + s)); };

  vid.addEventListener("play", () => { setIcon($("#pPlay"), "fa-pause"); showControls(); });
  vid.addEventListener("pause", () => { setIcon($("#pPlay"), "fa-play"); player.classList.add("show-controls"); });
  vid.addEventListener("waiting", () => { $("#playerSpinner").hidden = false; });
  vid.addEventListener("playing", () => { $("#playerSpinner").hidden = true; });
  vid.addEventListener("canplay", () => { $("#playerSpinner").hidden = true; });
  vid.addEventListener("timeupdate", () => {
    $("#pSeek").value = vid.duration ? (vid.currentTime / vid.duration) * 1000 : 0;
    $("#pTime").textContent = `${fmt(vid.currentTime)} / ${fmt(vid.duration)}`;
    const now = Date.now();
    if (now - lastSave > 2000 && vid.currentTime > 0) {
      lastSave = now;
      progress[currentTitle] = vid.currentTime;
      try { localStorage.setItem(PKEY, JSON.stringify(progress)); } catch (_) {}
    }
  });
  vid.addEventListener("ended", () => {
    delete progress[currentTitle];
    try { localStorage.setItem(PKEY, JSON.stringify(progress)); } catch (_) {}
    setIcon($("#pPlay"), "fa-rotate-right");
  });
  vid.addEventListener("error", () => {
    if (!vid.getAttribute("src")) return;
    $("#playerSpinner").hidden = true;
    const err = $("#playerError");
    err.innerHTML = `Sorry, <strong>${currentTitle}</strong> couldn't be loaded.<br>Check your internet connection, or add your own file in the <code>VIDEOS</code> list in netflix.js.`;
    err.hidden = false;
  });

  $("#pPlay").addEventListener("click", togglePlay);
  vid.addEventListener("click", togglePlay);
  $("#pBack10").addEventListener("click", () => seekBy(-10));
  $("#pFwd10").addEventListener("click", () => seekBy(10));
  $("#pSeek").addEventListener("input", (e) => { if (vid.duration) vid.currentTime = (e.target.value / 1000) * vid.duration; });
  $("#pVol").addEventListener("input", (e) => { vid.volume = e.target.value; vid.muted = vid.volume === 0; });
  vid.addEventListener("volumechange", () => {
    setIcon($("#pMute"), vid.muted || vid.volume === 0 ? "fa-volume-xmark" : vid.volume < 0.5 ? "fa-volume-low" : "fa-volume-high");
  });
  $("#pMute").addEventListener("click", () => { vid.muted = !vid.muted; });
  $("#pFull").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen(); else player.requestFullscreen && player.requestFullscreen().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => setIcon($("#pFull"), document.fullscreenElement ? "fa-compress" : "fa-expand"));
  $("#playerBack").addEventListener("click", closePlayer);
  player.addEventListener("mousemove", showControls);
  player.addEventListener("touchstart", showControls, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (player.hidden) return;
    if (e.key === "Escape") { closePlayer(); return; }
    if (e.key === " " || e.key.toLowerCase() === "k") { e.preventDefault(); togglePlay(); }
    else if (e.key === "ArrowRight") seekBy(10);
    else if (e.key === "ArrowLeft") seekBy(-10);
    else if (e.key.toLowerCase() === "m") vid.muted = !vid.muted;
    else if (e.key.toLowerCase() === "f") $("#pFull").click();
    showControls();
  });

  // ---- Base cards (the originals, never clones) ----
  const baseCards = $$(".content-section:not(#mylist) .content-card");
  const cardData = (card) => ({
    title: card.dataset.title,
    genres: card.dataset.genres,
    rating: card.dataset.rating,
    match: card.dataset.match,
    category: card.dataset.category || "Featured",
    group: card.dataset.group,
    img: $("img", card).getAttribute("src"),
  });

  // ---- My List (saved in this browser) ----
  const KEY = "netflix-clone-mylist";
  let myList = [];
  try { myList = JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) {}
  const saveList = () => { try { localStorage.setItem(KEY, JSON.stringify(myList)); } catch (_) {} };

  function refreshListIcons() {
    $$(".content-card").forEach((card) => {
      const btn = $(".list-btn", card);
      if (!btn) return;
      const inList = myList.includes(card.dataset.title);
      btn.classList.toggle("active", inList);
      btn.innerHTML = `<i class="fa-solid ${inList ? "fa-check" : "fa-plus"}"></i>`;
    });
  }

  function renderMyList() {
    const row = $("#myListRow");
    row.innerHTML = "";
    baseCards.forEach((card) => {
      if (myList.includes(card.dataset.title)) {
        const clone = card.cloneNode(true);
        clone.classList.remove("img-error");
        row.appendChild(clone);
        bindCard(clone);
      }
    });
    const n = row.children.length;
    $("#myListCount").textContent = `${n} title${n === 1 ? "" : "s"}`;
    refreshListIcons();
    applyView();
  }

  function toggleList(title) {
    myList = myList.includes(title) ? myList.filter((t) => t !== title) : [...myList, title];
    saveList();
    renderMyList();
    updateModalList();
  }

  // ---- Modal ----
  const modal = $("#modal");
  let modalCard = null;
  function openModal(card, autoplay = false) {
    modalCard = card;
    const d = cardData(card);
    $("#modalTitle").textContent = d.title;
    $("#modalMatch").textContent = d.match;
    $("#modalRating").textContent = d.rating;
    $("#modalGenres").textContent = d.genres;
    $("#modalCategory").textContent = `Section: ${d.category}`;
    $("#modalArt").style.backgroundImage = `url("${d.img}")`;
    $("#modalStatus").textContent = "";
    updateModalList();
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; }
  function updateModalList() {
    if (!modalCard) return;
    const inList = myList.includes(modalCard.dataset.title);
    $("#modalList").innerHTML = `<i class="fa-solid ${inList ? "fa-check" : "fa-plus"}"></i>`;
  }
  $("#modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  $("#modalPlay").addEventListener("click", () => { const d = cardData(modalCard); closeModal(); playTitle(d.title, d.img); });
  $("#modalList").addEventListener("click", () => toggleList(modalCard.dataset.title));

  // ---- Card buttons ----
  function bindCard(card) {
    $(".play-btn", card).addEventListener("click", (e) => { e.stopPropagation(); playTitle(card.dataset.title, cardData(card).img); });
    $(".list-btn", card).addEventListener("click", (e) => { e.stopPropagation(); toggleList(card.dataset.title); });
    $(".like-btn", card).addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.currentTarget;
      b.classList.toggle("active");
      $("i", b).className = b.classList.contains("active") ? "fa-solid fa-thumbs-up" : "fa-regular fa-thumbs-up";
    });
    $(".more-btn", card).addEventListener("click", (e) => { e.stopPropagation(); openModal(card); });
    card.addEventListener("click", () => playTitle(card.dataset.title, cardData(card).img));
    card.addEventListener("keydown", (e) => { if (e.key === "Enter") playTitle(card.dataset.title, cardData(card).img); });
    $("img", card).addEventListener("error", () => card.classList.add("img-error"));
  }
  baseCards.forEach(bindCard);

  // ---- Hero buttons ----
  const heroBg = getComputedStyle($("#hero")).backgroundImage.match(/url\("?([^")]+)"?\)/);
  const openHero = (play) => {
    const fake = document.createElement("div");
    Object.assign(fake.dataset, { title: "PUSHPA 1", genres: "Action • Drama • Crime", rating: "16+", match: "98% Match", category: "Featured Film" });
    const im = document.createElement("img");
    im.setAttribute("src", heroBg ? heroBg[1] : "");
    fake.appendChild(im);
    openModal(fake, play);
  };
  $("#heroPlay").addEventListener("click", () => playTitle("PUSHPA 1", heroBg ? heroBg[1] : ""));
  $("#heroInfo").addEventListener("click", () => openHero(false));

  // ===================== VIEWS (section-wise pages) =====================
  const VIEWS = {
    home:   { groups: null },
    tv:     { groups: ["tv"],            title: "TV Shows",       desc: "Series and franchise favourites to binge, all in one place." },
    movies: { groups: ["movies"],        title: "Movies",         desc: "Feature films across Telugu and Hindi cinema." },
    new:    { groups: ["new"],           title: "New & Popular",  desc: "Fresh arrivals and the titles people are watching right now." },
    mylist: { groups: ["mylist"],        title: "My List",        desc: "Titles you've saved to watch later." },
  };
  let view = "home";
  let query = "";

  function applyView() {
    const searching = query !== "";
    const v = VIEWS[view];
    const onHome = view === "home";

    // hero only on Home when not searching
    $("#hero").hidden = !(onHome && !searching);

    // section banner for non-home views
    const banner = $("#sectionBanner");
    banner.hidden = onHome || searching;
    if (!onHome) {
      $("#bannerTitle").textContent = v.title;
      $("#bannerDesc").textContent = v.desc;
      const chips = $("#bannerChips");
      chips.innerHTML = "";
      const secs = $$(".content-section").filter((s) => v.groups.includes(s.dataset.group) && s.id !== "mylist");
      if (view === "mylist") {
        chips.innerHTML = `<span class="chip">${myList.length} saved</span>`;
      } else {
        secs.forEach((s) => {
          const t = $(".section-title", s).textContent;
          const n = $$(".content-card", s).length;
          const chip = document.createElement("span");
          chip.className = "chip";
          chip.textContent = `${t} · ${n}`;
          chips.appendChild(chip);
        });
      }
    }

    // rows
    $$(".content-section").forEach((sec) => {
      const grp = sec.dataset.group;
      let show;
      if (searching) show = false;
      else if (onHome) show = grp === "mylist" ? myList.length > 0 : true;
      else show = v.groups.includes(grp) && (grp !== "mylist" || myList.length > 0);
      sec.hidden = !show;
    });
    $("#emptyList").hidden = !(view === "mylist" && !searching && myList.length === 0);
    $("#searchResults").hidden = !searching;
  }

  function setView(name) {
    view = name;
    query = "";
    $("#searchInput").value = "";
    $("#searchBox").classList.remove("open");
    $$(".nav-link").forEach((l) => l.classList.toggle("active", l.dataset.view === name));
    $("#navLinks").classList.remove("show");
    applyView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $$(".nav-link").forEach((link) =>
    link.addEventListener("click", (e) => { e.preventDefault(); setView(link.dataset.view); })
  );
  $(".logo").addEventListener("click", (e) => { e.preventDefault(); setView("home"); });
  $("#browseToggle").addEventListener("click", () => $("#navLinks").classList.toggle("show"));

  // ===================== SEARCH RESULTS =====================
  const searchBox = $("#searchBox");
  const searchInput = $("#searchInput");
  $("#searchBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    searchBox.classList.toggle("open");
    if (searchBox.classList.contains("open")) searchInput.focus();
  });

  function performSearch() {
    query = searchInput.value.trim();
    const q = query.toLowerCase();
    const grid = $("#resultsGrid");
    grid.innerHTML = "";

    if (q) {
      const matches = baseCards.filter((card) => {
        const hay = `${card.dataset.title} ${card.dataset.genres} ${card.dataset.category} ${card.dataset.rating}`.toLowerCase();
        return hay.includes(q);
      });

      matches.forEach((card) => {
        const d = cardData(card);
        const item = document.createElement("div");
        item.className = "result-item";
        const clone = card.cloneNode(true);
        clone.classList.remove("img-error");
        item.appendChild(clone);
        const meta = document.createElement("div");
        meta.className = "result-meta";
        meta.innerHTML = `<strong></strong>
          <div class="line"><span class="match"></span><span class="info-badge"></span><span class="info-badge">HD</span></div>
          <div class="line genres"></div><div class="cat"></div>`;
        $("strong", meta).textContent = d.title;
        $(".match", meta).textContent = d.match;
        $(".info-badge", meta).textContent = d.rating;
        $(".genres", meta).textContent = d.genres;
        $(".cat", meta).textContent = `Section: ${d.category}`;
        item.appendChild(meta);
        grid.appendChild(item);
        bindCard(clone);
      });

      $("#resultsQuery").textContent = `“${query}”`;
      $("#resultsCount").textContent = matches.length ? `${matches.length} title${matches.length === 1 ? "" : "s"} found` : "";
      $("#noResults").hidden = matches.length > 0;
      refreshListIcons();
    }
    applyView();
    if (q) window.scrollTo({ top: 0 });
  }
  searchInput.addEventListener("input", performSearch);
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { searchInput.value = ""; performSearch(); searchBox.classList.remove("open"); }
  });
  $$("#noResults .chip").forEach((chip) =>
    chip.addEventListener("click", () => { searchInput.value = chip.dataset.q; performSearch(); })
  );

  renderMyList();
});
