/* Demo 3 — one shared KYB session for both panels.

   The AI panel (js/d3-kyb-agent.js) and the right-panel manual search
   (js/d3-kyb-manual-search.js) both read and write this, so whichever panel the
   user works in, the other follows.

   The flow it describes, after a business has been picked:

     package    Essentials / Insights / Complete          (what to verify)
     add-ons    BAV, adverse media, monitoring            (optional modules)
     inputs     only what the registry does not hold and the choices above
                make necessary: the entity itself (a registry with no automated
                search), the UBO (a registry that hides owners), bank details
                for BAV
     review     one summary, one click to run

   Every choice says up front how many extra fields it adds ("dynamic impact").

     D3KybSession.get() / set(patch, source) / reset(source)
     D3KybSession.packages / .addons / .countries
     D3KybSession.requirements()   which inputs are needed, and how many
     D3KybSession.inputsComplete() are they all filled in?
     D3KybSession.applyInputs(biz) the business with what the user supplied
     D3KybSession.tabAllowed(pkg, tab, addons)

   `set` emits "d3-kyb:session-change" ({ state, changed, source }). Nothing
   here touches the DOM. */
(function () {
  "use strict";

  /* The one list of jurisdictions. `ubo`: whether the registry publishes
     ownership ("public") or not ("private" → a gap the user fills in). */
  var COUNTRIES = [
    { cc: "us", name: "United States", registry: "Secretary of State business registry", the: "the Secretary of State business registry", ubo: "private", finder: true },
    { cc: "gb", name: "United Kingdom", registry: "Companies House", the: "Companies House", ubo: "public", finder: true },
    { cc: "ca", name: "Canada", registry: "Corporations Canada", the: "Corporations Canada", ubo: "private", finder: false },
    { cc: "au", name: "Australia", registry: "ASIC business registry", the: "the ASIC business registry", ubo: "private", finder: true },
    { cc: "de", name: "Germany", registry: "Handelsregister", the: "the Handelsregister", ubo: "private", finder: true },
    { cc: "nl", name: "Netherlands", registry: "KVK business registry", the: "the KVK business registry", ubo: "public", finder: true },
    { cc: "sg", name: "Singapore", registry: "ACRA business registry", the: "the ACRA business registry", ubo: "private", finder: false },
    { cc: "se", name: "Sweden", registry: "Bolagsverket", the: "Bolagsverket", ubo: "public", finder: true }
  ];

  /* What each package puts in the report. Tabs are the report's own tab ids. */
  var PACKAGES = [
    {
      id: "essentials",
      label: "Essentials",
      name: "Business Essentials",
      note: "Existence, active status and registration data",
      tagline: "Baseline entity verification",
      bullets: [
        "Registry active status check",
        "Global sanctions & watchlist screening"
      ],
      tabs: ["overview", "signals"]
    },
    {
      id: "insights",
      label: "Insights",
      name: "Business Insights",
      note: "Adds owners, UBOs and additional data",
      tagline: "Required for standard underwriting & merchant onboarding",
      bullets: [
        "All Essentials features included",
        "Beneficial ownership (UBO) discovery & corporate graph",
        "Financial solvency indicator & filing history"
      ],
      tabs: ["overview", "signals", "ownership", "additional"]
    },
    {
      id: "complete",
      label: "Complete",
      name: "Business Complete",
      note: "Adds web and social insights",
      tagline: "Full due diligence for higher-risk onboarding",
      bullets: [
        "All Insights features included",
        "Web & social insights"
      ],
      tabs: ["overview", "signals", "ownership", "additional", "web"]
    },
    {
      id: "horizon",
      label: "Horizon",
      name: "Business Risk Horizon",
      note: "Risk score and signal-level insights",
      tagline: "AI risk scoring over registry and digital signals",
      bullets: [
        "5-domain AI risk score (Fraud, Financial Health, Digital Signals)",
        "Signal-level evidence behind every domain"
      ],
      recommended: true,
      /* Insights' tabs plus the risk tab; Owners & UBOs still waits for a UBO add-on. */
      tabs: ["overview", "signals", "ownership", "additional", "risk"]
    }
  ];
  var DEFAULT_PACKAGE = "horizon"; /* the package marked Default */

  /* Optional risk modules. `fields` is what each one asks the user for. */
  var ADDONS = [
    { id: "web", name: "Web Insights", short: "Web Insights", note: "", fields: 0, impact: "" },
    { id: "ubo", name: "UBO Discovery", short: "UBO Discovery", note: "", fields: 0, impact: "", privateOnly: true },
    { id: "ubopsc", name: "UBO and PSC Discovery", short: "UBO and PSC Discovery", note: "", fields: 0, impact: "", privateOnly: true },
    { id: "risk", name: "Business Risk Horizon", short: "Business Risk Horizon", note: "5-domain AI risk scoring (Fraud, Financial Health, Digital Signals)", fields: 0, impact: "" }
  ];

  /* Which add-ons a package offers: Essentials has none; Insights gets the full
     list (with the two ownership discovery modules); Complete already covers
     ownership, so those two drop out. */
  function addonsFor(packageId) {
    var id = packageId || state.package;
    if (id === "essentials") return [];
    return ADDONS.filter(function (a) {
      /* Business Risk Horizon is its own verification level now, not an add-on. */
      if (a.id === "risk") return false;
      return !(id === "complete" && a.privateOnly);
    });
  }

  /* One-line description of each verification level. */
  var LEVEL_NOTES = {
    essentials: "Returns vital information such as the business name, registration number, address and status.",
    insights: "Includes additional information such as business activities, industry code as well as details for the first level of ownership.",
    complete: "Returns detailed information on direct & indirect ownership as well as key personnel",
    horizon: "Returns structured business risk score and signal-level insights"
  };
  function levelNote(id) {
    return LEVEL_NOTES[id] || "";
  }

  /* The default level starts with UBO Discovery ticked; every other level starts
     with nothing. */
  function defaultAddons(packageId) {
    return (packageId || state.package) === DEFAULT_PACKAGE ? ["ubo"] : [];
  }

  /* Insights and Complete reports can still run Business Risk Horizon on top of
     the finished report (see d3-kyb-brh-offer.js) — that offer is not the add-on
     picker, so it outlives Horizon leaving the add-on list. */
  function offersBrh(packageId) {
    var id = packageId || state.package;
    return id === "insights" || id === "complete";
  }

  /* Offered and allowed are not the same thing. addonsFor() is the picker, and
     Business Risk Horizon left it when it became a level of its own — but a
     finished Insights or Complete report can still run it, so the session has to
     accept it even though nothing lists it. Without this, set({addons:["risk"]})
     is silently dropped and the report's Run Business Risk Horizon does nothing. */
  function addonAllowed(packageId, id) {
    if (id === "risk") return offersBrh(packageId);
    return addonsFor(packageId).some(function (a) { return a.id === id; });
  }

  /* A few real ABA routing numbers, so the demo can name the bank. */
  var BANKS = {
    "021000021": "JPMorgan Chase",
    "026009593": "Bank of America",
    "121000248": "Wells Fargo",
    "021000089": "Citibank",
    "011401533": "TD Bank",
    "322271627": "JPMorgan Chase"
  };

  /* The saved KYB configuration (Settings → Configuration). Kept in this browser
     (localStorage) so a verification can start from it instead of asking each
     question. null = nothing saved, so TruAI asks step by step. */
  var CONFIG_KEY = "d3-kyb-config";

  function savedConfig() {
    try {
      var raw = window.localStorage.getItem(CONFIG_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || !pkg(c.package)) return null;
      /* Anything saved before Horizon became a level describes a product shape
         that no longer exists — Business Risk Horizon was an add-on then, and a
         level pinned here quietly became the account default. Drop it so the
         demo starts from Business Insights again. */
      if (c.v !== 5) {
        /* Saved before Horizon became the default: it takes the new default —
           Horizon with UBO Discovery — and keeps the country and Finder choice. */
        c = { v: 5, package: DEFAULT_PACKAGE, country: c.country, finder: c.finder, addons: defaultAddons(DEFAULT_PACKAGE) };
        saveConfig(c);
      }
      var offered = addonsFor(c.package).map(function (a) { return a.id; });
      var list = Array.isArray(c.addons) ? c.addons.slice() : [];
      return {
        package: c.package,
        country: savedCountry(),
        finder: c.finder !== false,
        addons: list.filter(function (id, i, all) {
          return offered.indexOf(id) !== -1 && all.indexOf(id) === i;
        })
      };
    } catch (e) {
      return null;
    }
  }

  /* What a verification runs with before anyone is asked anything: the saved
     configuration if Settings holds one, otherwise the account default. The
     manual form has always shown this as "Default configuration" rather than
     asking, and TruAI starts from the same place — the questions are for
     changing it, not for establishing it. */
  function effectiveConfig() {
    var saved = savedConfig();
    if (saved) return saved;
    return {
      package: DEFAULT_PACKAGE,
      country: savedCountry(),
      finder: true,
      addons: defaultAddons(DEFAULT_PACKAGE)
    };
  }

  function saveConfig(cfg) {
    try {
      window.localStorage.setItem(CONFIG_KEY, JSON.stringify({ v: 5, package: cfg.package, country: cfg.country || "us", finder: cfg.finder !== false, addons: cfg.addons || [] }));
    } catch (e) { /* storage blocked: the demo just won't remember */ }
  }

  /* The country is saved on its own, as soon as it is chosen, and starts as United States. */
  var COUNTRY_KEY = "d3-kyb-country";

  function savedCountry() {
    try {
      var c = country(window.localStorage.getItem(COUNTRY_KEY));
      if (c) return c.cc;
      window.localStorage.setItem(COUNTRY_KEY, "us");
    } catch (e) { /* storage blocked */ }
    return "us";
  }

  function saveCountry(cc) {
    try { window.localStorage.setItem(COUNTRY_KEY, country(cc) ? country(cc).cc : "us"); } catch (e) { /* ignore */ }
  }

  function clearConfig() {
    try { window.localStorage.removeItem(CONFIG_KEY); } catch (e) { /* ignore */ }
  }

  var EVENT = "d3-kyb:session-change";

  function blankState() {
    return {
      country: null,
      query: "",
      package: DEFAULT_PACKAGE,
      packageChosen: false,
      addons: defaultAddons(DEFAULT_PACKAGE),
      addonsChosen: false,
      addonsTouched: false, // the user changed the add-ons themselves (so a package change keeps them)
      entity: null, // { id, name, cc } — the business picked so far
      finderEnabled: true, // the user's Business Finder switch (a registry without search ignores it)
      profile: { name: "", regNo: "", address: "", taxId: "" }, // typed in when the registry has no automated search
      profileDoc: false, // a certificate was dropped to auto-fill it
      profileDone: false, // the AI panel has already collected the entity details
      ubo: { name: "", title: "", pct: "", email: "" }, // the primary beneficial owner
      extraUbos: [], // more owners: [{ name, title, pct }]
      uboRoute: "email", // identity check: "email" invite or "docs" collected by the user
      uboProof: false, // a cap table / share register was attached
      bank: { routing: "", account: "", type: "" },
      ownershipSkipped: false,
      inputsDone: false
    };
  }

  /* A fresh session starts from the saved configuration, if there is one. */
  function withConfig(st) {
    var cfg = savedConfig();
    if (cfg) {
      st.package = cfg.package;
      st.packageChosen = true;
      st.addons = cfg.addons.slice();
      st.addonsChosen = true;
      st.addonsTouched = true;
      st.finderEnabled = cfg.finder;
    }
    return st;
  }

  var state = withConfig(blankState());

  function copy(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function clone() {
    return copy(state);
  }

  function pkg(id) {
    for (var i = 0; i < PACKAGES.length; i += 1) {
      if (PACKAGES[i].id === id) return PACKAGES[i];
    }
    return null;
  }

  function addon(id) {
    for (var i = 0; i < ADDONS.length; i += 1) {
      if (ADDONS[i].id === id) return ADDONS[i];
    }
    return null;
  }

  function country(cc) {
    var code = String(cc || "").toLowerCase();
    for (var i = 0; i < COUNTRIES.length; i += 1) {
      if (COUNTRIES[i].cc === code) return COUNTRIES[i];
    }
    return null;
  }

  /* The Web & Social tab also opens for the Web Insights add-on. */
  function tabAllowed(id, tab, addons) {
    if (tab === "findings") return true;
    /* The Business Risk Horizon tab: the Horizon level, or a report the add-on
       was run on top of afterwards. */
    if (tab === "risk") return id === "horizon" || (addons || []).indexOf("risk") !== -1;
    /* Owners & UBOs: Complete includes it; Insights shows it when a UBO add-on is
       selected; Essentials never. The graph and details come from data, not from
       anything the user types. */
    if (tab === "ownership") {
      return id === "complete" || ((id === "insights" || id === "horizon") && hasUboAddon(addons));
    }
    var row = pkg(id) || pkg(DEFAULT_PACKAGE);
    if (row.tabs.indexOf(tab) !== -1) return true;
    return tab === "web" && (addons || []).indexOf("web") !== -1;
  }

  /* "run insights", "with the Complete package", "Business Essentials". A bare
     "complete" or "insights" is ordinary English, so it needs a cue word —
     unless it is the whole message. */
  function packageFromText(text) {
    var t = String(text || "").toLowerCase();
    var named = /\bbusiness\s+(?:risk\s+)?(essentials|insights|complete|horizon)\b/.exec(t);
    if (named) return named[1];
    var cued = /\b(?:use|run|with|switch(?:\s+to)?|change(?:\s+to)?|set(?:\s+to)?|upgrade(?:\s+to)?|choose|pick|select|go\s+with)\s+(?:the\s+)?(essentials|insights|complete|horizon)\b/.exec(t);
    if (cued) return cued[1];
    var trailing = /\b(essentials|insights|complete|horizon)\s+(?:package|tier|plan)\b/.exec(t);
    if (trailing) return trailing[1];
    var bare = /^\s*(essentials|insights|complete|horizon)\s*[.!]?\s*$/.exec(t);
    return bare ? bare[1] : null;
  }

  function normalise(patch) {
    var next = {};
    if ("country" in patch) {
      var row = patch.country ? country(patch.country) : null;
      next.country = row ? row.cc : null;
    }
    if ("query" in patch) next.query = String(patch.query || "").trim();
    if ("package" in patch) next.package = pkg(patch.package) ? patch.package : DEFAULT_PACKAGE;
    if ("packageChosen" in patch) next.packageChosen = !!patch.packageChosen;
    if ("addons" in patch) {
      next.addons = (Array.isArray(patch.addons) ? patch.addons : []).filter(function (id, i, all) {
        return addon(id) && all.indexOf(id) === i;
      });
    }
    /* A package change drops add-ons that level cannot carry. */
    if ("addons" in patch || "package" in patch) {
      var lvl = "package" in next ? next.package : state.package;
      next.addons = ("addons" in next ? next.addons : state.addons).filter(function (id) {
        return addonAllowed(lvl, id);
      });
    }
    if ("addonsChosen" in patch) next.addonsChosen = !!patch.addonsChosen;
    if ("addonsTouched" in patch) next.addonsTouched = !!patch.addonsTouched;
    if ("entity" in patch) {
      var e = patch.entity;
      next.entity = e && e.id ? { id: String(e.id), name: String(e.name || ""), cc: String(e.cc || "").toLowerCase() } : null;
    }
    if ("finderEnabled" in patch) next.finderEnabled = !!patch.finderEnabled;
    if ("profile" in patch) {
      var pr = patch.profile || {};
      next.profile = {
        name: String(pr.name || ""),
        regNo: String(pr.regNo || ""),
        address: String(pr.address || ""),
        taxId: String(pr.taxId || "")
      };
    }
    if ("profileDoc" in patch) next.profileDoc = !!patch.profileDoc;
    if ("profileDone" in patch) next.profileDone = !!patch.profileDone;
    if ("ubo" in patch) {
      var u = patch.ubo || {};
      next.ubo = {
        name: String(u.name || ""),
        title: String(u.title || ""),
        pct: String(u.pct || ""),
        email: String(u.email || "")
      };
    }
    if ("extraUbos" in patch) {
      next.extraUbos = (Array.isArray(patch.extraUbos) ? patch.extraUbos : []).slice(0, 3).map(function (o) {
        return { name: String((o && o.name) || ""), title: String((o && o.title) || ""), pct: String((o && o.pct) || "") };
      });
    }
    if ("uboRoute" in patch) next.uboRoute = patch.uboRoute === "docs" ? "docs" : "email";
    if ("uboProof" in patch) next.uboProof = !!patch.uboProof;
    if ("bank" in patch) {
      var b = patch.bank || {};
      next.bank = {
        routing: String(b.routing || "").replace(/\D/g, "").slice(0, 9),
        account: String(b.account || "").replace(/\D/g, "").slice(0, 17),
        type: String(b.type || "")
      };
    }
    if ("ownershipSkipped" in patch) next.ownershipSkipped = !!patch.ownershipSkipped;
    if ("inputsDone" in patch) next.inputsDone = !!patch.inputsDone;
    return next;
  }

  function set(patch, source) {
    patch = patch || {};
    var next = normalise(patch);
    var changed = [];

    /* Choosing — even the value already selected — is a decision; the AI panel
       only asks until one has been made. */
    if ("package" in patch && !("packageChosen" in next)) next.packageChosen = true;
    if ("addons" in patch && !("addonsChosen" in next)) next.addonsChosen = true;
    /* Toggling an add-on by hand is remembered. Until then a package change brings
       that package's default add-ons (Business Risk Horizon Score) with it. */
    if ("addons" in patch && source === "addons" && !("addonsTouched" in next)) next.addonsTouched = true;
    if ("package" in patch && !("addons" in patch) && !state.addonsTouched && !next.addonsTouched) {
      next.addons = defaultAddons(next.package);
    }

    /* A different business starts the questions over. */
    if ("entity" in next) {
      var was = state.entity && state.entity.id;
      var now = next.entity && next.entity.id;
      if (was !== now) {
        var blank = blankState();
        /* The typed-in entity profile belongs to a hand-entered business: creating
           that business must not wipe what was typed to create it (nor switching country while still by hand). */
        var keepProfile = (!was || /^manual:/.test(was)) && /^manual:/.test(now || "");
        if (!keepProfile) {
          if (!("profile" in next)) next.profile = blank.profile;
          if (!("profileDoc" in next)) next.profileDoc = false;
          if (!("profileDone" in next)) next.profileDone = false;
        }
        if (!("ubo" in next)) next.ubo = blank.ubo;
        if (!("extraUbos" in next)) next.extraUbos = [];
        if (!("uboRoute" in next)) next.uboRoute = "email";
        if (!("uboProof" in next)) next.uboProof = false;
        if (!("bank" in next)) next.bank = blank.bank;
        if (!("ownershipSkipped" in next)) next.ownershipSkipped = false;
        if (!("inputsDone" in next)) next.inputsDone = false;
      }
    }

    Object.keys(next).forEach(function (key) {
      if (JSON.stringify(state[key]) !== JSON.stringify(next[key])) {
        state[key] = next[key];
        changed.push(key);
      }
    });
    if (!changed.length) return false;
    document.dispatchEvent(
      new CustomEvent(EVENT, { detail: { state: clone(), changed: changed, source: source || "" } })
    );
    return true;
  }

  function reset(source) {
    var blank = blankState();
    var cfgR = savedConfig();
    set(
      {
        country: null,
        query: "",
        finderEnabled: cfgR ? cfgR.finder : true,
        package: cfgR ? cfgR.package : blank.package,
        packageChosen: !!cfgR,
        addons: cfgR ? cfgR.addons.slice() : defaultAddons(blank.package),
        addonsChosen: !!cfgR,
        addonsTouched: !!cfgR,
        entity: null,
        profile: blank.profile,
        profileDoc: false,
        profileDone: false,
        ubo: blank.ubo,
        extraUbos: [],
        uboRoute: "email",
        uboProof: false,
        bank: blank.bank,
        ownershipSkipped: false,
        inputsDone: false
      },
      source || "reset"
    );
  }

  /* Does this entity + package hit a registry that hides ownership?
       none     Essentials, or no business picked yet
       public   the registry publishes owners — they are shown, not asked
       private  it does not — the user supplies the UBO (a gap)
       off      it does not, and UBO Discovery is not selected — nothing is asked */
  function ownershipMode() {
    if (!state.entity || !tabAllowed(state.package, "ownership", state.addons)) return "none";
    var row = country(state.entity.cc);
    /* Owners come from data: the registry where it publishes them, our own sources
       otherwise. Nothing is asked of the user. */
    return row && row.ubo === "public" ? "public" : "none";
  }

  function hasUboAddon(list) {
    return (list || []).indexOf("ubo") !== -1 || (list || []).indexOf("ubopsc") !== -1;
  }

  /* Does this country's registry support automated search? When it does not,
     the user types the entity in by hand (the "manual fallback"). */
  function finderSupported(cc) {
    var row = country(cc);
    return !row || row.finder !== false;
  }

  /* On only when the registry supports it AND the user left the switch on. */
  function finderOn(cc) {
    return finderSupported(cc) && state.finderEnabled;
  }

  /* What the user still has to provide, given the registry, the package and the
     add-ons — and how many fields that is. Nothing is asked that the registry
     already holds, and a registry that publishes its owners asks nothing about
     them.
       profile  the entity itself (no automated search): name, number, address
       ubo      "private": the owner the registry hides  ("public": nothing)
       bank     routing + account number (BAV) */
  function requirements() {
    var mode = ownershipMode();
    var ubo = mode;
    if (mode === "private" && state.ownershipSkipped) ubo = "skipped";
    var profile = !!state.entity && !finderOn(state.entity.cc) && !state.profileDone;
    var bank = false; // bank details are no longer asked for
    var uboFields = ubo === "private" ? (state.uboRoute === "email" ? 3 : 2) : 0;
    return {
      ubo: ubo,
      profile: profile,
      bank: bank,
      fields: (profile ? 3 : 0) + uboFields + (bank ? 2 : 0)
    };
  }

  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
  }

  function validAba(v) {
    var d = String(v || "");
    if (!/^\d{9}$/.test(d)) return false;
    var n = d.split("").map(Number);
    return (3 * (n[0] + n[3] + n[6]) + 7 * (n[1] + n[4] + n[7]) + (n[2] + n[5] + n[8])) % 10 === 0;
  }

  function bankName(routing) {
    return validAba(routing) ? BANKS[routing] || "" : "";
  }

  function validPct(v) {
    var n = parseFloat(v);
    return !isNaN(n) && n >= 1 && n <= 100;
  }

  /* nameOnly: the manual form asks for the business name only; registration number and address are optional there. */
  function inputsComplete(nameOnly) {
    var r = requirements();
    if (r.profile && (!state.profile.name.trim() || (!nameOnly && (!state.profile.regNo.trim() || !state.profile.address.trim())))) return false;
    if (r.ubo === "private") {
      if (!state.ubo.name.trim() || !validPct(state.ubo.pct)) return false;
      if (state.uboRoute === "email" && !validEmail(state.ubo.email)) return false;
      /* An extra owner is optional, but once started it must be finished. */
      for (var i = 0; i < state.extraUbos.length; i += 1) {
        var o = state.extraUbos[i];
        if ((o.name.trim() || o.pct) && (!o.name.trim() || !validPct(o.pct))) return false;
      }
    }
    if (r.bank && (!validAba(state.bank.routing) || state.bank.account.length < 4)) return false;
    return true;
  }

  /* "Total: 3 sections | 9 inputs | 2 file uploads" — what the form in front of
     the user actually holds right now. */
  function formSummary() {
    var r = requirements();
    var sections = 0;
    var inputs = 0;
    var uploads = 0;
    if (r.profile) {
      sections += 1;
      inputs += 4;
      uploads += 1; // certificate to auto-fill
    }
    if (r.ubo === "private") {
      sections += 1;
      inputs += 3 + state.extraUbos.length * 3 + (state.uboRoute === "email" ? 1 : 0); // name, title, %, + email
      uploads += 1; // cap table / share register
    }
    if (r.bank) {
      sections += 1;
      inputs += 3; // routing, account, account type
    }
    return { sections: sections, inputs: inputs, uploads: uploads };
  }

  /* "Business Insights + Adverse Media + Bank Account Check" */
  function scopeLabel() {
    var parts = [(pkg(state.package) || pkg(DEFAULT_PACKAGE)).name];
    state.addons.forEach(function (id) {
      parts.push(addon(id).short);
    });
    return parts.join(" + ");
  }

  /* The report reads biz.ownership. What it should show depends on what the
     registry holds and what the user supplied:
       private + owners typed in   the owners they named
       private + skipped           "ownership not disclosed"
       otherwise                   the demo dataset as it is */
  function applyInputs(biz) {
    if (!biz) return biz;
    var r = requirements();
    if (r.ubo !== "private" && r.ubo !== "skipped" && r.ubo !== "off") return biz;
    var out = {};
    Object.keys(biz).forEach(function (k) { out[k] = biz[k]; });
    /* A ready-made graph from the dataset would win over what the user typed. */
    delete out.ownershipGraph;
    if (r.ubo === "skipped" || r.ubo === "off") {
      out.ownership = [];
      out.ownershipUndisclosed = true;
    } else {
      var owners = [{ name: state.ubo.name, title: state.ubo.title, pct: state.ubo.pct }]
        .concat(state.extraUbos)
        .filter(function (o) { return o.name.trim() && validPct(o.pct); });
      out.ownership = owners.map(function (o) {
        return {
          name: o.name.trim(),
          type: "person",
          role: o.title ? o.title : "Beneficial owner",
          pct: parseFloat(o.pct) + "%",
          flagged: false,
          note: "Provided by you — the registry does not disclose ownership."
        };
      });
      out.ownershipUserProvided = true;
    }
    return out;
  }

  window.D3KybSession = {
    EVENT: EVENT,
    countries: COUNTRIES,
    packages: PACKAGES,
    addons: ADDONS,
    addonsFor: addonsFor,
    addonAllowed: addonAllowed,
    DEFAULT_PACKAGE: DEFAULT_PACKAGE,
    defaultAddons: defaultAddons,
    offersBrh: offersBrh,
    levelNote: levelNote,
    hasUboAddon: hasUboAddon,
    savedConfig: savedConfig,
    effectiveConfig: effectiveConfig,
    savedCountry: savedCountry,
    saveCountry: saveCountry,
    saveConfig: saveConfig,
    clearConfig: clearConfig,
    package: pkg,
    addon: addon,
    packageFromText: packageFromText,
    tabAllowed: tabAllowed,
    ownershipMode: ownershipMode,
    requirements: requirements,
    finderOn: finderOn,
    finderSupported: finderSupported,
    formSummary: formSummary,
    validPct: validPct,
    inputsComplete: inputsComplete,
    scopeLabel: scopeLabel,
    bankName: bankName,
    validAba: validAba,
    validEmail: validEmail,
    applyInputs: applyInputs,
    country: country,
    get: clone,
    set: set,
    reset: reset
  };
})();
