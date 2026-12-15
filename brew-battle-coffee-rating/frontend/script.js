(function () {
  "use strict";

  // Resolve API_BASE_URL cleanly:
  // 1. Local development (localhost / 127.0.0.1) points to local Flask server on port 5000.
  // 2. Deployed Netlify environment reads <meta name="api-base-url" content="..."> from index.html.
  function resolveApiBaseUrl() {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://127.0.0.1:5000";
    }
    const meta = document.querySelector('meta[name="api-base-url"]');
    const configured = meta ? meta.getAttribute("content") : "";
    return (configured || "").replace(/\/+$/, "");
  }

  const API_BASE_URL = resolveApiBaseUrl();

  const COFFEE_METADATA = {
    Cappuccino: {
      image: "./assets/cappuccino.jpg",
      notes: "Velvety microfoam, double espresso, and delicate cocoa dusting."
    },
    Espresso: {
      image: "./assets/espresso.jpg",
      notes: "Rich single-origin extraction crowned with golden tiger-striped crema."
    },
    Latte: {
      image: "./assets/latte.jpg",
      notes: "Silky steamed milk folded smoothly over balanced espresso."
    },
    Mocha: {
      image: "./assets/mocha.jpg",
      notes: "Dark artisan chocolate melted into espresso and steamed cream."
    },
    Americano: {
      image: "./assets/americano.jpg",
      notes: "Crisp hot water poured beneath aromatic espresso for clean depth."
    },
    Macchiato: {
      image: "./assets/macchiato.jpg",
      notes: "Bold espresso shot marked with a spoonful of sweet microfoam."
    }
  };

  let items = [];
  let searchQuery = "";
  let inFlightCountById = {};

  // DOM Elements
  const coffeeGridEl = document.getElementById("coffee-grid");
  const loadingGridEl = document.getElementById("loading-grid");
  const errorBannerEl = document.getElementById("error-banner");
  const errorBannerMsgEl = document.getElementById("error-banner-msg");
  const emptyStateEl = document.getElementById("empty-state");
  const emptyDescEl = document.getElementById("empty-desc");
  const resultsMetaEl = document.getElementById("results-meta");

  const searchInputEl = document.getElementById("search-input");
  const clearSearchBtn = document.getElementById("clear-search-btn");
  const retryBtn = document.getElementById("retry-btn");
  const refreshBtn = document.getElementById("refresh-btn");

  const heroTotalVotesEl = document.getElementById("hero-total-votes");
  const heroLeaderNameEl = document.getElementById("hero-leader-name");
  const heroContenderCountEl = document.getElementById("hero-contender-count");

  const spotlightImgEl = document.getElementById("spotlight-img");
  const spotlightKickerEl = document.getElementById("spotlight-kicker");
  const spotlightNameEl = document.getElementById("spotlight-name");
  const spotlightVotesEl = document.getElementById("spotlight-votes");
  const spotlightVoteBtn = document.getElementById("spotlight-vote-btn");

  const top3ListEl = document.getElementById("top3-list");
  const analyticsTotalEl = document.getElementById("analytics-total");
  const analyticsShareEl = document.getElementById("analytics-share");
  const analyticsMarginEl = document.getElementById("analytics-margin");
  const analyticsBarsEl = document.getElementById("analytics-bars");

  const toastContainerEl = document.getElementById("toast-container");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabelEl = document.getElementById("theme-label");
  const themeIconEl = document.getElementById("theme-icon");
  const mobileMenuBtn = document.getElementById("mobile-menu-toggle");
  const mobileNavEl = document.getElementById("mobile-nav");

  function getMetaForCoffee(name) {
    return (
      COFFEE_METADATA[name] || {
        image: "./assets/espresso.jpg",
        notes: "Signature house-roasted coffee contender."
      }
    );
  }

  function sortItemsByVotes(list) {
    return list.slice().sort(function (a, b) {
      if (b.votes !== a.votes) {
        return b.votes - a.votes;
      }
      return a.id - b.id;
    });
  }

  function showToast(message, type) {
    const toast = document.createElement("div");
    toast.className = "toast " + (type === "error" ? "toast-error" : "toast-success");
    toast.setAttribute("role", type === "error" ? "alert" : "status");

    const textSpan = document.createElement("span");
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    toastContainerEl.appendChild(toast);

    window.setTimeout(function () {
      toast.remove();
    }, 3200);
  }

  // Theme Switch (UI preference stored locally; never used for votes)
  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    themeLabelEl.textContent = isDark ? "Light Mode" : "Dark Mode";
    themeIconEl.textContent = isDark ? "☀" : "☾";
    try {
      window.localStorage.setItem("brew-battle-theme", isDark ? "dark" : "light");
    } catch (_e) {
      // Ignore storage restriction errors
    }
  }

  function initTheme() {
    let saved = "light";
    try {
      const stored = window.localStorage.getItem("brew-battle-theme");
      if (stored === "dark" || stored === "light") {
        saved = stored;
      } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        saved = "dark";
      }
    } catch (_e) {
      saved = "light";
    }
    applyTheme(saved);
  }

  function renderHeroAndSpotlight(sortedItems) {
    const totalVotes = sortedItems.reduce(function (sum, item) {
      return sum + item.votes;
    }, 0);

    heroTotalVotesEl.textContent = String(totalVotes);
    heroContenderCountEl.textContent = String(sortedItems.length);

    if (sortedItems.length === 0) {
      heroLeaderNameEl.textContent = "—";
      spotlightNameEl.textContent = "No coffees loaded";
      spotlightVotesEl.textContent = "0";
      spotlightVoteBtn.disabled = true;
      return;
    }

    const leader = sortedItems[0];
    const meta = getMetaForCoffee(leader.name);
    heroLeaderNameEl.textContent = leader.votes > 0 ? leader.name : "Tied at 0";

    spotlightImgEl.src = meta.image;
    spotlightImgEl.alt = leader.name + " specialty coffee";
    spotlightKickerEl.textContent =
      leader.votes > 0
        ? "Rank #1 · Coffee Champion"
        : "Rank #1 · Opening Contender";
    spotlightNameEl.textContent = leader.name;
    spotlightVotesEl.textContent = String(leader.votes);
    spotlightVoteBtn.textContent = "Vote for " + leader.name;
    spotlightVoteBtn.disabled = false;
    spotlightVoteBtn.onclick = function () {
      handleVote(leader.id);
    };
  }

  function renderLeaderboardAndAnalytics(sortedItems) {
    const totalVotes = sortedItems.reduce(function (sum, item) {
      return sum + item.votes;
    }, 0);

    // Clear safely
    top3ListEl.textContent = "";
    analyticsBarsEl.textContent = "";

    const top3 = sortedItems.slice(0, 3);
    top3.forEach(function (item, index) {
      const isChampion = index === 0 && item.votes > 0;
      const meta = getMetaForCoffee(item.name);
      const share = totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;

      const row = document.createElement("div");
      row.className = "podium-item" + (isChampion ? " is-champion" : "");

      const rank = document.createElement("span");
      rank.className = "podium-rank tabular-nums";
      rank.textContent = "#" + (index + 1);

      const thumb = document.createElement("img");
      thumb.className = "podium-thumb";
      thumb.src = meta.image;
      thumb.alt = item.name;
      thumb.setAttribute("referrerpolicy", "no-referrer");

      const info = document.createElement("div");
      info.className = "podium-info";

      const nameRow = document.createElement("div");
      nameRow.className = "podium-name-row";

      const nameEl = document.createElement("span");
      nameEl.className = "podium-name";
      nameEl.textContent = item.name;
      nameRow.appendChild(nameEl);

      if (isChampion) {
        const badge = document.createElement("span");
        badge.className = "champion-label";
        badge.textContent = "★ Champion";
        nameRow.appendChild(badge);
      }

      const sub = document.createElement("div");
      sub.className = "podium-sub";
      sub.textContent = share + "% of all votes";

      info.appendChild(nameRow);
      info.appendChild(sub);

      const votesWrap = document.createElement("div");
      votesWrap.className = "podium-votes";

      const voteNum = document.createElement("span");
      voteNum.className = "podium-vote-num tabular-nums";
      voteNum.textContent = String(item.votes);

      const voteWord = document.createElement("span");
      voteWord.className = "podium-vote-word";
      voteWord.textContent = item.votes === 1 ? "vote" : "votes";

      votesWrap.appendChild(voteNum);
      votesWrap.appendChild(voteWord);

      row.appendChild(rank);
      row.appendChild(thumb);
      row.appendChild(info);
      row.appendChild(votesWrap);
      top3ListEl.appendChild(row);
    });

    // Analytics KPIs
    const leaderVotes = sortedItems.length > 0 ? sortedItems[0].votes : 0;
    const runnerUpVotes = sortedItems.length > 1 ? sortedItems[1].votes : 0;
    const leaderShare = totalVotes > 0 ? Math.round((leaderVotes / totalVotes) * 100) : 0;
    const leadMargin = leaderVotes - runnerUpVotes;

    analyticsTotalEl.textContent = String(totalVotes);
    analyticsShareEl.textContent = leaderShare + "%";
    analyticsMarginEl.textContent = "+" + leadMargin;

    sortedItems.forEach(function (item) {
      const pct = totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;

      const barRow = document.createElement("div");
      barRow.className = "bar-row";

      const labelRow = document.createElement("div");
      labelRow.className = "bar-label-row";

      const nameEl = document.createElement("span");
      nameEl.className = "bar-name";
      nameEl.textContent = item.name;

      const statsEl = document.createElement("span");
      statsEl.className = "bar-stats tabular-nums";
      statsEl.textContent = item.votes + " (" + pct + "%)";

      labelRow.appendChild(nameEl);
      labelRow.appendChild(statsEl);

      const track = document.createElement("div");
      track.className = "bar-track";

      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.width = pct + "%";

      track.appendChild(fill);
      barRow.appendChild(labelRow);
      barRow.appendChild(track);
      analyticsBarsEl.appendChild(barRow);
    });
  }

  function renderCoffeeGrid(sortedItems) {
    coffeeGridEl.textContent = "";

    const totalVotes = sortedItems.reduce(function (sum, item) {
      return sum + item.votes;
    }, 0);
    const leaderId = sortedItems.length > 0 && sortedItems[0].votes > 0 ? sortedItems[0].id : null;

    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? sortedItems.filter(function (item) {
          return item.name.toLowerCase().includes(query);
        })
      : sortedItems;

    if (sortedItems.length > 0 && filtered.length === 0) {
      emptyStateEl.hidden = false;
      emptyDescEl.textContent = 'No coffee items matched "' + searchQuery.trim() + '".';
      resultsMetaEl.textContent = "0 of " + sortedItems.length + " coffees shown";
      return;
    }

    emptyStateEl.hidden = true;
    resultsMetaEl.textContent =
      query
        ? filtered.length + " of " + sortedItems.length + " coffees shown"
        : "Sorted by highest votes";

    filtered.forEach(function (item) {
      const rankIndex = sortedItems.findIndex(function (x) {
        return x.id === item.id;
      });
      const isLeader = item.id === leaderId;
      const share = totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;
      const meta = getMetaForCoffee(item.name);

      const card = document.createElement("article");
      card.className = "coffee-card" + (isLeader ? " is-leader" : "");
      card.setAttribute("data-coffee-id", String(item.id));

      const media = document.createElement("div");
      media.className = "card-media";

      const img = document.createElement("img");
      img.src = meta.image;
      img.alt = item.name + " coffee";
      img.setAttribute("referrerpolicy", "no-referrer");
      img.addEventListener("error", function () {
        media.textContent = "";
        const fallback = document.createElement("div");
        fallback.className = "card-fallback";
        fallback.textContent = item.name;
        media.appendChild(fallback);
      });
      media.appendChild(img);

      const body = document.createElement("div");
      body.className = "card-body";

      const metaLine = document.createElement("div");
      metaLine.className = "card-meta";

      const rankText = document.createElement("span");
      rankText.className = "tabular-nums";
      rankText.textContent = "Rank #" + (rankIndex + 1);
      metaLine.appendChild(rankText);

      const sep1 = document.createElement("span");
      sep1.setAttribute("aria-hidden", "true");
      sep1.textContent = "·";
      metaLine.appendChild(sep1);

      const shareText = document.createElement("span");
      shareText.className = "tabular-nums";
      shareText.textContent = share + "% share";
      metaLine.appendChild(shareText);

      if (isLeader) {
        const sep2 = document.createElement("span");
        sep2.setAttribute("aria-hidden", "true");
        sep2.textContent = "·";
        metaLine.appendChild(sep2);

        const champText = document.createElement("span");
        champText.className = "card-meta-leader";
        champText.textContent = "Coffee Champion";
        metaLine.appendChild(champText);
      }

      const title = document.createElement("h3");
      title.className = "card-title";
      title.textContent = item.name;

      const notes = document.createElement("p");
      notes.className = "card-notes";
      notes.textContent = meta.notes;

      const footer = document.createElement("div");
      footer.className = "card-footer";

      const countWrap = document.createElement("div");
      countWrap.className = "vote-count-wrap";

      const countVal = document.createElement("strong");
      countVal.className = "vote-count-val tabular-nums";
      countVal.textContent = String(item.votes);

      const countLabel = document.createElement("span");
      countLabel.className = "vote-count-label";
      countLabel.textContent = item.votes === 1 ? "database vote" : "database votes";

      countWrap.appendChild(countVal);
      countWrap.appendChild(countLabel);

      const voteBtn = document.createElement("button");
      voteBtn.type = "button";
      voteBtn.className = "btn-primary vote-btn";
      const pending = inFlightCountById[item.id] || 0;
      voteBtn.textContent = pending > 0 ? "Voting..." : "Vote";
      voteBtn.addEventListener("click", function () {
        handleVote(item.id);
      });

      footer.appendChild(countWrap);
      footer.appendChild(voteBtn);

      body.appendChild(metaLine);
      body.appendChild(title);
      body.appendChild(notes);
      body.appendChild(footer);

      card.appendChild(media);
      card.appendChild(body);
      coffeeGridEl.appendChild(card);
    });
  }

  function renderAll() {
    const sorted = sortItemsByVotes(items);
    renderHeroAndSpotlight(sorted);
    renderLeaderboardAndAnalytics(sorted);
    renderCoffeeGrid(sorted);
  }

  async function fetchItems() {
    errorBannerEl.hidden = true;
    if (items.length === 0) {
      loadingGridEl.hidden = false;
    }

    try {
      const response = await fetch(API_BASE_URL + "/items", {
        method: "GET",
        headers: { Accept: "application/json" }
      });

      if (!response.ok) {
        throw new Error("Server returned HTTP " + response.status);
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Unexpected response format from /items");
      }

      items = data.map(function (entry) {
        return {
          id: Number(entry.id),
          name: String(entry.name),
          votes: Number(entry.votes)
        };
      });

      loadingGridEl.hidden = true;
      renderAll();
    } catch (err) {
      loadingGridEl.hidden = true;
      errorBannerEl.hidden = false;
      errorBannerMsgEl.textContent =
        err instanceof Error
          ? err.message + ". Verify your Flask backend URL and connection."
          : "Network error while fetching coffee standings.";
      showToast("Failed to load coffee standings from server.", "error");
    }
  }

  async function handleVote(itemId) {
    inFlightCountById[itemId] = (inFlightCountById[itemId] || 0) + 1;

    try {
      const response = await fetch(API_BASE_URL + "/items/" + encodeURIComponent(itemId) + "/vote", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        }
      });

      const payload = await response.json().catch(function () {
        return {};
      });

      if (!response.ok) {
        const errMsg = payload.error || "Vote failed (HTTP " + response.status + ")";
        throw new Error(errMsg);
      }

      // Update ONLY from authoritative server response
      const updated = {
        id: Number(payload.id),
        name: String(payload.name),
        votes: Number(payload.votes)
      };

      const existingIdx = items.findIndex(function (x) {
        return x.id === updated.id;
      });
      if (existingIdx >= 0) {
        items[existingIdx] = updated;
      } else {
        items.push(updated);
      }

      renderAll();
      showToast("Vote recorded for " + updated.name + " (" + updated.votes + " votes).", "success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Network error while casting vote.";
      showToast(message, "error");
    } finally {
      inFlightCountById[itemId] = Math.max(0, (inFlightCountById[itemId] || 1) - 1);
    }
  }

  // Event Wiring
  themeToggleBtn.addEventListener("click", function () {
    const currentlyDark = document.documentElement.classList.contains("dark");
    applyTheme(currentlyDark ? "light" : "dark");
  });

  mobileMenuBtn.addEventListener("click", function () {
    const isHidden = mobileNavEl.hidden;
    mobileNavEl.hidden = !isHidden;
    mobileMenuBtn.setAttribute("aria-expanded", String(isHidden));
  });

  mobileNavEl.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      mobileNavEl.hidden = true;
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  searchInputEl.addEventListener("input", function (e) {
    searchQuery = e.target.value || "";
    renderCoffeeGrid(sortItemsByVotes(items));
  });

  clearSearchBtn.addEventListener("click", function () {
    searchQuery = "";
    searchInputEl.value = "";
    renderCoffeeGrid(sortItemsByVotes(items));
  });

  retryBtn.addEventListener("click", fetchItems);
  refreshBtn.addEventListener("click", fetchItems);

  // Boot
  initTheme();
  fetchItems();
})();
