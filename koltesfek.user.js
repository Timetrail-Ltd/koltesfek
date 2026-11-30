// @updateURL    https://raw.githubusercontent.com/Timetrail-Ltd/koltesfek/refs/heads/main/koltesfek.user.js
// @downloadURL  https://raw.githubusercontent.com/Timetrail-Ltd/koltesfek/refs/heads/main/koltesfek.user.js
// ==UserScript==
// @name         Költésfék
// @namespace    https://timetrail.hu
// @version      1.0.2
// @description  Magyar nyelvű költéscsökkentő Safari iOS-re és asztali böngészőkre: pénztár-megszakító képernyő, 48 órás kívánságlista, munkaóra-átváltás, időblokk és megtakarítás-számláló. 100% helyi adattárolás. Készítette: Timetrail Ltd.
// @author       Timetrail Ltd.
// @homepageURL  https://timetrail.hu
// @match        https://*.alza.hu/*
// @match        https://*.emag.hu/*
// @match        https://*.temu.com/*
// @match        https://*.mediamarkt.hu/*
// @match        https://*.pepita.hu/*
// @match        https://*.arukereso.hu/*
// @match        https://*.jofogas.hu/*
// @match        https://*.vatera.hu/*
// @match        https://*.shein.com/*
// @match        https://*.aliexpress.com/*
// @match        https://*.amazon.de/*
// @match        https://*.ebay.com/*
// @match        https://*.ebay.de/*
// @match        https://*.ebay.co.uk/*
// @match        https://*.steampowered.com/*
// @match        https://*.wolt.com/*
// @match        https://*.foodora.hu/*
// @match        https://*.kifli.hu/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// ==/UserScript==

/*
 * Költésfék – Safari iOS (Userscripts) & Tampermonkey/Violentmonkey kiadás
 * Fejlesztő: Timetrail Ltd. (https://timetrail.hu)
 * Adatvédelem: 0 külső hálózati kérés, 100% helyi adattárolás a böngészőben.
 *
 * Automatikus GitHub frissítéshez add hozzá ezt a két sort a fenti ==UserScript== blokkhoz
 * (a FELHASZNALONEV és REPO cseréjével):
 *   // @updateURL    https://raw.githubusercontent.com/FELHASZNALONEV/REPO/main/koltesfek.user.js
 *   // @downloadURL  https://raw.githubusercontent.com/FELHASZNALONEV/REPO/main/koltesfek.user.js
 *
 * Saját webshop hozzáadásához vegyél fel egy új @match sort a ==UserScript== blokkba, pl.:
 *   // @match        https://*.libri.hu/*
 * majd add hozzá a domaint a Költésfék -> Beállítások -> Saját oldal hozzáadása részben is.
 */

(function () {
  "use strict";

  if (window.top !== window.self) {
    return;
  }
  if (window.__koltesfekUserscriptLoaded) {
    return;
  }
  window.__koltesfekUserscriptLoaded = true;

  var VERSION = "1.0.2";
  var STORAGE_KEY = "koltesfek_userscript_state_v1";
  var PASS_DURATION_MS = 15 * 60 * 1000;
  var OVERLAY_HOST_ID = "koltesfek-overlay-host";
  var DASHBOARD_HOST_ID = "koltesfek-dashboard-host";
  var FAB_HOST_ID = "koltesfek-fab-host";

  // =========================================================================
  // 1. KÖZÖS LOGIKAI MODUL (Árfelismerés, munkaóra, időblokk, 48h kívánságlista)
  // =========================================================================
  var Core = (function () {
  "use strict";

  var DEFAULT_SHOPS = [
    {
      id: "alza",
      name: "Alza.hu",
      domains: ["alza.hu"],
      checkoutPatterns: ["/order", "/order1", "/order2", "/order3", "/checkout", "/kosar", "/cart", "/basket"]
    },
    {
      id: "emag",
      name: "eMAG.hu",
      domains: ["emag.hu"],
      checkoutPatterns: ["/cart/checkout", "/cart/products", "/checkout", "/cart"]
    },
    {
      id: "temu",
      name: "Temu",
      domains: ["temu.com"],
      checkoutPatterns: ["/checkout", "/bgt_checkout", "/order_checkout", "/cart", "/shopping_cart"]
    },
    {
      id: "mediamarkt",
      name: "Media Markt",
      domains: ["mediamarkt.hu"],
      checkoutPatterns: ["/checkout", "/kosar", "/cart", "/payment", "ordercalculate"]
    },
    {
      id: "pepita",
      name: "Pepita",
      domains: ["pepita.hu"],
      checkoutPatterns: ["/checkout", "/penztar", "/kosar", "/cart", "/rendeles"]
    },
    {
      id: "arukereso",
      name: "Árukereső",
      domains: ["arukereso.hu"],
      checkoutPatterns: ["/kosar", "/checkout", "/penztar", "/megrendeles", "/cart", "/order"]
    },
    {
      id: "jofogas",
      name: "Jófogás",
      domains: ["jofogas.hu"],
      checkoutPatterns: ["/checkout", "/hazhozszallitas", "/szallitas", "/fizetes", "/rendeles", "/vasarlas", "/cart"]
    },
    {
      id: "vatera",
      name: "Vatera",
      domains: ["vatera.hu"],
      checkoutPatterns: ["/checkout", "/kosar", "/cart", "/vasarlas", "/licitalas", "/buy", "/bid", "/fizetes", "/order"]
    },
    {
      id: "shein",
      name: "Shein",
      domains: ["shein.com"],
      checkoutPatterns: ["/checkout", "/cart", "/order/checkout", "/pwa/checkout"]
    },
    {
      id: "aliexpress",
      name: "AliExpress",
      domains: ["aliexpress.com"],
      checkoutPatterns: ["/checkout", "/p/trade/confirm", "/order/confirm", "/p/shoppingcart", "/cart"]
    },
    {
      id: "amazon_de",
      name: "Amazon.de",
      domains: ["amazon.de"],
      checkoutPatterns: ["/gp/buy", "/checkout", "/gp/cart", "/cart", "/spc/", "/payselect"]
    },
    {
      id: "ebay",
      name: "eBay",
      domains: ["ebay.com", "ebay.de", "ebay.co.uk"],
      checkoutPatterns: ["/checkout", "/rxo", "/xo", "/cart", "/sc/view", "/pay"]
    },
    {
      id: "steam",
      name: "Steam",
      domains: ["steampowered.com"],
      checkoutPatterns: ["/checkout", "/cart"]
    },
    {
      id: "wolt",
      name: "Wolt",
      domains: ["wolt.com"],
      checkoutPatterns: ["/checkout", "/order", "/cart", "/payment"]
    },
    {
      id: "foodora",
      name: "Foodora",
      domains: ["foodora.hu"],
      checkoutPatterns: ["/checkout", "/cart", "/payment", "/order"]
    },
    {
      id: "kifli",
      name: "Kifli",
      domains: ["kifli.hu"],
      checkoutPatterns: ["/checkout", "/pokladna", "/penztar", "/kosar", "/cart", "/objednavka", "/rendeles"]
    }
  ];

  function buildDefaultEnabledShops() {
    var map = {};
    for (var i = 0; i < DEFAULT_SHOPS.length; i++) {
      map[DEFAULT_SHOPS[i].id] = true;
    }
    return map;
  }

  function getDefaultSettings() {
    return {
      hourlyWageHuf: 3000,
      eurRate: 400,
      usdRate: 370,
      waitSeconds: 20,
      wishlistHours: 48,
      paydayDay: 10,
      timeBlock: {
        enabled: true,
        start: "22:00",
        end: "07:00"
      },
      savingsGoalName: "Vésztartalék",
      savingsGoalAmountHuf: 200000,
      enabledShops: buildDefaultEnabledShops(),
      customSites: []
    };
  }

  function getDefaultState(nowMs) {
    var ts = typeof nowMs === "number" ? nowMs : Date.now();
    return {
      settings: getDefaultSettings(),
      wishlist: [],
      history: [],
      passes: {},
      installedAt: ts
    };
  }

  function mergeSettings(rawSettings) {
    var def = getDefaultSettings();
    if (!rawSettings || typeof rawSettings !== "object") {
      return def;
    }
    var merged = {
      hourlyWageHuf: toPositiveNumber(rawSettings.hourlyWageHuf, def.hourlyWageHuf),
      eurRate: toPositiveNumber(rawSettings.eurRate, def.eurRate),
      usdRate: toPositiveNumber(rawSettings.usdRate, def.usdRate),
      waitSeconds: clampInt(rawSettings.waitSeconds, 5, 300, def.waitSeconds),
      wishlistHours: clampInt(rawSettings.wishlistHours, 1, 720, def.wishlistHours),
      paydayDay: clampInt(rawSettings.paydayDay, 1, 31, def.paydayDay),
      timeBlock: {
        enabled: rawSettings.timeBlock && typeof rawSettings.timeBlock.enabled === "boolean"
          ? rawSettings.timeBlock.enabled
          : def.timeBlock.enabled,
        start: rawSettings.timeBlock && isValidTimeStr(rawSettings.timeBlock.start)
          ? rawSettings.timeBlock.start
          : def.timeBlock.start,
        end: rawSettings.timeBlock && isValidTimeStr(rawSettings.timeBlock.end)
          ? rawSettings.timeBlock.end
          : def.timeBlock.end
      },
      savingsGoalName: typeof rawSettings.savingsGoalName === "string" && rawSettings.savingsGoalName.trim()
        ? rawSettings.savingsGoalName.trim().slice(0, 80)
        : def.savingsGoalName,
      savingsGoalAmountHuf: toNonNegativeNumber(rawSettings.savingsGoalAmountHuf, def.savingsGoalAmountHuf),
      enabledShops: buildDefaultEnabledShops(),
      customSites: Array.isArray(rawSettings.customSites) ? sanitizeCustomSites(rawSettings.customSites) : []
    };
    if (rawSettings.enabledShops && typeof rawSettings.enabledShops === "object") {
      for (var i = 0; i < DEFAULT_SHOPS.length; i++) {
        var sid = DEFAULT_SHOPS[i].id;
        if (typeof rawSettings.enabledShops[sid] === "boolean") {
          merged.enabledShops[sid] = rawSettings.enabledShops[sid];
        }
      }
    }
    return merged;
  }

  function sanitizeCustomSites(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || typeof item !== "object") continue;
      var domain = normalizeDomain(item.domain);
      if (!domain) continue;
      var patterns = Array.isArray(item.patterns) && item.patterns.length > 0
        ? item.patterns.map(function (p) { return String(p).trim().toLowerCase(); }).filter(Boolean)
        : ["/checkout", "/penztar", "/kosar", "/cart", "/rendeles", "/order"];
      out.push({
        id: typeof item.id === "string" && item.id ? item.id : "custom_" + domain.replace(/[^a-z0-9]/g, "_"),
        name: typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 60) : domain,
        domain: domain,
        patterns: patterns,
        enabled: typeof item.enabled === "boolean" ? item.enabled : true
      });
    }
    return out;
  }

  function normalizeDomain(input) {
    if (typeof input !== "string") return "";
    var s = input.trim().toLowerCase();
    s = s.replace(/^https?:\/\//, "");
    s = s.split("/")[0];
    s = s.split(":")[0];
    s = s.replace(/^www\./, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(s)) {
      return "";
    }
    return s;
  }

  function toPositiveNumber(val, fallback) {
    var n = Number(val);
    return isFinite(n) && n > 0 ? n : fallback;
  }

  function toNonNegativeNumber(val, fallback) {
    var n = Number(val);
    return isFinite(n) && n >= 0 ? n : fallback;
  }

  function clampInt(val, min, max, fallback) {
    var n = parseInt(val, 10);
    if (!isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function isValidTimeStr(str) {
    return typeof str === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(str);
  }

  function parseTimeToMinutes(timeStr) {
    if (!isValidTimeStr(timeStr)) return null;
    var parts = timeStr.split(":");
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }

  /**
   * Checks whether a given Date is inside the configured time block.
   * Properly handles overnight blocks crossing midnight (e.g. 22:00 -> 07:00).
   */
  function isWithinTimeBlock(timeBlock, dateObj) {
    if (!timeBlock || !timeBlock.enabled) {
      return { active: false, minutesUntilUnlock: 0, unlockTime: "" };
    }
    var startMin = parseTimeToMinutes(timeBlock.start);
    var endMin = parseTimeToMinutes(timeBlock.end);
    if (startMin === null || endMin === null || startMin === endMin) {
      return { active: false, minutesUntilUnlock: 0, unlockTime: "" };
    }
    var d = dateObj instanceof Date ? dateObj : new Date();
    var nowMin = d.getHours() * 60 + d.getMinutes();

    var active = false;
    var minutesUntilUnlock = 0;

    if (startMin < endMin) {
      // Same-day block, e.g. 09:00 - 17:00
      if (nowMin >= startMin && nowMin < endMin) {
        active = true;
        minutesUntilUnlock = endMin - nowMin;
      }
    } else {
      // Overnight block crossing midnight, e.g. 22:00 - 07:00
      if (nowMin >= startMin) {
        active = true;
        minutesUntilUnlock = (24 * 60 - nowMin) + endMin;
      } else if (nowMin < endMin) {
        active = true;
        minutesUntilUnlock = endMin - nowMin;
      }
    }

    return {
      active: active,
      minutesUntilUnlock: minutesUntilUnlock,
      unlockTime: timeBlock.end
    };
  }

  function formatMinutesDuration(totalMinutes) {
    var mins = Math.max(0, Math.round(totalMinutes));
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    if (h > 0 && m > 0) return h + " óra " + m + " perc";
    if (h > 0) return h + " óra";
    return m + " perc";
  }

  /**
   * Parses numeric text in Hungarian, European, and US styles into a JS number.
   */
  function parseNumberString(raw) {
    if (typeof raw !== "string") return NaN;
    var cleaned = raw
      .replace(/[\u00A0\u202F\u2009\s']/g, "")
      .replace(/,-$/, "")
      .replace(/\.–$/, "")
      .replace(/,-$/, "");

    if (!cleaned || !/\d/.test(cleaned)) return NaN;

    var hasDot = cleaned.indexOf(".") !== -1;
    var hasComma = cleaned.indexOf(",") !== -1;

    if (hasDot && hasComma) {
      var lastDot = cleaned.lastIndexOf(".");
      var lastComma = cleaned.lastIndexOf(",");
      if (lastComma > lastDot) {
        // European: 1.299,50
        cleaned = cleaned.replace(/\./g, "").replace(",", ".");
      } else {
        // US: 1,299.50
        cleaned = cleaned.replace(/,/g, "");
      }
    } else if (hasDot) {
      var dotParts = cleaned.split(".");
      if (dotParts.length > 2) {
        // Multiple dots: 1.299.990
        cleaned = dotParts.join("");
      } else {
        // Single dot: if 3 digits follow and integer part > 0, treat as thousands separator (12.990)
        if (dotParts[1].length === 3 && dotParts[0].length >= 1 && dotParts[0] !== "0") {
          cleaned = dotParts.join("");
        }
      }
    } else if (hasComma) {
      var commaParts = cleaned.split(",");
      if (commaParts.length > 2) {
        // Multiple commas: 1,299,990
        cleaned = commaParts.join("");
      } else {
        if (commaParts[1].length === 3 && commaParts[0].length >= 1 && commaParts[0] !== "0") {
          cleaned = commaParts.join("");
        } else {
          cleaned = commaParts[0] + "." + commaParts[1];
        }
      }
    }

    var n = Number(cleaned);
    return isFinite(n) && n >= 0 ? n : NaN;
  }

  /**
   * Extracts all prices (HUF, EUR, USD) from arbitrary text and converts them to HUF.
   */
  function parsePricesFromText(text, rates) {
    if (typeof text !== "string" || !text.trim()) return [];
    var eurRate = rates && rates.eurRate > 0 ? Number(rates.eurRate) : 400;
    var usdRate = rates && rates.usdRate > 0 ? Number(rates.usdRate) : 370;

    var results = [];
    var numCore = "(?:\\d{1,3}(?:[\\s\\u00A0\\u202F.,]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?(?:,-)?";

    var patterns = [
      // HUF suffix: 12 990 Ft, 12.990 Ft, 1 299 990 HUF, 12 990,- Ft
      {
        currency: "HUF",
        regex: new RegExp("(" + numCore + ")\\s*(?:Ft|HUF|forint)\\b", "gi"),
        group: 1
      },
      // EUR suffix: 49,99 €, 1 299,50 EUR
      {
        currency: "EUR",
        regex: new RegExp("(" + numCore + ")\\s*(?:€|EUR\\b)", "gi"),
        group: 1
      },
      // USD suffix: 29.99 $, 29.99 USD
      {
        currency: "USD",
        regex: new RegExp("(" + numCore + ")\\s*(?:\\$|USD\\b)", "gi"),
        group: 1
      },
      // HUF prefix: Ft 12 990, HUF 12990
      {
        currency: "HUF",
        regex: new RegExp("\\b(?:Ft|HUF)\\s*(" + numCore + ")", "gi"),
        group: 1
      },
      // EUR prefix: €49.99, EUR 49,99
      {
        currency: "EUR",
        regex: new RegExp("(?:€|\\bEUR)\\s*(" + numCore + ")", "gi"),
        group: 1
      },
      // USD prefix: $29.99, US $19.99, USD 120
      {
        currency: "USD",
        regex: new RegExp("(?:US\\s*\\$|\\$|\\bUSD)\\s*(" + numCore + ")", "gi"),
        group: 1
      }
    ];

    var usedSpans = [];
    function overlapsUsed(start, end) {
      for (var s = 0; s < usedSpans.length; s++) {
        if (start < usedSpans[s][1] && end > usedSpans[s][0]) {
          return true;
        }
      }
      return false;
    }

    for (var p = 0; p < patterns.length; p++) {
      var pat = patterns[p];
      var match;
      while ((match = pat.regex.exec(text)) !== null) {
        var mStart = match.index;
        var mEnd = mStart + match[0].length;
        if (overlapsUsed(mStart, mEnd)) continue;

        var rawNum = match[pat.group];
        var val = parseNumberString(rawNum);
        if (!isFinite(val) || val <= 0) continue;

        var rate = pat.currency === "EUR" ? eurRate : (pat.currency === "USD" ? usdRate : 1);
        var amountHuf = Math.round(val * rate);
        if (amountHuf < 50 || amountHuf > 100000000) continue;

        usedSpans.push([mStart, mEnd]);
        results.push({
          raw: match[0].trim(),
          amount: val,
          currency: pat.currency,
          amountHuf: amountHuf,
          index: mStart
        });
      }
    }

    return results;
  }

  /**
   * Picks the best candidate total price from an array of parsed prices or text.
   */
  function extractBestPrice(text, rates) {
    var prices = parsePricesFromText(text, rates);
    if (prices.length === 0) return null;

    var priorityKeywords = [
      "fizetendő", "végösszeg", "összesen", "teljes összeg", "rendelés összege",
      "grand total", "order total", "total to pay", "gesamtbetrag", "summe", "total"
    ];

    var lower = text.toLowerCase();
    var best = null;
    var bestScore = -1;

    for (var i = 0; i < prices.length; i++) {
      var item = prices[i];
      var startCtx = Math.max(0, item.index - 60);
      var endCtx = Math.min(lower.length, item.index + item.raw.length + 25);
      var ctx = lower.slice(startCtx, endCtx);

      var score = 1;
      for (var k = 0; k < priorityKeywords.length; k++) {
        if (ctx.indexOf(priorityKeywords[k]) !== -1) {
          score += 100;
          break;
        }
      }
      if (ctx.indexOf("szállítás") !== -1 || ctx.indexOf("kedvezmény") !== -1 || ctx.indexOf("megtakarítás") !== -1) {
        score -= 30;
      }
      // Prefer larger plausible checkout totals among equal scores
      score += Math.min(50, Math.log10(Math.max(10, item.amountHuf)) * 5);

      if (score > bestScore || (score === bestScore && item.amountHuf > best.amountHuf)) {
        bestScore = score;
        best = item;
      }
    }

    return best;
  }

  /**
   * Converts HUF amount into work hours/minutes/days based on hourly wage.
   */
  function calculateWorkHours(amountHuf, hourlyWageHuf) {
    var amount = Number(amountHuf);
    var wage = Number(hourlyWageHuf);
    if (!isFinite(amount) || amount <= 0 || !isFinite(wage) || wage <= 0) {
      return {
        hours: 0,
        wholeHours: 0,
        minutes: 0,
        workDays: 0,
        formatted: "0 perc"
      };
    }

    var exactHours = amount / wage;
    var totalMinutes = Math.round(exactHours * 60);
    var wholeHours = Math.floor(totalMinutes / 60);
    var minutes = totalMinutes % 60;
    var workDays = Math.floor(wholeHours / 8);
    var remHours = wholeHours % 8;

    var formatted = "";
    if (workDays >= 1) {
      formatted = workDays + " munkanap";
      if (remHours > 0) formatted += " és " + remHours + " óra";
      else if (minutes > 0) formatted += " és " + minutes + " perc";
    } else if (wholeHours > 0 && minutes > 0) {
      formatted = wholeHours + " óra " + minutes + " perc";
    } else if (wholeHours > 0) {
      formatted = wholeHours + " óra";
    } else {
      formatted = Math.max(1, minutes) + " perc";
    }

    return {
      hours: Math.round(exactHours * 100) / 100,
      wholeHours: wholeHours,
      minutes: minutes,
      workDays: workDays,
      formatted: formatted
    };
  }

  function formatHuf(amount) {
    var n = Math.round(Number(amount) || 0);
    var str = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return (n < 0 ? "-" : "") + str + " Ft";
  }

  /**
   * 48-hour (or configured hours) wishlist item creation and expiration checks.
   */
  function createWishlistItem(params, nowMs, wishlistHours) {
    var createdAt = typeof nowMs === "number" ? nowMs : Date.now();
    var hours = clampInt(wishlistHours, 1, 720, 48);
    var expiresAt = createdAt + hours * 60 * 60 * 1000;
    return {
      id: "wl_" + createdAt + "_" + Math.floor(Math.random() * 100000),
      shopId: params.shopId || "unknown",
      shopName: params.shopName || "Webshop",
      title: (params.title || "Mentett termék").trim().slice(0, 140),
      url: params.url || "",
      amountHuf: Math.max(0, Math.round(Number(params.amountHuf) || 0)),
      originalPriceText: params.originalPriceText || "",
      note: (params.note || "").trim().slice(0, 300),
      createdAt: createdAt,
      expiresAt: expiresAt,
      status: "waiting",
      notified: false
    };
  }

  function isWishlistExpired(item, nowMs) {
    if (!item || typeof item.expiresAt !== "number") return false;
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    return now >= item.expiresAt;
  }

  function getWishlistRemaining(item, nowMs) {
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var diffMs = (item && typeof item.expiresAt === "number" ? item.expiresAt : now) - now;
    if (diffMs <= 0) {
      return {
        expired: true,
        remainingMs: 0,
        hours: 0,
        minutes: 0,
        formatted: "Lejárt – dönthetsz!"
      };
    }
    var totalMinutes = Math.ceil(diffMs / 60000);
    var hours = Math.floor(totalMinutes / 60);
    var minutes = totalMinutes % 60;
    return {
      expired: false,
      remainingMs: diffMs,
      hours: hours,
      minutes: minutes,
      formatted: "Még " + formatMinutesDuration(totalMinutes)
    };
  }

  /**
   * Matches a URL against enabled built-in webshops and custom user sites.
   */
  function matchCheckoutUrl(urlStr, settings) {
    if (typeof urlStr !== "string" || !urlStr) return null;
    var parsed;
    try {
      parsed = new URL(urlStr);
    } catch (e) {
      return null;
    }

    var hostname = parsed.hostname.toLowerCase();
    var pathAndQuery = (parsed.pathname + parsed.search + parsed.hash).toLowerCase();
    var cfg = mergeSettings(settings);

    // 1. Check built-in shops
    for (var i = 0; i < DEFAULT_SHOPS.length; i++) {
      var shop = DEFAULT_SHOPS[i];
      if (!cfg.enabledShops[shop.id]) continue;
      if (matchesAnyDomain(hostname, shop.domains)) {
        if (matchesAnyPattern(pathAndQuery, shop.checkoutPatterns)) {
          return {
            matched: true,
            shopId: shop.id,
            shopName: shop.name,
            isCustom: false
          };
        }
        return null;
      }
    }

    // 2. Check custom sites
    for (var j = 0; j < cfg.customSites.length; j++) {
      var custom = cfg.customSites[j];
      if (!custom.enabled) continue;
      if (matchesAnyDomain(hostname, [custom.domain])) {
        if (matchesAnyPattern(pathAndQuery, custom.patterns)) {
          return {
            matched: true,
            shopId: custom.id,
            shopName: custom.name,
            isCustom: true
          };
        }
        return null;
      }
    }

    return null;
  }

  function matchesAnyDomain(hostname, domains) {
    for (var i = 0; i < domains.length; i++) {
      var d = domains[i].toLowerCase();
      if (hostname === d || hostname.endsWith("." + d)) {
        return true;
      }
    }
    return false;
  }

  function matchesAnyPattern(pathAndQuery, patterns) {
    if (!patterns || patterns.length === 0) return true;
    for (var i = 0; i < patterns.length; i++) {
      var pat = String(patterns[i]).toLowerCase().trim();
      if (!pat) continue;
      if (pat === "*" || pathAndQuery.indexOf(pat) !== -1) {
        return true;
      }
    }
    return false;
  }

  /**
   * Local calendar date key YYYY-MM-DD for streak and history grouping.
   */
  function getLocalDateKey(dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date(dateObj || Date.now());
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  /**
   * Payday proximity check: warns within 0..3 days after payday.
   */
  function getPaydayInfo(paydayDay, dateObj) {
    var d = dateObj instanceof Date ? dateObj : new Date();
    var dayOfMonth = d.getDate();
    var pDay = clampInt(paydayDay, 1, 31, 10);

    var diff = dayOfMonth - pDay;
    var isPostPaydayWindow = diff >= 0 && diff <= 3;

    var daysUntilNext;
    if (dayOfMonth <= pDay) {
      daysUntilNext = pDay - dayOfMonth;
    } else {
      var daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      daysUntilNext = (daysInMonth - dayOfMonth) + pDay;
    }

    return {
      isPostPaydayWindow: isPostPaydayWindow,
      daysSincePayday: isPostPaydayWindow ? diff : null,
      daysUntilNext: daysUntilNext
    };
  }

  /**
   * Computes total savings, skipped count, and spend-free day streak.
   */
  function computeStats(state, nowDate) {
    var now = nowDate instanceof Date ? nowDate : new Date();
    var history = Array.isArray(state && state.history) ? state.history : [];
    var wishlist = Array.isArray(state && state.wishlist) ? state.wishlist : [];
    var installedAt = state && typeof state.installedAt === "number" ? state.installedAt : now.getTime();

    var totalSavedHuf = 0;
    var skippedCount = 0;
    var boughtCount = 0;
    var boughtDays = {};

    for (var i = 0; i < history.length; i++) {
      var ev = history[i];
      if (!ev) continue;
      if (ev.type === "skipped") {
        totalSavedHuf += Math.max(0, Number(ev.amountHuf) || 0);
        skippedCount++;
      } else if (ev.type === "bought") {
        boughtCount++;
        var key = ev.dateKey || getLocalDateKey(new Date(ev.timestamp || Date.now()));
        boughtDays[key] = true;
      }
    }

    // Calculate spend-free streak from today backwards until installedAt or a bought day
    var startDay = new Date(installedAt);
    startDay.setHours(0, 0, 0, 0);
    var cursor = new Date(now.getTime());
    cursor.setHours(0, 0, 0, 0);

    var streakDays = 0;
    var safety = 0;
    while (cursor.getTime() >= startDay.getTime() && safety < 3650) {
      var k = getLocalDateKey(cursor);
      if (boughtDays[k]) {
        break;
      }
      streakDays++;
      cursor.setDate(cursor.getDate() - 1);
      safety++;
    }

    var activeWishlist = 0;
    var readyWishlist = 0;
    for (var j = 0; j < wishlist.length; j++) {
      var w = wishlist[j];
      if (!w || w.status !== "waiting") continue;
      if (isWishlistExpired(w, now.getTime())) {
        readyWishlist++;
      } else {
        activeWishlist++;
      }
    }

    var settings = mergeSettings(state && state.settings);
    var goalAmount = settings.savingsGoalAmountHuf;
    var goalPercent = goalAmount > 0 ? Math.min(100, Math.round((totalSavedHuf / goalAmount) * 100)) : 0;

    return {
      totalSavedHuf: totalSavedHuf,
      skippedCount: skippedCount,
      boughtCount: boughtCount,
      spendFreeStreakDays: streakDays,
      activeWishlistCount: activeWishlist,
      readyWishlistCount: readyWishlist,
      goalPercent: goalPercent,
      workHoursSaved: calculateWorkHours(totalSavedHuf, settings.hourlyWageHuf)
    };
  }

  var api = {
    DEFAULT_SHOPS: DEFAULT_SHOPS,
    getDefaultSettings: getDefaultSettings,
    getDefaultState: getDefaultState,
    mergeSettings: mergeSettings,
    normalizeDomain: normalizeDomain,
    isValidTimeStr: isValidTimeStr,
    isWithinTimeBlock: isWithinTimeBlock,
    formatMinutesDuration: formatMinutesDuration,
    parseNumberString: parseNumberString,
    parsePricesFromText: parsePricesFromText,
    extractBestPrice: extractBestPrice,
    calculateWorkHours: calculateWorkHours,
    formatHuf: formatHuf,
    createWishlistItem: createWishlistItem,
    isWishlistExpired: isWishlistExpired,
    getWishlistRemaining: getWishlistRemaining,
    matchCheckoutUrl: matchCheckoutUrl,
    getLocalDateKey: getLocalDateKey,
    getPaydayInfo: getPaydayInfo,
    computeStats: computeStats
  };

  return api;
  })();

  // =========================================================================
  // 2. HELYI, DOMAIN-FÜGGETLEN ADATTÁROLÁS (GM.getValue / GM_getValue / fallback)
  // =========================================================================
  async function storageReadRaw(key) {
    try {
      if (typeof GM !== "undefined" && typeof GM.getValue === "function") {
        return await GM.getValue(key, null);
      }
    } catch (e) {
      // Fallback below
    }
    try {
      if (typeof GM_getValue === "function") {
        return GM_getValue(key, null);
      }
    } catch (e) {
      // Fallback below
    }
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  async function storageWriteRaw(key, valueStr) {
    try {
      if (typeof GM !== "undefined" && typeof GM.setValue === "function") {
        await GM.setValue(key, valueStr);
        return;
      }
    } catch (e) {
      // Fallback below
    }
    try {
      if (typeof GM_setValue === "function") {
        GM_setValue(key, valueStr);
        return;
      }
    } catch (e) {
      // Fallback below
    }
    try {
      window.localStorage.setItem(key, valueStr);
    } catch (e) {
      // Ignore quota/private-mode errors
    }
  }

  function sanitizeHttpUrl(rawUrl) {
    if (typeof rawUrl !== "string") return "";
    var trimmed = rawUrl.trim();
    if (!trimmed) return "";
    try {
      var parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href.slice(0, 2048);
      }
    } catch (e) {
      return "";
    }
    return "";
  }

  function sanitizeImportedWishlist(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length && out.length < 500; i++) {
      var it = list[i];
      if (!it || typeof it !== "object") continue;
      var status = it.status === "skipped" || it.status === "bought" ? it.status : "waiting";
      var createdAt = typeof it.createdAt === "number" && isFinite(it.createdAt) ? it.createdAt : Date.now();
      var expiresAt = typeof it.expiresAt === "number" && isFinite(it.expiresAt) ? it.expiresAt : createdAt + 48 * 3600000;
      out.push({
        id: typeof it.id === "string" && it.id ? it.id.slice(0, 80) : "wl_" + createdAt + "_" + i,
        shopId: typeof it.shopId === "string" ? it.shopId.slice(0, 60) : "unknown",
        shopName: typeof it.shopName === "string" && it.shopName.trim() ? it.shopName.trim().slice(0, 60) : "Webshop",
        title: typeof it.title === "string" && it.title.trim() ? it.title.trim().slice(0, 140) : "Mentett termék",
        url: sanitizeHttpUrl(it.url),
        amountHuf: Math.max(0, Math.round(Number(it.amountHuf) || 0)),
        originalPriceText: typeof it.originalPriceText === "string" ? it.originalPriceText.slice(0, 60) : "",
        note: typeof it.note === "string" ? it.note.trim().slice(0, 300) : "",
        createdAt: createdAt,
        expiresAt: expiresAt,
        status: status,
        notified: Boolean(it.notified)
      });
    }
    return out;
  }

  function sanitizeImportedHistory(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length && out.length < 500; i++) {
      var ev = list[i];
      if (!ev || typeof ev !== "object") continue;
      if (ev.type !== "skipped" && ev.type !== "bought") continue;
      var ts = typeof ev.timestamp === "number" && isFinite(ev.timestamp) ? ev.timestamp : Date.now();
      out.push({
        id: typeof ev.id === "string" && ev.id ? ev.id.slice(0, 80) : "ev_" + ts + "_" + i,
        type: ev.type,
        shopId: typeof ev.shopId === "string" ? ev.shopId.slice(0, 60) : "unknown",
        shopName: typeof ev.shopName === "string" && ev.shopName.trim() ? ev.shopName.trim().slice(0, 60) : "Webshop",
        title: typeof ev.title === "string" && ev.title.trim() ? ev.title.trim().slice(0, 140) : "Vásárlás",
        url: sanitizeHttpUrl(ev.url),
        amountHuf: Math.max(0, Math.round(Number(ev.amountHuf) || 0)),
        note: typeof ev.note === "string" ? ev.note.trim().slice(0, 300) : "",
        timestamp: ts,
        dateKey: typeof ev.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ev.dateKey)
          ? ev.dateKey
          : Core.getLocalDateKey(new Date(ts))
      });
    }
    return out;
  }

  function cleanupExpiredPasses(passes, nowMs) {
    var cleaned = {};
    if (!passes || typeof passes !== "object") return cleaned;
    var keys = Object.keys(passes);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (typeof passes[k] === "number" && passes[k] > nowMs) {
        cleaned[k] = passes[k];
      }
    }
    return cleaned;
  }

  async function loadState() {
    var raw = await storageReadRaw(STORAGE_KEY);
    var parsed = null;
    if (typeof raw === "string" && raw.trim()) {
      try {
        parsed = JSON.parse(raw);
      } catch (e) {
        parsed = null;
      }
    } else if (raw && typeof raw === "object") {
      parsed = raw;
    }

    var now = Date.now();
    if (!parsed || typeof parsed !== "object") {
      var fresh = Core.getDefaultState(now);
      await saveState(fresh);
      return fresh;
    }

    return {
      settings: Core.mergeSettings(parsed.settings),
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      passes: cleanupExpiredPasses(parsed.passes, now),
      installedAt: typeof parsed.installedAt === "number" ? parsed.installedAt : now
    };
  }

  async function saveState(state) {
    await storageWriteRaw(STORAGE_KEY, JSON.stringify(state));
  }

  // =========================================================================
  // 3. ÁLLAPOTKEZELŐ MŰVELETEK
  // =========================================================================
  async function actionGetState() {
    var state = await loadState();
    return {
      state: state,
      stats: Core.computeStats(state, new Date())
    };
  }

  async function actionUpdateSettings(newSettings) {
    var state = await loadState();
    state.settings = Core.mergeSettings(newSettings);
    await saveState(state);
    return {
      state: state,
      stats: Core.computeStats(state, new Date())
    };
  }

  async function actionRecordSkip(payload) {
    var state = await loadState();
    var now = Date.now();
    var entry = {
      id: "ev_" + now + "_" + Math.floor(Math.random() * 100000),
      type: "skipped",
      shopId: payload.shopId || "unknown",
      shopName: payload.shopName || "Webshop",
      title: (payload.title || "Kihagyott vásárlás").trim().slice(0, 140),
      url: sanitizeHttpUrl(payload.url),
      amountHuf: Math.max(0, Math.round(Number(payload.amountHuf) || 0)),
      note: (payload.note || "").trim().slice(0, 300),
      timestamp: now,
      dateKey: Core.getLocalDateKey(new Date(now))
    };
    state.history.unshift(entry);
    if (state.history.length > 500) state.history = state.history.slice(0, 500);
    await saveState(state);
    return {
      state: state,
      stats: Core.computeStats(state, new Date(now))
    };
  }

  async function actionRecordBuy(payload) {
    var state = await loadState();
    var now = Date.now();
    var entry = {
      id: "ev_" + now + "_" + Math.floor(Math.random() * 100000),
      type: "bought",
      shopId: payload.shopId || "unknown",
      shopName: payload.shopName || "Webshop",
      title: (payload.title || "Vásárlás").trim().slice(0, 140),
      url: sanitizeHttpUrl(payload.url),
      amountHuf: Math.max(0, Math.round(Number(payload.amountHuf) || 0)),
      note: (payload.note || "").trim().slice(0, 300),
      timestamp: now,
      dateKey: Core.getLocalDateKey(new Date(now))
    };
    state.history.unshift(entry);
    if (state.history.length > 500) state.history = state.history.slice(0, 500);
    if (payload.shopId) {
      state.passes[payload.shopId] = now + PASS_DURATION_MS;
    }
    await saveState(state);
    return {
      state: state,
      stats: Core.computeStats(state, new Date(now))
    };
  }

  async function actionAddWishlist(payload) {
    var state = await loadState();
    var now = Date.now();
    var item = Core.createWishlistItem(
      {
        shopId: payload.shopId,
        shopName: payload.shopName,
        title: payload.title,
        url: sanitizeHttpUrl(payload.url),
        amountHuf: payload.amountHuf,
        originalPriceText: payload.originalPriceText,
        note: payload.note
      },
      now,
      state.settings.wishlistHours
    );
    state.wishlist.unshift(item);
    await saveState(state);
    return {
      state: state,
      item: item,
      stats: Core.computeStats(state, new Date(now))
    };
  }

  async function actionResolveWishlist(itemId, action) {
    var state = await loadState();
    var now = Date.now();
    var idx = -1;
    for (var i = 0; i < state.wishlist.length; i++) {
      if (state.wishlist[i] && state.wishlist[i].id === itemId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return { ok: false, state: state, stats: Core.computeStats(state, new Date(now)) };
    }
    var target = state.wishlist[idx];
    if (action === "delete") {
      state.wishlist.splice(idx, 1);
    } else if (action === "skipped") {
      target.status = "skipped";
      target.resolvedAt = now;
      state.history.unshift({
        id: "ev_" + now + "_" + Math.floor(Math.random() * 100000),
        type: "skipped",
        shopId: target.shopId,
        shopName: target.shopName,
        title: target.title,
        url: target.url,
        amountHuf: target.amountHuf,
        note: target.note || "Kívánságlistáról kihagyva",
        timestamp: now,
        dateKey: Core.getLocalDateKey(new Date(now))
      });
    } else if (action === "bought") {
      target.status = "bought";
      target.resolvedAt = now;
      state.history.unshift({
        id: "ev_" + now + "_" + Math.floor(Math.random() * 100000),
        type: "bought",
        shopId: target.shopId,
        shopName: target.shopName,
        title: target.title,
        url: target.url,
        amountHuf: target.amountHuf,
        note: target.note || "48 óra után megvéve",
        timestamp: now,
        dateKey: Core.getLocalDateKey(new Date(now))
      });
      if (target.shopId) {
        state.passes[target.shopId] = now + PASS_DURATION_MS;
      }
    }
    await saveState(state);
    return { ok: true, state: state, stats: Core.computeStats(state, new Date(now)) };
  }

  async function actionImportData(incoming) {
    if (!incoming || typeof incoming !== "object") {
      return { ok: false };
    }
    var current = await loadState();
    var now = Date.now();
    var imported = {
      settings: Core.mergeSettings(incoming.settings),
      wishlist: sanitizeImportedWishlist(incoming.wishlist),
      history: sanitizeImportedHistory(incoming.history),
      passes: {},
      installedAt: typeof incoming.installedAt === "number" ? incoming.installedAt : current.installedAt
    };
    await saveState(imported);
    return { ok: true, state: imported, stats: Core.computeStats(imported, new Date(now)) };
  }

  async function actionResetData() {
    var now = Date.now();
    var fresh = Core.getDefaultState(now);
    await saveState(fresh);
    return { ok: true, state: fresh, stats: Core.computeStats(fresh, new Date(now)) };
  }

  // =========================================================================
  // 4. DOM SEGÉDFÜGGVÉNYEK ÉS OLDAL-ÁRFELISMERÉS
  // =========================================================================
  var lastCheckedUrl = "";
  var activeTimerId = null;
  var prevOverflowHtml = "";
  var prevOverflowBody = "";
  var scrollLockCount = 0;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function formatDateHu(ts) {
    try {
      var d = new Date(ts);
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, "0");
      var day = String(d.getDate()).padStart(2, "0");
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return y + "." + m + "." + day + ". " + hh + ":" + mm;
    } catch (e) {
      return "";
    }
  }

  function lockScroll() {
    if (scrollLockCount === 0) {
      prevOverflowHtml = document.documentElement.style.overflow || "";
      document.documentElement.style.overflow = "hidden";
      if (document.body) {
        prevOverflowBody = document.body.style.overflow || "";
        document.body.style.overflow = "hidden";
      }
    }
    scrollLockCount++;
  }

  function unlockScroll() {
    if (scrollLockCount > 0) scrollLockCount--;
    if (scrollLockCount === 0) {
      document.documentElement.style.overflow = prevOverflowHtml;
      if (document.body) {
        document.body.style.overflow = prevOverflowBody;
      }
    }
  }

  function applyFullscreenHostStyles(host, zIndexVal) {
    host.style.setProperty("all", "initial", "important");
    host.style.setProperty("position", "fixed", "important");
    host.style.setProperty("inset", "0", "important");
    host.style.setProperty("width", "100vw", "important");
    host.style.setProperty("height", "100vh", "important");
    host.style.setProperty("height", "100dvh", "important");
    host.style.setProperty("z-index", String(zIndexVal), "important");
    host.style.setProperty("display", "block", "important");
    host.style.setProperty("opacity", "1", "important");
    host.style.setProperty("isolation", "isolate", "important");
    host.style.setProperty("pointer-events", "auto", "important");
  }

  function detectPagePrice(settings) {
    var rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };
    var prioritySelectors = [
      "[class*='vegosszeg']",
      "[id*='vegosszeg']",
      "[class*='osszesen']",
      "[id*='osszesen']",
      "[class*='grand-total']",
      "[class*='grand_total']",
      "[class*='order-total']",
      "[class*='order_total']",
      "[data-testid*='total']",
      "[class*='total-price']",
      "[class*='totalPrice']",
      "[class*='summary']",
      "[class*='total']",
      "[id*='total']"
    ];

    var snippets = [];
    for (var i = 0; i < prioritySelectors.length; i++) {
      var nodes;
      try {
        nodes = document.querySelectorAll(prioritySelectors[i]);
      } catch (e) {
        continue;
      }
      for (var j = 0; j < nodes.length && snippets.length < 40; j++) {
        var node = nodes[j];
        if (!node || node.id === OVERLAY_HOST_ID || node.id === DASHBOARD_HOST_ID || node.id === FAB_HOST_ID) continue;
        var txt = (node.innerText || node.textContent || "").trim();
        if (txt && txt.length >= 3 && txt.length <= 260) {
          snippets.push(txt);
        }
      }
    }

    if (snippets.length > 0) {
      var focusedMatch = Core.extractBestPrice(snippets.join(" \n "), rates);
      if (focusedMatch) return focusedMatch;
    }

    var bodyText = document.body ? (document.body.innerText || document.body.textContent || "") : "";
    if (bodyText.length > 30000) {
      bodyText = bodyText.slice(0, 30000);
    }
    return Core.extractBestPrice(bodyText, rates);
  }

  function extractPageTitle(shopName) {
    var raw = (document.title || "").trim();
    if (!raw) return shopName + " – kosár / pénztár";
    return raw.slice(0, 120);
  }

  function buildSharedStyles() {
    return [
      ":host { all: initial !important; position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; height: 100dvh !important; z-index: 2147483647 !important; display: block !important; opacity: 1 !important; isolation: isolate !important; font-family: -apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif !important; -webkit-text-size-adjust: 100% !important; }",
      "* { box-sizing: border-box; }",
      ".kf-dialog { position: fixed; inset: 0; width: 100%; height: 100%; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: none; background: #0B1120; color: #F8FAFC; overflow: hidden; opacity: 1; }",
      ".kf-dialog::backdrop { background: #0B1120; opacity: 1; }",
      ".kf-backdrop { position: fixed; inset: 0; width: 100%; height: 100%; height: 100dvh; background: #0B1120; display: flex; align-items: flex-start; justify-content: center; padding: max(16px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(28px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left)); overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; opacity: 1; }",
      ".kf-card { width: 100%; max-width: 480px; margin: auto 0; background: #0F172A; color: #F8FAFC; border: 1px solid #334155; border-radius: 20px; padding: 18px 16px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65); opacity: 1; }",
      ".kf-card-wide { max-width: 560px; margin: 0 auto 24px auto; }",
      ".kf-card:focus { outline: none; }",
      ".kf-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }",
      ".kf-brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; font-size: 16px; color: #5EEAD4; letter-spacing: 0.2px; }",
      ".kf-badge-dot { width: 10px; height: 10px; border-radius: 50%; background: #F59E0B; display: inline-block; flex-shrink: 0; }",
      ".kf-shop-pill { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #1E293B; color: #CBD5E1; border: 1px solid #334155; }",
      ".kf-close-btn { background: #1E293B; color: #E2E8F0; border: 1px solid #475569; border-radius: 10px; min-width: 36px; min-height: 36px; font-size: 16px; font-weight: 800; cursor: pointer; font-family: inherit; }",
      ".kf-title { margin: 0 0 6px 0; font-size: 22px; line-height: 1.25; font-weight: 800; color: #FFFFFF; }",
      ".kf-subtitle { margin: 0 0 14px 0; font-size: 14px; line-height: 1.45; color: #CBD5E1; }",
      ".kf-section { background: #111C33; border: 1px solid #334155; border-radius: 14px; padding: 14px; margin-bottom: 12px; }",
      ".kf-section h2 { margin: 0 0 8px 0; font-size: 15px; font-weight: 800; color: #F8FAFC; }",
      ".kf-desc { margin: 0 0 10px 0; font-size: 12.5px; color: #94A3B8; line-height: 1.4; }",
      ".kf-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 14px; }",
      ".kf-tab { min-height: 40px; border-radius: 11px; border: 1px solid #334155; background: #1E293B; color: #CBD5E1; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; padding: 6px 8px; }",
      ".kf-tab.active { background: #0F766E; border-color: #14B8A6; color: #FFFFFF; }",
      ".kf-alert { background: rgba(245, 158, 11, 0.14); border: 1px solid rgba(245, 158, 11, 0.45); color: #FDE68A; border-radius: 12px; padding: 10px 12px; font-size: 13px; line-height: 1.4; margin-bottom: 12px; }",
      ".kf-lock-box { background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.48); color: #FECACA; border-radius: 14px; padding: 12px 14px; font-size: 13.5px; line-height: 1.45; margin-bottom: 14px; }",
      ".kf-lock-title { font-weight: 800; font-size: 14.5px; color: #FCA5A5; margin-bottom: 4px; }",
      ".kf-price-box { background: #1E293B; border: 1px solid #334155; border-radius: 14px; padding: 14px; margin-bottom: 14px; }",
      ".kf-price-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }",
      ".kf-price-label { font-size: 12px; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; }",
      ".kf-price-val { font-size: 24px; font-weight: 800; color: #F8FAFC; }",
      ".kf-workhours { margin-top: 8px; padding-top: 8px; border-top: 1px solid #334155; font-size: 14.5px; color: #FDE68A; font-weight: 700; line-height: 1.4; }",
      ".kf-price-edit { margin-top: 10px; display: flex; align-items: center; gap: 8px; }",
      ".kf-price-edit label { font-size: 12px; color: #94A3B8; white-space: nowrap; }",
      ".kf-input, .kf-textarea { width: 100%; background: #0F172A; color: #F8FAFC; border: 1px solid #475569; border-radius: 10px; padding: 9px 11px; font-size: 16px; font-family: inherit; -webkit-appearance: none; }",
      ".kf-textarea { min-height: 64px; resize: vertical; line-height: 1.4; }",
      ".kf-textarea::placeholder, .kf-input::placeholder { color: #94A3B8; }",
      ".kf-goal-hint { margin-top: 8px; font-size: 12.5px; color: #5EEAD4; }",
      ".kf-question-box { margin-bottom: 14px; }",
      ".kf-question-label { display: block; font-size: 15px; font-weight: 800; color: #F8FAFC; margin-bottom: 8px; }",
      ".kf-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }",
      ".kf-chip { background: #1E293B; color: #E2E8F0; border: 1px solid #475569; border-radius: 999px; padding: 6px 11px; font-size: 12.5px; font-family: inherit; cursor: pointer; }",
      ".kf-chip.active { background: #0F766E; border-color: #14B8A6; color: #FFFFFF; font-weight: 700; }",
      ".kf-countdown-wrap { margin-bottom: 14px; }",
      ".kf-countdown-top { display: flex; justify-content: space-between; font-size: 12.5px; color: #CBD5E1; margin-bottom: 6px; font-weight: 600; }",
      ".kf-progress-track { width: 100%; height: 8px; background: #1E293B; border-radius: 999px; overflow: hidden; }",
      ".kf-progress-fill { height: 100%; background: linear-gradient(90deg, #0D9488, #F59E0B); width: 0%; transition: width 0.35s linear; }",
      ".kf-actions { display: flex; flex-direction: column; gap: 10px; }",
      ".kf-btn-row { display: flex; flex-wrap: wrap; gap: 8px; }",
      ".kf-btn { width: 100%; min-height: 46px; border-radius: 12px; border: none; padding: 11px 14px; font-size: 15px; font-weight: 800; font-family: inherit; cursor: pointer; text-align: center; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }",
      ".kf-btn-sm { width: auto; min-height: 36px; padding: 7px 11px; font-size: 12.5px; border-radius: 10px; }",
      ".kf-btn-skip { background: #0F766E; color: #FFFFFF; }",
      ".kf-btn-wish { background: #D97706; color: #FFFFFF; }",
      ".kf-btn-buy { background: #1E293B; color: #CBD5E1; border: 1px solid #475569; font-weight: 700; }",
      ".kf-btn-danger { background: #B91C1C; color: #FFFFFF; }",
      ".kf-btn:disabled { opacity: 0.45; cursor: not-allowed; }",
      ".kf-stats-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }",
      ".kf-stat-tile { background: #1E293B; border: 1px solid #334155; border-radius: 13px; padding: 12px; }",
      ".kf-stat-label { font-size: 11px; font-weight: 700; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 4px; }",
      ".kf-stat-val { font-size: 19px; font-weight: 800; color: #F8FAFC; }",
      ".kf-stat-val.accent { color: #5EEAD4; }",
      ".kf-stat-val.amber { color: #FDE68A; }",
      ".kf-stat-sub { font-size: 12px; color: #94A3B8; margin-top: 2px; }",
      ".kf-field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }",
      "@media (max-width: 440px) { .kf-field-grid { grid-template-columns: 1fr; } }",
      ".kf-field { margin-bottom: 10px; }",
      ".kf-field label { display: block; font-size: 12.5px; font-weight: 700; color: #CBD5E1; margin-bottom: 4px; }",
      ".kf-toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 0; }",
      ".kf-switch { width: 22px; height: 22px; accent-color: #14B8A6; cursor: pointer; flex-shrink: 0; }",
      ".kf-shop-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }",
      "@media (max-width: 420px) { .kf-shop-grid { grid-template-columns: 1fr; } }",
      ".kf-shop-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; background: #1E293B; border: 1px solid #334155; border-radius: 10px; padding: 9px 10px; font-size: 13px; }",
      ".kf-list-item { background: #1E293B; border: 1px solid #334155; border-radius: 13px; padding: 12px; margin-bottom: 10px; }",
      ".kf-list-item.ready { border-color: rgba(245, 158, 11, 0.75); }",
      ".kf-item-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 5px; }",
      ".kf-item-title { font-size: 14.5px; font-weight: 800; color: #F8FAFC; word-break: break-word; }",
      ".kf-pill { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }",
      ".kf-pill-wait { background: rgba(148, 163, 184, 0.16); color: #CBD5E1; border: 1px solid #475569; }",
      ".kf-pill-ready { background: rgba(245, 158, 11, 0.2); color: #FDE68A; border: 1px solid rgba(245, 158, 11, 0.55); }",
      ".kf-pill-skip { background: rgba(20, 184, 166, 0.18); color: #5EEAD4; border: 1px solid rgba(20, 184, 166, 0.5); }",
      ".kf-pill-buy { background: rgba(239, 68, 68, 0.18); color: #FCA5A5; border: 1px solid rgba(239, 68, 68, 0.45); }",
      ".kf-item-meta { font-size: 12.5px; color: #CBD5E1; margin-bottom: 6px; }",
      ".kf-item-note { font-size: 12px; color: #94A3B8; background: #0F172A; border-radius: 8px; padding: 6px 9px; margin-bottom: 8px; }",
      ".kf-empty { text-align: center; color: #94A3B8; font-size: 13px; padding: 14px 6px; }",
      ".kf-footer-stats { margin-top: 14px; padding-top: 12px; border-top: 1px solid #1E293B; display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: #94A3B8; flex-wrap: wrap; }",
      ".kf-credit { margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(51, 65, 85, 0.65); text-align: center; font-size: 12px; color: #94A3B8; }",
      ".kf-link { color: #5EEAD4; text-decoration: none; font-weight: 700; }",
      ".kf-about-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 13px; color: #CBD5E1; }",
      ".kf-done-box { text-align: center; padding: 10px 4px; }",
      ".kf-done-title { font-size: 21px; font-weight: 800; color: #5EEAD4; margin: 0 0 8px 0; }",
      ".kf-done-text { font-size: 14.5px; color: #E2E8F0; line-height: 1.5; margin: 0 0 16px 0; }",
      ".kf-done-stat { background: #1E293B; border: 1px solid #334155; border-radius: 14px; padding: 12px; margin-bottom: 16px; font-size: 13.5px; color: #CBD5E1; line-height: 1.6; }",
      ".kf-toast { position: fixed; left: 50%; bottom: max(20px, env(safe-area-inset-bottom)); transform: translateX(-50%); background: #0F766E; color: #FFFFFF; font-size: 13px; font-weight: 700; padding: 9px 16px; border-radius: 999px; box-shadow: 0 10px 30px rgba(0,0,0,0.45); z-index: 10; display: none; }",
      ".kf-toast.error { background: #B91C1C; }",
      ".kf-toast.visible { display: block; }",
      ".kf-hidden { display: none !important; }"
    ].join("\n");
  }

  // =========================================================================
  // 5. LEBEGŐ GYORSGOMB (Költésfék megnyitása Safari iOS-en bármikor)
  // =========================================================================
  function setFabVisibility(visible) {
    var fabHost = document.getElementById(FAB_HOST_ID);
    if (!fabHost) return;
    fabHost.style.setProperty("display", visible ? "block" : "none", "important");
  }

  async function ensureFloatingButton() {
    var existing = document.getElementById(FAB_HOST_ID);
    var data = await actionGetState();
    var readyCount = data.stats.readyWishlistCount;

    if (existing && existing.shadowRoot) {
      var badge = existing.shadowRoot.querySelector(".kf-fab-badge");
      if (badge) {
        badge.textContent = readyCount > 0 ? String(readyCount) : "";
        badge.style.display = readyCount > 0 ? "inline-flex" : "none";
      }
      return;
    }

    var host = document.createElement("koltesfek-fab");
    host.id = FAB_HOST_ID;
    host.style.setProperty("all", "initial", "important");
    host.style.setProperty("position", "fixed", "important");
    host.style.setProperty("left", "max(12px, env(safe-area-inset-left))", "important");
    host.style.setProperty("bottom", "max(16px, env(safe-area-inset-bottom))", "important");
    host.style.setProperty("z-index", "2147483646", "important");
    host.style.setProperty("display", "block", "important");
    host.style.setProperty("pointer-events", "auto", "important");

    var shadow = host.attachShadow({ mode: "open" });
    var st = document.createElement("style");
    st.textContent = [
      ":host { all: initial !important; font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif !important; }",
      ".kf-fab-btn { display: inline-flex; align-items: center; gap: 7px; background: rgba(15, 23, 42, 0.92); color: #5EEAD4; border: 1px solid #334155; border-radius: 999px; padding: 8px 13px; font-size: 13px; font-weight: 800; font-family: inherit; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45); cursor: pointer; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }",
      ".kf-fab-dot { width: 8px; height: 8px; border-radius: 50%; background: #F59E0B; display: inline-block; }",
      ".kf-fab-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #D97706; color: #FFFFFF; font-size: 11px; font-weight: 800; }"
    ].join("\n");
    shadow.appendChild(st);

    var btn = el("button", "kf-fab-btn");
    btn.type = "button";
    btn.setAttribute("aria-label", "Költésfék megnyitása");
    btn.appendChild(el("span", "kf-fab-dot"));
    btn.appendChild(el("span", "", "Költésfék"));
    var badgeEl = el("span", "kf-fab-badge", readyCount > 0 ? String(readyCount) : "");
    badgeEl.style.display = readyCount > 0 ? "inline-flex" : "none";
    btn.appendChild(badgeEl);

    btn.addEventListener("click", function () {
      openDashboard("overview");
    });

    shadow.appendChild(btn);
    document.documentElement.appendChild(host);
  }

  // =========================================================================
  // 6. BEÉPÍTETT IRÁNYÍTÓPULT (Áttekintő + Kívánságlista + Beállítások)
  // =========================================================================
  function closeDashboard() {
    var existing = document.getElementById(DASHBOARD_HOST_ID);
    if (existing) {
      try {
        if (existing.shadowRoot) {
          var dlg = existing.shadowRoot.querySelector("dialog");
          if (dlg && dlg.open) dlg.close();
        }
      } catch (e) {
        // Ignore close error
      }
      if (existing.parentNode) existing.parentNode.removeChild(existing);
      unlockScroll();
    }
    if (!document.getElementById(OVERLAY_HOST_ID)) {
      setFabVisibility(true);
    }
  }

  async function openDashboard(initialTab) {
    closeDashboard();
    setFabVisibility(false);
    lockScroll();

    var activeTab = initialTab || "overview";
    var resetArmed = false;
    var toastTimer = null;

    var host = document.createElement("koltesfek-dashboard");
    host.id = DASHBOARD_HOST_ID;
    applyFullscreenHostStyles(host, 2147483647);
    var shadow = host.attachShadow({ mode: "open" });

    var styleEl = document.createElement("style");
    styleEl.textContent = buildSharedStyles();
    shadow.appendChild(styleEl);

    var dialogEl = document.createElement("dialog");
    dialogEl.className = "kf-dialog";
    dialogEl.setAttribute("aria-label", "Költésfék vezérlőpult");
    dialogEl.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeDashboard();
    });

    var backdrop = el("div", "kf-backdrop");
    var card = el("div", "kf-card kf-card-wide");
    card.setAttribute("tabindex", "-1");

    var toastEl = el("div", "kf-toast");
    toastEl.setAttribute("role", "status");
    dialogEl.appendChild(toastEl);

    function showToast(msg, isError) {
      toastEl.textContent = msg;
      toastEl.classList.toggle("error", Boolean(isError));
      toastEl.classList.add("visible");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove("visible");
      }, 2600);
    }

    // Header
    var topBar = el("div", "kf-top");
    var brand = el("div", "kf-brand");
    brand.appendChild(el("span", "kf-badge-dot"));
    brand.appendChild(el("span", "", "Költésfék"));
    topBar.appendChild(brand);

    var closeBtn = el("button", "kf-close-btn", "✕");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Bezárás");
    closeBtn.addEventListener("click", closeDashboard);
    topBar.appendChild(closeBtn);
    card.appendChild(topBar);

    // Tabs
    var tabsBar = el("div", "kf-tabs");
    var tabDefs = [
      { id: "overview", label: "Áttekintő" },
      { id: "wishlist", label: "Kívánságlista" },
      { id: "settings", label: "Beállítások" }
    ];
    var tabButtons = {};
    tabDefs.forEach(function (t) {
      var b = el("button", "kf-tab", t.label);
      b.type = "button";
      b.addEventListener("click", function () {
        activeTab = t.id;
        renderBody();
      });
      tabButtons[t.id] = b;
      tabsBar.appendChild(b);
    });
    card.appendChild(tabsBar);

    var bodyContainer = el("div");
    card.appendChild(bodyContainer);

    async function renderBody() {
      Object.keys(tabButtons).forEach(function (k) {
        tabButtons[k].classList.toggle("active", k === activeTab);
      });
      clearNode(bodyContainer);

      var data = await actionGetState();
      var state = data.state;
      var stats = data.stats;
      var settings = state.settings;

      ensureFloatingButton();

      if (activeTab === "overview") {
        renderOverview(state, stats, settings);
      } else if (activeTab === "wishlist") {
        renderWishlistTab(state, stats, settings);
      } else {
        renderSettingsTab(state, settings);
      }
    }

    function renderOverview(state, stats, settings) {
      var tb = Core.isWithinTimeBlock(settings.timeBlock, new Date());
      if (tb.active) {
        var lockBox = el("div", "kf-lock-box");
        lockBox.appendChild(
          el("div", "kf-lock-title", "Időblokk aktív (" + settings.timeBlock.start + "–" + settings.timeBlock.end + ")")
        );
        lockBox.appendChild(
          el("div", "", "Feloldás: " + Core.formatMinutesDuration(tb.minutesUntilUnlock) + " múlva.")
        );
        bodyContainer.appendChild(lockBox);
      }

      if (stats.readyWishlistCount > 0) {
        bodyContainer.appendChild(
          el(
            "div",
            "kf-alert",
            stats.readyWishlistCount + " kívánságlista-tétel várakozási ideje lejárt – dönthetsz róla!"
          )
        );
      }

      var grid = el("div", "kf-stats-grid");
      var t1 = el("div", "kf-stat-tile");
      t1.appendChild(el("div", "kf-stat-label", "Megtakarítva"));
      t1.appendChild(el("div", "kf-stat-val accent", Core.formatHuf(stats.totalSavedHuf)));
      t1.appendChild(el("div", "kf-stat-sub", stats.workHoursSaved.formatted + " munka"));
      grid.appendChild(t1);

      var t2 = el("div", "kf-stat-tile");
      t2.appendChild(el("div", "kf-stat-label", "Költésmentes"));
      t2.appendChild(el("div", "kf-stat-val amber", stats.spendFreeStreakDays + " nap"));
      t2.appendChild(el("div", "kf-stat-sub", stats.skippedCount + " kihagyott vásárlás"));
      grid.appendChild(t2);
      bodyContainer.appendChild(grid);

      var goalSec = el("div", "kf-section");
      var cdTop = el("div", "kf-countdown-top");
      cdTop.appendChild(
        el("span", "", settings.savingsGoalName + " (" + Core.formatHuf(settings.savingsGoalAmountHuf) + ")")
      );
      cdTop.appendChild(el("span", "", stats.goalPercent + "%"));
      goalSec.appendChild(cdTop);
      var tr = el("div", "kf-progress-track");
      var fl = el("div", "kf-progress-fill");
      fl.style.width = stats.goalPercent + "%";
      tr.appendChild(fl);
      goalSec.appendChild(tr);
      bodyContainer.appendChild(goalSec);

      var actions = el("div", "kf-actions");
      var totalW = stats.activeWishlistCount + stats.readyWishlistCount;
      var goWish = el(
        "button",
        "kf-btn kf-btn-wish",
        totalW > 0 ? "Kívánságlista (" + totalW + ")" : "Kívánságlista megnyitása"
      );
      goWish.type = "button";
      goWish.addEventListener("click", function () {
        activeTab = "wishlist";
        renderBody();
      });
      actions.appendChild(goWish);

      var goSet = el("button", "kf-btn kf-btn-buy", "Beállítások");
      goSet.type = "button";
      goSet.addEventListener("click", function () {
        activeTab = "settings";
        renderBody();
      });
      actions.appendChild(goSet);
      bodyContainer.appendChild(actions);

      var credit = el("div", "kf-credit");
      credit.appendChild(document.createTextNode("100% helyi adattárolás · Készítette: "));
      var strong = el("strong", "", "Timetrail Ltd.");
      credit.appendChild(strong);
      credit.appendChild(document.createTextNode(" · "));
      var link = el("a", "kf-link", "timetrail.hu");
      link.href = "https://timetrail.hu";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      credit.appendChild(link);
      bodyContainer.appendChild(credit);
    }

    function renderWishlistTab(state, stats, settings) {
      var listSec = el("div", "kf-section");
      listSec.appendChild(el("h2", "", "Várakozó és lejárt tételek"));
      var now = Date.now();
      var waiting = state.wishlist.filter(function (w) {
        return w && w.status === "waiting";
      });

      if (waiting.length === 0) {
        listSec.appendChild(
          el("div", "kf-empty", "Jelenleg üres a kívánságlistád. Pénztárnál vagy lent kézzel adhatsz hozzá tételt.")
        );
      } else {
        waiting.sort(function (a, b) {
          var ae = Core.isWishlistExpired(a, now) ? 0 : 1;
          var be = Core.isWishlistExpired(b, now) ? 0 : 1;
          if (ae !== be) return ae - be;
          return (a.expiresAt || 0) - (b.expiresAt || 0);
        });

        waiting.forEach(function (item) {
          var rem = Core.getWishlistRemaining(item, now);
          var row = el("div", "kf-list-item" + (rem.expired ? " ready" : ""));
          var top = el("div", "kf-item-top");
          top.appendChild(el("div", "kf-item-title", item.title));
          top.appendChild(el("span", "kf-pill " + (rem.expired ? "kf-pill-ready" : "kf-pill-wait"), rem.formatted));
          row.appendChild(top);

          var wh = Core.calculateWorkHours(item.amountHuf, settings.hourlyWageHuf);
          var meta = [item.shopName];
          if (item.amountHuf > 0) meta.push(Core.formatHuf(item.amountHuf) + " (" + wh.formatted + " munka)");
          meta.push("Mentve: " + formatDateHu(item.createdAt));
          row.appendChild(el("div", "kf-item-meta", meta.join(" · ")));

          if (item.note) {
            row.appendChild(el("div", "kf-item-note", "Indoklás: „" + item.note + "”"));
          }

          var btns = el("div", "kf-btn-row");
          var bSkip = el("button", "kf-btn kf-btn-sm kf-btn-skip", "Mégsem veszem meg");
          bSkip.type = "button";
          bSkip.addEventListener("click", async function () {
            await actionResolveWishlist(item.id, "skipped");
            showToast("Megtakarításként elkönyvelve!");
            renderBody();
          });
          btns.appendChild(bSkip);

          var bBuy = el(
            "button",
            "kf-btn kf-btn-sm kf-btn-buy",
            rem.expired ? "Mégis megveszem" : "Várakozás (" + rem.hours + "ó " + rem.minutes + "p)"
          );
          bBuy.type = "button";
          bBuy.disabled = !rem.expired;
          bBuy.addEventListener("click", async function () {
            if (!rem.expired) return;
            await actionResolveWishlist(item.id, "bought");
            showToast("Megvásároltként rögzítve (15 perc átengedés).");
            if (item.url && /^https?:\/\//i.test(item.url)) {
              window.open(item.url, "_blank", "noopener,noreferrer");
            }
            renderBody();
          });
          btns.appendChild(bBuy);

          var bDel = el("button", "kf-btn kf-btn-sm kf-btn-danger", "Törlés");
          bDel.type = "button";
          bDel.addEventListener("click", async function () {
            await actionResolveWishlist(item.id, "delete");
            showToast("Tétel törölve.");
            renderBody();
          });
          btns.appendChild(bDel);

          row.appendChild(btns);
          listSec.appendChild(row);
        });
      }
      bodyContainer.appendChild(listSec);

      // Manual add form
      var addSec = el("div", "kf-section");
      addSec.appendChild(el("h2", "", "Új tétel kézi felvétele"));
      var form = document.createElement("form");
      var g1 = el("div", "kf-field-grid");

      var fTitle = el("div", "kf-field");
      fTitle.appendChild(el("label", "", "Termék neve"));
      var inTitle = el("input", "kf-input");
      inTitle.type = "text";
      inTitle.required = true;
      inTitle.maxLength = 120;
      inTitle.placeholder = "pl. Új fejhallgató";
      fTitle.appendChild(inTitle);
      g1.appendChild(fTitle);

      var fAmt = el("div", "kf-field");
      fAmt.appendChild(el("label", "", "Ár (Ft)"));
      var inAmt = el("input", "kf-input");
      inAmt.type = "number";
      inAmt.min = "0";
      inAmt.step = "100";
      inAmt.placeholder = "pl. 24990";
      fAmt.appendChild(inAmt);
      g1.appendChild(fAmt);
      form.appendChild(g1);

      var g2 = el("div", "kf-field-grid");
      var fShop = el("div", "kf-field");
      fShop.appendChild(el("label", "", "Webshop neve"));
      var inShop = el("input", "kf-input");
      inShop.type = "text";
      inShop.maxLength = 60;
      inShop.placeholder = "pl. Alza.hu";
      fShop.appendChild(inShop);
      g2.appendChild(fShop);

      var fNote = el("div", "kf-field");
      fNote.appendChild(el("label", "", "Kell ez? Mire?"));
      var inNote = el("input", "kf-input");
      inNote.type = "text";
      inNote.maxLength = 250;
      inNote.placeholder = "Rövid megjegyzés…";
      fNote.appendChild(inNote);
      g2.appendChild(fNote);
      form.appendChild(g2);

      var submitBtn = el("button", "kf-btn kf-btn-wish", "Hozzáadás a kívánságlistához");
      submitBtn.type = "submit";
      form.appendChild(submitBtn);

      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (!inTitle.value.trim()) return;
        await actionAddWishlist({
          shopId: "manual",
          shopName: inShop.value.trim() || "Kézi felvétel",
          title: inTitle.value.trim(),
          url: window.location.href,
          amountHuf: parseInt(inAmt.value, 10) || 0,
          note: inNote.value.trim()
        });
        showToast("Hozzáadva a kívánságlistához!");
        renderBody();
      });
      addSec.appendChild(form);
      bodyContainer.appendChild(addSec);

      // History
      var histSec = el("div", "kf-section");
      histSec.appendChild(el("h2", "", "Legutóbbi döntések"));
      var recent = state.history.slice(0, 15);
      if (recent.length === 0) {
        histSec.appendChild(el("div", "kf-empty", "Még nincs rögzített döntésed."));
      } else {
        recent.forEach(function (ev) {
          var hRow = el("div", "kf-list-item");
          var hTop = el("div", "kf-item-top");
          hTop.appendChild(el("div", "kf-item-title", ev.title || ev.shopName));
          var isSkip = ev.type === "skipped";
          hTop.appendChild(el("span", "kf-pill " + (isSkip ? "kf-pill-skip" : "kf-pill-buy"), isSkip ? "Kihagyva" : "Megvéve"));
          hRow.appendChild(hTop);
          var m = [ev.shopName];
          if (ev.amountHuf > 0) m.push(Core.formatHuf(ev.amountHuf));
          m.push(formatDateHu(ev.timestamp));
          hRow.appendChild(el("div", "kf-item-meta", m.join(" · ")));
          if (ev.note) hRow.appendChild(el("div", "kf-item-note", ev.note));
          histSec.appendChild(hRow);
        });
      }
      bodyContainer.appendChild(histSec);
    }

    function renderSettingsTab(state, settings) {
      var form = document.createElement("form");

      // Basic settings
      var s1 = el("div", "kf-section");
      s1.appendChild(el("h2", "", "Alapadatok és árfolyamok"));
      var g1 = el("div", "kf-field-grid");

      function makeNumField(labelText, val, min, max, step) {
        var wrap = el("div", "kf-field");
        wrap.appendChild(el("label", "", labelText));
        var inp = el("input", "kf-input");
        inp.type = "number";
        inp.value = String(val);
        if (min !== null) inp.min = String(min);
        if (max !== null) inp.max = String(max);
        if (step !== null) inp.step = String(step);
        inp.required = true;
        wrap.appendChild(inp);
        return { wrap: wrap, input: inp };
      }

      var fWage = makeNumField("Nettó órabér (Ft / óra)", settings.hourlyWageHuf, 100, null, 100);
      var fPayday = makeNumField("Fizetésnap (1–31)", settings.paydayDay, 1, 31, 1);
      g1.appendChild(fWage.wrap);
      g1.appendChild(fPayday.wrap);
      s1.appendChild(g1);

      var g2 = el("div", "kf-field-grid");
      var fEur = makeNumField("EUR árfolyam (Ft)", settings.eurRate, 1, null, 1);
      var fUsd = makeNumField("USD árfolyam (Ft)", settings.usdRate, 1, null, 1);
      g2.appendChild(fEur.wrap);
      g2.appendChild(fUsd.wrap);
      s1.appendChild(g2);
      form.appendChild(s1);

      // Wait & Timeblock
      var s2 = el("div", "kf-section");
      s2.appendChild(el("h2", "", "Várakozási idő és időblokk"));
      var g3 = el("div", "kf-field-grid");
      var fWait = makeNumField("Visszaszámlálás (mp)", settings.waitSeconds, 5, 300, 1);
      var fWishH = makeNumField("Kívánságlista hűtőidő (óra)", settings.wishlistHours, 1, 720, 1);
      g3.appendChild(fWait.wrap);
      g3.appendChild(fWishH.wrap);
      s2.appendChild(g3);

      var tbRow = el("div", "kf-toggle-row");
      var tbLeft = el("div");
      tbLeft.appendChild(el("div", "", "Időblokk (teljes zárolás)"));
      tbLeft.appendChild(el("div", "kf-desc", "Éjfélen átnyúló sáv (pl. 22:00–07:00) is támogatott."));
      var tbCheck = document.createElement("input");
      tbCheck.type = "checkbox";
      tbCheck.className = "kf-switch";
      tbCheck.checked = Boolean(settings.timeBlock.enabled);
      tbRow.appendChild(tbLeft);
      tbRow.appendChild(tbCheck);
      s2.appendChild(tbRow);

      var g4 = el("div", "kf-field-grid");
      var fStart = el("div", "kf-field");
      fStart.appendChild(el("label", "", "Időblokk kezdete"));
      var inStart = el("input", "kf-input");
      inStart.type = "time";
      inStart.value = settings.timeBlock.start;
      inStart.required = true;
      fStart.appendChild(inStart);
      g4.appendChild(fStart);

      var fEnd = el("div", "kf-field");
      fEnd.appendChild(el("label", "", "Időblokk vége"));
      var inEnd = el("input", "kf-input");
      inEnd.type = "time";
      inEnd.value = settings.timeBlock.end;
      inEnd.required = true;
      fEnd.appendChild(inEnd);
      g4.appendChild(fEnd);
      s2.appendChild(g4);
      form.appendChild(s2);

      // Savings goal
      var s3 = el("div", "kf-section");
      s3.appendChild(el("h2", "", "Megtakarítási cél"));
      var g5 = el("div", "kf-field-grid");
      var fGoalName = el("div", "kf-field");
      fGoalName.appendChild(el("label", "", "Cél neve"));
      var inGoalName = el("input", "kf-input");
      inGoalName.type = "text";
      inGoalName.maxLength = 80;
      inGoalName.value = settings.savingsGoalName;
      fGoalName.appendChild(inGoalName);
      g5.appendChild(fGoalName);

      var fGoalAmt = makeNumField("Célösszeg (Ft)", settings.savingsGoalAmountHuf, 0, null, 1000);
      fGoalAmt.input.required = false;
      g5.appendChild(fGoalAmt.wrap);
      s3.appendChild(g5);
      form.appendChild(s3);

      // Built-in shops
      var s4 = el("div", "kf-section");
      s4.appendChild(el("h2", "", "Beépített webshopok"));
      var shopGrid = el("div", "kf-shop-grid");
      var shopChecks = {};
      Core.DEFAULT_SHOPS.forEach(function (shop) {
        var lbl = el("label", "kf-shop-item");
        lbl.appendChild(el("span", "", shop.name));
        var cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "kf-switch";
        cb.checked = Boolean(settings.enabledShops[shop.id]);
        shopChecks[shop.id] = cb;
        lbl.appendChild(cb);
        shopGrid.appendChild(lbl);
      });
      s4.appendChild(shopGrid);
      form.appendChild(s4);

      var saveBtn = el("button", "kf-btn kf-btn-skip", "Beállítások mentése");
      saveBtn.type = "submit";
      saveBtn.style.marginBottom = "12px";
      form.appendChild(saveBtn);

      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var enabledShops = {};
        Object.keys(shopChecks).forEach(function (sid) {
          enabledShops[sid] = shopChecks[sid].checked;
        });
        await actionUpdateSettings({
          hourlyWageHuf: Number(fWage.input.value),
          paydayDay: parseInt(fPayday.input.value, 10),
          eurRate: Number(fEur.input.value),
          usdRate: Number(fUsd.input.value),
          waitSeconds: parseInt(fWait.input.value, 10),
          wishlistHours: parseInt(fWishH.input.value, 10),
          timeBlock: {
            enabled: tbCheck.checked,
            start: inStart.value,
            end: inEnd.value
          },
          savingsGoalName: inGoalName.value,
          savingsGoalAmountHuf: Number(fGoalAmt.input.value),
          enabledShops: enabledShops,
          customSites: settings.customSites
        });
        showToast("Beállítások elmentve!");
        evaluateCurrentUrl(true);
      });
      bodyContainer.appendChild(form);

      // Export / Import / Reset
      var sData = el("div", "kf-section");
      sData.appendChild(el("h2", "", "Adatok exportálása és törlése"));
      sData.appendChild(el("p", "kf-desc", "Minden adat kizárólag a telefonodon tárolódik."));
      var dataBtns = el("div", "kf-btn-row");

      var expBtn = el("button", "kf-btn kf-btn-sm kf-btn-buy", "Export (JSON)");
      expBtn.type = "button";
      expBtn.addEventListener("click", async function () {
        var latest = await actionGetState();
        var payload = {
          app: "Költésfék",
          version: VERSION,
          exportedAt: new Date().toISOString(),
          settings: latest.state.settings,
          wishlist: latest.state.wishlist,
          history: latest.state.history,
          installedAt: latest.state.installedAt
        };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "koltesfek-mentes-" + Core.getLocalDateKey(new Date()) + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 15000);
        showToast("JSON mentés letöltve!");
      });
      dataBtns.appendChild(expBtn);

      var impInput = document.createElement("input");
      impInput.type = "file";
      impInput.accept = "application/json,.json";
      impInput.className = "kf-hidden";
      impInput.addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = async function () {
          try {
            var parsed = JSON.parse(String(reader.result || ""));
            var res = await actionImportData(parsed);
            if (res.ok) {
              showToast("Mentés visszaállítva!");
              renderBody();
            } else {
              showToast("Érvénytelen mentésfájl.", true);
            }
          } catch (err) {
            showToast("Hibás JSON fájl.", true);
          }
          e.target.value = "";
        };
        reader.readAsText(file, "UTF-8");
      });

      var impBtn = el("button", "kf-btn kf-btn-sm kf-btn-buy", "Visszatöltés");
      impBtn.type = "button";
      impBtn.addEventListener("click", function () { impInput.click(); });
      dataBtns.appendChild(impBtn);
      dataBtns.appendChild(impInput);

      var resetBtn = el("button", "kf-btn kf-btn-sm kf-btn-danger", "Összes adat törlése");
      resetBtn.type = "button";
      resetBtn.addEventListener("click", async function () {
        if (!resetArmed) {
          resetArmed = true;
          resetBtn.textContent = "Biztos? Kattints még egyszer";
          setTimeout(function () {
            resetArmed = false;
            resetBtn.textContent = "Összes adat törlése";
          }, 5000);
          return;
        }
        resetArmed = false;
        await actionResetData();
        showToast("Minden helyi adat törölve.");
        renderBody();
      });
      dataBtns.appendChild(resetBtn);
      sData.appendChild(dataBtns);
      bodyContainer.appendChild(sData);

      // About card (Timetrail Ltd.)
      var sAbout = el("div", "kf-section");
      sAbout.appendChild(el("h2", "", "Névjegy"));
      var aboutRow = el("div", "kf-about-row");
      var aboutLeft = el("div");
      aboutLeft.appendChild(el("strong", "", "Költésfék – Userscript (v" + VERSION + ")"));
      aboutLeft.appendChild(el("div", "kf-desc", "Fejlesztő: Timetrail Ltd."));
      aboutRow.appendChild(aboutLeft);
      var siteBtn = el("a", "kf-btn kf-btn-sm kf-btn-buy", "https://timetrail.hu");
      siteBtn.href = "https://timetrail.hu";
      siteBtn.target = "_blank";
      siteBtn.rel = "noopener noreferrer";
      aboutRow.appendChild(siteBtn);
      sAbout.appendChild(aboutRow);
      bodyContainer.appendChild(sAbout);
    }

    backdrop.appendChild(card);
    dialogEl.appendChild(backdrop);
    shadow.appendChild(dialogEl);
    document.documentElement.appendChild(host);

    if (typeof dialogEl.showModal === "function") {
      try {
        dialogEl.showModal();
      } catch (e) {
        dialogEl.setAttribute("open", "");
      }
    } else {
      dialogEl.setAttribute("open", "");
    }
    try {
      card.focus({ preventScroll: true });
    } catch (e) {
      // Ignore focus error
    }

    await renderBody();
  }

  // =========================================================================
  // 7. PÉNZTÁR MEGSZAKÍTÓ KÉPERNYŐ (Top Layer Shadow DOM <dialog>)
  // =========================================================================
  function removeOverlay() {
    if (activeTimerId !== null) {
      clearInterval(activeTimerId);
      activeTimerId = null;
    }
    var existing = document.getElementById(OVERLAY_HOST_ID);
    if (existing) {
      try {
        if (existing.shadowRoot) {
          var dlg = existing.shadowRoot.querySelector("dialog");
          if (dlg && dlg.open) dlg.close();
        }
      } catch (e) {
        // Ignore teardown error
      }
      if (existing.parentNode) existing.parentNode.removeChild(existing);
      unlockScroll();
    }
    if (!document.getElementById(DASHBOARD_HOST_ID)) {
      setFabVisibility(true);
    }
  }

  function showOverlay(matchInfo, state, stats) {
    removeOverlay();
    closeDashboard();
    setFabVisibility(false);
    lockScroll();

    var settings = state.settings;
    var timeBlockStatus = Core.isWithinTimeBlock(settings.timeBlock, new Date());
    var paydayInfo = Core.getPaydayInfo(settings.paydayDay, new Date());
    var detected = detectPagePrice(settings);
    var currentAmountHuf = detected ? detected.amountHuf : 0;
    var pageTitle = extractPageTitle(matchInfo.shopName);

    var host = document.createElement("koltesfek-root");
    host.id = OVERLAY_HOST_ID;
    host.setAttribute("data-koltesfek-shop", matchInfo.shopId);
    applyFullscreenHostStyles(host, 2147483647);
    var shadow = host.attachShadow({ mode: "open" });

    var styleEl = document.createElement("style");
    styleEl.textContent = buildSharedStyles();
    shadow.appendChild(styleEl);

    var dialogEl = document.createElement("dialog");
    dialogEl.className = "kf-dialog";
    dialogEl.setAttribute("aria-label", "Költésfék megszakító képernyő");
    dialogEl.addEventListener("cancel", function (e) {
      e.preventDefault();
    });

    var backdrop = el("div", "kf-backdrop");
    var card = el("div", "kf-card");
    card.setAttribute("tabindex", "-1");

    // Top bar
    var topBar = el("div", "kf-top");
    var brand = el("div", "kf-brand");
    brand.appendChild(el("span", "kf-badge-dot"));
    brand.appendChild(el("span", "", "Költésfék"));
    topBar.appendChild(brand);
    topBar.appendChild(el("span", "kf-shop-pill", matchInfo.shopName));
    card.appendChild(topBar);

    // Title & subtitle
    var titleText = timeBlockStatus.active
      ? "Időblokk aktív – Pénztár zárolva"
      : "Állj meg egy pillanatra!";
    card.appendChild(el("h1", "kf-title", titleText));
    card.appendChild(
      el(
        "p",
        "kf-subtitle",
        timeBlockStatus.active
          ? "A beállított idősávban a pénztár le van zárva, hogy elkerüld az esti vagy impulzív költéseket."
          : "Mielőtt fizetnél, szánj néhány másodpercet arra, hogy átgondold ezt a vásárlást."
      )
    );

    // Time block lock box
    if (timeBlockStatus.active) {
      var lockBox = el("div", "kf-lock-box");
      lockBox.appendChild(
        el("div", "kf-lock-title", "Teljes zárolás: " + settings.timeBlock.start + " – " + settings.timeBlock.end)
      );
      lockBox.appendChild(
        el(
          "div",
          "",
          "Feloldás: " +
            timeBlockStatus.unlockTime +
            " (" +
            Core.formatMinutesDuration(timeBlockStatus.minutesUntilUnlock) +
            " múlva). Addig tedd el a " +
            settings.wishlistHours +
            " órás kívánságlistára, vagy hagyd ki!"
        )
      );
      card.appendChild(lockBox);
    }

    // Payday reminder
    if (paydayInfo.isPostPaydayWindow) {
      card.appendChild(
        el(
          "div",
          "kf-alert",
          "Friss fizetés emlékeztető: a fizetésnap utáni napokban a legkönnyebb túlköltekezni. Tényleg most kell megvenni?"
        )
      );
    }

    // Price & work hours box
    var priceBox = el("div", "kf-price-box");
    var priceRow = el("div", "kf-price-row");
    priceRow.appendChild(el("span", "kf-price-label", detected ? "Felismert összeg" : "Becsült összeg"));
    var priceValEl = el(
      "span",
      "kf-price-val",
      currentAmountHuf > 0 ? Core.formatHuf(currentAmountHuf) : "Nincs felismerve"
    );
    priceRow.appendChild(priceValEl);
    priceBox.appendChild(priceRow);

    var workHoursEl = el("div", "kf-workhours", "");
    var goalHintEl = el("div", "kf-goal-hint", "");

    function refreshPriceDisplays() {
      if (currentAmountHuf > 0) {
        priceValEl.textContent = Core.formatHuf(currentAmountHuf);
        var wh = Core.calculateWorkHours(currentAmountHuf, settings.hourlyWageHuf);
        workHoursEl.textContent =
          "Ez " + wh.formatted + " munkádba kerül (" + Core.formatHuf(settings.hourlyWageHuf) + "/óra alapján).";
        if (settings.savingsGoalAmountHuf > 0) {
          var pct = Math.min(100, Math.round((currentAmountHuf / settings.savingsGoalAmountHuf) * 100));
          goalHintEl.textContent =
            "Ha kihagyod, a(z) „" + settings.savingsGoalName + "” célod " + pct + "%-át teszed félre egyszerre.";
          goalHintEl.style.display = "block";
        } else {
          goalHintEl.style.display = "none";
        }
      } else {
        priceValEl.textContent = "Add meg lent";
        workHoursEl.textContent = "Írd be a kosár összegét Ft-ban, hogy lásd, hány munkaórádba kerül.";
        goalHintEl.style.display = "none";
      }
    }

    priceBox.appendChild(workHoursEl);
    priceBox.appendChild(goalHintEl);

    var editRow = el("div", "kf-price-edit");
    editRow.appendChild(el("label", "", "Összeg (Ft):"));
    var amountInput = el("input", "kf-input");
    amountInput.type = "number";
    amountInput.min = "0";
    amountInput.step = "100";
    amountInput.placeholder = "pl. 12990";
    if (currentAmountHuf > 0) amountInput.value = String(currentAmountHuf);
    amountInput.addEventListener("input", function () {
      var val = parseInt(amountInput.value, 10);
      currentAmountHuf = isFinite(val) && val > 0 ? val : 0;
      refreshPriceDisplays();
    });
    editRow.appendChild(amountInput);
    priceBox.appendChild(editRow);
    refreshPriceDisplays();
    card.appendChild(priceBox);

    // Reflection question
    var qBox = el("div", "kf-question-box");
    qBox.appendChild(el("label", "kf-question-label", "Kell ez? Mire?"));
    var chipsWrap = el("div", "kf-chips");
    var quickReasons = ["Tényleg hiányzik", "Akciós volt", "Csak unatkoztam", "Ajándék", "Ráér később is"];
    var noteInput = el("textarea", "kf-textarea");
    noteInput.placeholder = "Írd le 1 mondatban, miért vennéd meg most…";

    quickReasons.forEach(function (reason) {
      var chip = el("button", "kf-chip", reason);
      chip.type = "button";
      chip.addEventListener("click", function () {
        var allChips = chipsWrap.querySelectorAll(".kf-chip");
        for (var c = 0; c < allChips.length; c++) allChips[c].classList.remove("active");
        chip.classList.add("active");
        noteInput.value = reason;
      });
      chipsWrap.appendChild(chip);
    });
    qBox.appendChild(chipsWrap);
    qBox.appendChild(noteInput);
    card.appendChild(qBox);

    // Countdown (only when NOT in hard time-block)
    var buyBtn = null;
    if (!timeBlockStatus.active) {
      var totalSec = settings.waitSeconds;
      var remainingSec = totalSec;

      var cdWrap = el("div", "kf-countdown-wrap");
      var cdTop = el("div", "kf-countdown-top");
      cdTop.appendChild(el("span", "", "Gondolkodási szünet"));
      var cdLabel = el("span", "", remainingSec + " mp");
      cdTop.appendChild(cdLabel);
      cdWrap.appendChild(cdTop);

      var track = el("div", "kf-progress-track");
      var fill = el("div", "kf-progress-fill");
      track.appendChild(fill);
      cdWrap.appendChild(track);
      card.appendChild(cdWrap);

      buyBtn = el("button", "kf-btn kf-btn-buy", "Mégis megveszem (" + remainingSec + " mp)");
      buyBtn.type = "button";
      buyBtn.disabled = true;

      activeTimerId = setInterval(function () {
        remainingSec -= 1;
        var elapsed = totalSec - Math.max(0, remainingSec);
        var pct = Math.min(100, Math.round((elapsed / totalSec) * 100));
        fill.style.width = pct + "%";

        if (remainingSec <= 0) {
          clearInterval(activeTimerId);
          activeTimerId = null;
          cdLabel.textContent = "Letelt";
          buyBtn.disabled = false;
          buyBtn.textContent = "Mégis megveszem";
        } else {
          cdLabel.textContent = remainingSec + " mp";
          buyBtn.textContent = "Mégis megveszem (" + remainingSec + " mp)";
        }
      }, 1000);
    }

    // Action buttons
    var actions = el("div", "kf-actions");
    var skipBtn = el("button", "kf-btn kf-btn-skip", "Mégsem veszem meg");
    skipBtn.type = "button";

    var wishBtn = el("button", "kf-btn kf-btn-wish", "Kívánságlistára " + settings.wishlistHours + " órára");
    wishBtn.type = "button";

    function renderDoneView(headline, bodyMsg, updatedStats) {
      if (activeTimerId !== null) {
        clearInterval(activeTimerId);
        activeTimerId = null;
      }
      clearNode(card);

      var doneBox = el("div", "kf-done-box");
      doneBox.appendChild(el("h2", "kf-done-title", headline));
      doneBox.appendChild(el("p", "kf-done-text", bodyMsg));

      if (updatedStats) {
        var statBox = el("div", "kf-done-stat");
        statBox.appendChild(el("div", "", "Eddigi megtakarításod: " + Core.formatHuf(updatedStats.totalSavedHuf)));
        statBox.appendChild(el("div", "", "Költésmentes napok sorozata: " + updatedStats.spendFreeStreakDays + " nap"));
        doneBox.appendChild(statBox);
      }

      var doneActions = el("div", "kf-actions");
      var backBtn = el("button", "kf-btn kf-btn-skip", "Vissza az előző oldalra");
      backBtn.type = "button";
      backBtn.addEventListener("click", function () {
        if (window.history.length > 1) {
          window.history.back();
        } else {
          window.location.href = window.location.origin;
        }
      });
      doneActions.appendChild(backBtn);

      var openWishBtn = el("button", "kf-btn kf-btn-buy", "Kívánságlista megnyitása");
      openWishBtn.type = "button";
      openWishBtn.addEventListener("click", function () {
        removeOverlay();
        openDashboard("wishlist");
      });
      doneActions.appendChild(openWishBtn);

      doneBox.appendChild(doneActions);
      card.appendChild(doneBox);
    }

    skipBtn.addEventListener("click", async function () {
      skipBtn.disabled = true;
      var resp = await actionRecordSkip({
        shopId: matchInfo.shopId,
        shopName: matchInfo.shopName,
        title: pageTitle,
        url: window.location.href,
        amountHuf: currentAmountHuf,
        note: noteInput.value
      });
      var savedMsg = currentAmountHuf > 0
        ? "Szuper döntés! Ezzel " + Core.formatHuf(currentAmountHuf) + " maradt a zsebedben."
        : "Szuper döntés! Kihagytad ezt az impulzív vásárlást.";
      renderDoneView("Megtakarítva!", savedMsg, resp.stats);
    });

    wishBtn.addEventListener("click", async function () {
      wishBtn.disabled = true;
      var resp = await actionAddWishlist({
        shopId: matchInfo.shopId,
        shopName: matchInfo.shopName,
        title: pageTitle,
        url: window.location.href,
        amountHuf: currentAmountHuf,
        originalPriceText: detected ? detected.raw : "",
        note: noteInput.value
      });
      renderDoneView(
        "Kívánságlistára téve!",
        "Elmentettük " +
          settings.wishlistHours +
          " órára. Ha lejár az idő, a Költésfék gomb jelzi – és tiszta fejjel dönthetsz róla.",
        resp.stats
      );
    });

    actions.appendChild(skipBtn);
    actions.appendChild(wishBtn);

    if (buyBtn) {
      buyBtn.addEventListener("click", async function () {
        if (buyBtn.disabled) return;
        buyBtn.disabled = true;
        await actionRecordBuy({
          shopId: matchInfo.shopId,
          shopName: matchInfo.shopName,
          title: pageTitle,
          url: window.location.href,
          amountHuf: currentAmountHuf,
          note: noteInput.value
        });
        removeOverlay();
      });
      actions.appendChild(buyBtn);
    }

    card.appendChild(actions);

    if (stats) {
      var footer = el("div", "kf-footer-stats");
      footer.appendChild(el("span", "", "Megtakarítva: " + Core.formatHuf(stats.totalSavedHuf)));
      footer.appendChild(el("span", "", "Költésmentes sorozat: " + stats.spendFreeStreakDays + " nap"));
      card.appendChild(footer);
    }

    backdrop.appendChild(card);
    dialogEl.appendChild(backdrop);
    shadow.appendChild(dialogEl);
    document.documentElement.appendChild(host);

    if (typeof dialogEl.showModal === "function") {
      try {
        dialogEl.showModal();
      } catch (e) {
        dialogEl.setAttribute("open", "");
      }
    } else {
      dialogEl.setAttribute("open", "");
    }
    try {
      card.focus({ preventScroll: true });
    } catch (e) {
      // Ignore focus fallback
    }
  }

  // =========================================================================
  // 8. INDÍTÁS ÉS SPA NAVIGÁCIÓ FIGYELÉSE
  // =========================================================================
  async function evaluateCurrentUrl(force) {
    var currentUrl = window.location.href;
    if (!force && currentUrl === lastCheckedUrl) {
      return;
    }
    lastCheckedUrl = currentUrl;

    await ensureFloatingButton();

    var data = await actionGetState();
    var state = data.state;
    var match = Core.matchCheckoutUrl(currentUrl, state.settings);
    if (!match) {
      removeOverlay();
      return;
    }

    var tb = Core.isWithinTimeBlock(state.settings.timeBlock, new Date());
    var passUntil = state.passes && state.passes[match.shopId];
    if (!tb.active && typeof passUntil === "number" && passUntil > Date.now()) {
      return;
    }

    var existing = document.getElementById(OVERLAY_HOST_ID);
    if (existing && existing.getAttribute("data-koltesfek-shop") === match.shopId) {
      return;
    }

    showOverlay(match, state, data.stats);
  }

  try {
    if (typeof GM_registerMenuCommand === "function") {
      GM_registerMenuCommand("Költésfék – Áttekintő", function () { openDashboard("overview"); });
      GM_registerMenuCommand("Költésfék – Kívánságlista", function () { openDashboard("wishlist"); });
      GM_registerMenuCommand("Költésfék – Beállítások", function () { openDashboard("settings"); });
    }
  } catch (e) {
    // Menu command API is optional
  }

  evaluateCurrentUrl(true);

  window.addEventListener("popstate", function () {
    setTimeout(function () { evaluateCurrentUrl(false); }, 250);
  });

  window.addEventListener("hashchange", function () {
    setTimeout(function () { evaluateCurrentUrl(false); }, 250);
  });

  setInterval(function () {
    if (window.location.href !== lastCheckedUrl) {
      evaluateCurrentUrl(false);
    }
  }, 1000);
})();
