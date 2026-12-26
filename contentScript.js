async function init() {
    const AUTO = document.documentElement.dataset.igftMode === "auto";
    if (document.querySelector(".igft-modal:not(.igft-auto)")) return void document.documentElement.removeAttribute("data-igft-mode");
    const staleAuto = document.querySelector(".igft-auto");
    if (staleAuto) staleAuto.remove();
    let e = !1, t = new AbortController, n = 0, i = 0, s = [], a = 0, r = {}, o = !1, autoError = null, activeProgress = null, storageReady;
    if (!AUTO) browser.runtime.onMessage.addListener(msg => {
        if (msg && msg.type === "selectUser" && msg.username) applySelect(msg.username);
    });
    const pageIsDark = () => {
        try {
            for (const el of [document.body, document.documentElement]) {
                const bg = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
                if (bg && bg.length >= 3 && (bg[3] === undefined || +bg[3] > 0.5))
                    return (0.299 * +bg[0] + 0.587 * +bg[1] + 0.114 * +bg[2]) / 255 < 0.35;
            }
        } catch (err) {}
        return false;
    };
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const stored = await browser.storage.local.get("theme").catch(() => ({}));
    let theme = stored.theme === "light" || stored.theme === "dark"
        ? stored.theme
        : (prefersDark || pageIsDark() ? "dark" : "light");

    function toastHost() {
        let host = document.getElementById("igft-toasts");
        if (!host) {
            host = document.createElement("div");
            host.id = "igft-toasts";
            host.className = "igft-toasts";
            document.body.appendChild(host);
        }
        host.dataset.theme = theme;
        return host;
    }

    function makeToast(title, body, options = {}) {
        const el = document.createElement("div");
        el.className = "igft-toast" + (options.kind ? " igft-toast-" + options.kind : "") + (options.username || options.click ? " igft-toast-clickable" : "");
        const t = document.createElement("div");
        t.className = "igft-toast-title";
        t.textContent = title;
        el.appendChild(t);
        if (body) {
            const b = document.createElement("div");
            b.className = "igft-toast-body";
            b.textContent = body;
            el.appendChild(b);
        }
        let timer = null;
        const close = document.createElement("button");
        close.type = "button";
        close.className = "igft-toast-close";
        close.textContent = "×";
        close.addEventListener("click", ev => {
            ev.stopPropagation();
            if (timer) clearTimeout(timer);
            el.remove();
        });
        el.appendChild(close);
        if (options.duration) timer = setTimeout(() => el.remove(), options.duration);
        el.addEventListener("click", options.click || (options.username ? () => {
            browser.runtime.sendMessage({type: "openTracker", username: options.username}).catch(() => {});
            el.remove();
        } : null));
        toastHost().appendChild(el);
        return el;
    }

    function progressToast() {
        const el = makeToast(browser.i18n.getMessage("autoUpdate"), browser.i18n.getMessage("loading") + " (0%)", {});
        const bar = document.createElement("div");
        bar.className = "igft-toast-bar";
        const fill = document.createElement("i");
        bar.appendChild(fill);
        el.appendChild(bar);
        const title = el.querySelector(".igft-toast-title");
        const body = el.querySelector(".igft-toast-body");
        return {
            setTitle(v) { title.textContent = v; },
            setProgress(pct, text) {
                fill.style.width = Math.max(0, Math.min(100, pct)) + "%";
                if (text && body) body.textContent = text;
            },
            remove() { el.remove(); }
        };
    }

    function notify(msg) {
        if (AUTO) {
            autoError = msg;
        } else {
            alert(msg);
        }
    }

    const l = document.body.innerHTML,
        c = l.match(/\\?"viewerId\\?":\\?"(\w+)\\?"/i),
        d = l.match(/\\?"appScopedIdentity\\?":\\?"(\w+)\\?"/i),
        u = l.match(/(?<="csrf_token":").+?(?=")/i),
        m = l.match(/(?<="X-IG-App-ID":").+?(?=")/i),
        g = l.match(/(?<="username":").+?(?=")/i),
        f = g ? g[0] : null;
    let h = c ? c[1] : null;
    h || (h = d ? d[1] : null);
    const p = {"X-Asbd-Id": "129477", "X-Requested-With": "XMLHttpRequest"};
    u && (p["X-Csrftoken"] = u[0]),
    m && (p["X-Ig-App-Id"] = m[0]),
    sessionStorage.getItem("www-claim-v2") && (p["X-Ig-Www-Claim"] = sessionStorage.getItem("www-claim-v2"));

    const w = `<div class="igft-modal${AUTO ? " igft-auto" : ""}" data-theme="${theme}"${AUTO ? ' style="display:none"' : ""}>
        <div class="igft-modal-dialog">
            <div class="igft-modal-content">
                <div class="igft-modal-body">
                    <div class="igft-header">
                        <div class="igft-h1">${browser.i18n.getMessage("extName")}</div>
                        <button type="button" class="igft-theme-btn" id="themeToggle"></button>
                    </div>
                    <div class="p-4">
                        <div class="info">${browser.i18n.getMessage("modalDescription")} v${browser.runtime.getManifest().version} &middot; <a href="#" id="aboutLink">${browser.i18n.getMessage("about")}</a></div>
                        <div class="status">
                            <form>
                                <input type="text" class="mr-2" id="addInput" placeholder="${browser.i18n.getMessage("usernameInput")}" required>
                                <button type="submit" class="btn-primary" id="addButton">${browser.i18n.getMessage("add")}</button>
                            </form>
                        </div>
                        <div class="users"></div>
                    </div>
                    <div class="tabs" style="display:none">
                        <div>
                            <input type="radio" name="type" id="following" value="following">
                            <label for="following">${browser.i18n.getMessage("following")} (<span id="ncount">0</span>)</label>
                        </div>
                        <div>
                            <input type="radio" name="type" id="unfollowed" value="unfollowed">
                            <label for="unfollowed">${browser.i18n.getMessage("unfollowed")} (<span id="ucount">0</span>)</label>
                        </div>
                    </div>
                    <div class="tab-content" id="tab-following"></div>
                    <div class="tab-content" id="tab-unfollowed"></div>
                </div>
            </div>
        </div>
    </div>`;
    document.body.insertAdjacentHTML("afterbegin", w);
    if (!AUTO) document.body.style.overflowY = "hidden";

    const v = document.querySelector(".igft-modal");
    const themeToggle = document.getElementById("themeToggle");
    function applyTheme(value) {
        theme = value;
        v.dataset.theme = value;
        themeToggle.textContent = browser.i18n.getMessage(value === "dark" ? "lightMode" : "darkMode");
        themeToggle.title = browser.i18n.getMessage(value === "dark" ? "switchToLight" : "switchToDark");
        themeToggle.setAttribute("aria-label", themeToggle.title);
    }
    applyTheme(theme);
    themeToggle.addEventListener("click", function () {
        applyTheme(theme === "dark" ? "light" : "dark");
        browser.storage.local.set({theme});
    });
    if (v.addEventListener("click", function (n) {
        if (n.target.matches(".igft-modal-dialog") || n.target.matches(".igft-modal"))
            return v.remove(), document.body.style.overflowY = "visible", e = !1, void t.abort();
    }), !h)
        return AUTO ? (v.remove(), document.documentElement.removeAttribute("data-igft-mode"), void 0) : void (document.querySelector(".igft-modal .status").innerHTML = '<span class="circle danger"></span> ' + browser.i18n.getMessage("loginWarning"));

    let y = document.getElementById("addButton");
    document.getElementById("aboutLink").addEventListener("click", function (e) {
        e.preventDefault();
        browser.runtime.sendMessage({type: "openAbout"}).catch(() => {
            window.open(browser.runtime.getURL("about.html"), "_blank");
        });
    });
    document.querySelector(".igft-modal form").addEventListener("submit", function (e) {
        e.preventDefault();
        const t = document.getElementById("addInput"), n = t.value.trim().replace(/^@+/, "");
        if ("" == n) return notify(browser.i18n.getMessage("emptyAlert"));
        G(n), t.value = "", t.blur();
    });

    function b(e) {
        const t = {};
        return (e || []).filter(e => !t[e.id] && (t[e.id] = !0, !0));
    }

    function M(e, t = "") {
        const n = e.full_name.length > 0 ? e.full_name : "&nbsp;";
        return '<a id="user_' + e.id + '" href="https://www.instagram.com/' + e.username + '/" target="_blank" class="row flex items-center justify-between"><span class="flex items-center"><img src="' + e.profile_pic + '" loading="lazy"><span class="flex flex-col"><span>@' + e.username + '</span><span style="color:#aaa">' + n + '</span></span></span><span class="accountbadge">' + t + "</span></a>";
    }

    function E() {
        if (P()) return;
        let e = "";
        s.forEach((t, n) => {
            const i = s[n].following;
            let r = i.length > 0 ? i[i.length - 1].date : null;
            r = null === r ? browser.i18n.getMessage("never") : r == D() ? browser.i18n.getMessage("today") : function (e) {
                let t = e.split("-");
                return new Date(t[0], t[1] - 1, t[2]);
            }(r).toLocaleDateString();
            e += '<div class="user ' + (a == n ? "active" : "") + '" id="' + n + '"><div class="flex items-center"><img src="' + t.profile_pic + '"><div><div>@' + t.username + '</div><div class="userinfo">' + browser.i18n.getMessage("totalFollowing") + ": " + (t.count || 0).toLocaleString() + ' | ' + browser.i18n.getMessage("lastLoad") + ": " + r + '</div></div></div><div class="actions"><button type="button" class="igft-auto-switch' + (t.autoUpdate ? " on" : "") + '" role="switch" aria-checked="' + (t.autoUpdate ? "true" : "false") + '" title="' + browser.i18n.getMessage("autoUpdateHint") + '"><span class="igft-auto-label">' + browser.i18n.getMessage(t.autoUpdate ? "autoOn" : "autoOff") + '</span><span class="igft-auto-track"><i></i></span></button><svg xmlns="http://www.w3.org/2000/svg" class="sync" viewBox="0 0 512 512"><path d="M142.9 142.9c-17.5 17.5-30.1 38-37.8 59.8c-5.9 16.7-24.2 25.4-40.8 19.5s-25.4-24.2-19.5-40.8C55.6 150.7 73.2 122 97.6 97.6c87.2-87.2 228.3-87.5 315.8-1L455 55c6.9-6.9 17.2-8.9 26.2-5.2s14.8 12.5 14.8 22.2l0 128c0 13.3-10.7 24-24 24l-8.4 0c0 0 0 0 0 0L344 224c-9.7 0-18.5-5.8-22.2-14.8s-1.7-19.3 5.2-26.2l41.1-41.1c-62.6-61.5-163.1-61.2-225.3 1zM16 312c0-13.3 10.7-24 24-24l7.6 0 .7 0L168 288c9.7 0 18.5 5.8 22.2 14.8s1.7 19.3-5.2 26.2l-41.1 41.1c62.6 61.5 163.1 61.2 225.3-1c17.5-17.5 30.1-38 37.8-59.8c5.9-16.7 24.2-25.4 40.8-19.5s25.4 24.2 19.5 40.8c-10.8 30.6-28.4 59.3-52.9 83.8c-87.2 87.2-228.3 87.5-315.8 1L57 457c-6.9 6.9-17.2 8.9-26.2 5.2S16 449.7 16 440l0-119.6 0-.7 0-7.6z"/></svg><svg xmlns="http://www.w3.org/2000/svg" class="trash" viewBox="0 0 448 512"><path d="M170.5 51.6L151.5 80l145 0-19-28.4c-1.5-2.2-4-3.6-6.7-3.6l-93.7 0c-2.7 0-5.2 1.3-6.7 3.6zm147-26.6L354.2 80 368 80l48 0 8 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-8 0 0 304c0 44.2-35.8 80-80 80l-224 0c-44.2 0-80-35.8-80-80l0-304-8 0c-13.3 0-24-10.7-24-24S10.7 80 24 80l8 0 48 0 13.8 0 36.7-55.1C140.9 9.4 158.4 0 177.1 0l93.7 0c18.7 0 36.2 9.4 46.6 24.9zM80 128l0 304c0 17.7 14.3 32 32 32l224 0c17.7 0 32-14.3 32-32l0-304L80 128zm80 64l0 208c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-208c0-8.8 7.2-16 16-16s16 7.2 16 16zm80 0l0 208c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-208c0-8.8 7.2-16 16-16s16 7.2 16 16zm80 0l0 208c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-208c0-8.8 7.2-16 16-16s16 7.2 16 16z"/></svg></div></div>';
        });
        document.querySelector(".users").innerHTML = e;
    }

    function L() {
        if (P()) return;
        let e = "";
        if (0 == s.length)
            return document.querySelector(".tabs").style.display = "none", document.querySelectorAll(".tab-content").forEach(e => {
                e.innerHTML = "", e.style.display = "none";
            }), void document.querySelectorAll('input[type="radio"][name="type"]').forEach(e => {
                e.checked = !1;
            });
        document.querySelector(".tabs").style.display = "block";
        document.querySelector('.tabs input[type="radio"]:checked') || (document.getElementById("following").checked = !0, document.getElementById("tab-following").style.display = "block");
        const t = s[a].following, n = D();
        if (1 == t.length && t[0].date == n)
            return e = '<div class="banner success">' + browser.i18n.getMessage("successBanner") + "</div>", document.getElementById("tab-following").innerHTML = e, document.getElementById("tab-unfollowed").innerHTML = e, document.getElementById("ucount").innerHTML = 0, void (document.getElementById("ncount").innerHTML = 0);
        if (t.length < 2)
            return e = '<div class="banner">' + browser.i18n.getMessage("noComparisonYet") + "</div>", document.getElementById("tab-following").innerHTML = e, document.getElementById("tab-unfollowed").innerHTML = e, document.getElementById("ucount").innerHTML = 0, void (document.getElementById("ncount").innerHTML = 0);
        const i = b(t[0].users), o = b(t[1].users);
        let l = {};
        for (const item of i) l[item.id] = !0;
        let c = {};
        for (const item of o) c[item.id] = !0;
        const d = s[a].id, u = r[d] || [], m = i.filter(e => void 0 === c[e.id]);
        e = "";
        m.forEach(t => {
            const n = !0 === t.disabled ? '<span class="danger">' + browser.i18n.getMessage("disabledAccount") + "</span>" : "";
            e += M(t, n);
        });
        0 == m.length && (e = '<div class="banner">' + browser.i18n.getMessage("noUnfollowed") + "</div>");
        document.getElementById("tab-unfollowed").innerHTML = e;
        const g = o.filter(e => void 0 === l[e.id]);
        e = "";
        g.forEach(t => {
            u.includes(t.id) && (t.reactivated = !0);
            const n = t.reactivated ? '<span class="success">' + browser.i18n.getMessage("enabledAccount") + "</span>" : "";
            e += M(t, n);
        });
        0 == g.length && (e = '<div class="banner">' + browser.i18n.getMessage("noNewFollowing") + "</div>");
        document.getElementById("tab-following").innerHTML = e;
        document.getElementById("ucount").innerHTML = m.length;
        document.getElementById("ncount").innerHTML = g.length;
    }

    async function S(e, n) {
        try {
            const i = "https://www.instagram.com/api/v1/friendships/" + e + "/following/?count=12&query=" + encodeURIComponent(n.username) + "&search_surface=follow_list_page",
                s = await fetch(i, {headers: p, signal: t.signal});
            if (200 != s.status) return null;
            const a = await s.json().catch(() => null);
            return a && Array.isArray(a.users) ? a.users.some(e => R(e).id == n.id) : null;
        } catch (e) {
            return null;
        }
    }

    async function I(e) {
        if (!o) {
            try {
                const n = await fetch("https://www.instagram.com/api/v1/users/" + e + "/info/", {headers: p, signal: t.signal});
                if (404 == n.status) return {disabled: !0, username: null};
                if (429 == n.status && (o = !0), 200 == n.status) {
                    const e = await n.json().catch(() => null);
                    return e && e.user ? {disabled: !1, username: e.user.username || null} : {disabled: !0, username: null};
                }
            } catch (e) {
                return null;
            }
            if (P()) return null;
        }
        try {
            const t = await q(e);
            return t ? {disabled: !1, username: t.username || null} : {disabled: !0, username: null};
        } catch (e) {
            return null;
        }
    }

    document.querySelector(".users").addEventListener("click", t => {
        const n = t.target.closest(".user");
        if (n && !e) {
            if (document.querySelectorAll(".user").forEach(e => e.classList.remove("active")), n.classList.add("active"), index = parseInt(n.id), t.target.closest(".igft-auto-switch"))
                return s[index].autoUpdate = !s[index].autoUpdate, browser.storage.local.set({data: s}), void E();
            if (t.target.closest(".trash")) {
                if (!confirm(browser.i18n.getMessage("confirmAlert"))) return;
                return s.splice(index, 1), browser.storage.local.set({data: s}), a = 0, E(), void L();
            }
            t.target.closest(".sync") && G(s[index].username);
            a = index;
            L();
        }
    });

    document.querySelectorAll('.tabs input[type="radio"]').forEach(e => {
        e.addEventListener("change", function () {
            const e = this.value;
            document.querySelectorAll(".tab-content").forEach(e => {
                e.style.display = "none";
            });
            document.querySelector(`#tab-${e}`).style.display = "block";
        });
    });

    storageReady = browser.storage.local.get(["data", "disabledAccounts"]).then(e => {
        if (void 0 !== e.data && (s = e.data, s.forEach(e => delete e.followers), E(), L()),
            void 0 !== e.disabledAccounts && (r = e.disabledAccounts),
            void 0 !== e.limit)
            i = e.limit;
    });

    async function applySelect(username) {
        await storageReady;
        if (AUTO) return;
        const idx = s.findIndex(u => u.username === username);
        if (idx >= 0) {
            a = idx;
            E();
            L();
        }
    }

    const x = "27937681195819736";

    function k(e) {
        const t = document.documentElement.innerHTML.match(new RegExp('\\["' + e + '",\\[\\],\\{"token":"([^"]+)"'));
        return t ? t[1] : null;
    }

    const A = k("DTSGInitialData"), T = k("LSD");

    async function q(e) {
        const n = {
            av: c ? c[1] : "0",
            __user: "0",
            __a: "1",
            __comet_req: "7",
            fb_api_caller_class: "RelayModern",
            fb_api_req_friendly_name: "PolarisProfilePageContentQuery",
            doc_id: x,
            server_timestamps: "true",
            variables: JSON.stringify({
                id: String(e),
                render_surface: "PROFILE",
                enable_integrity_filters: !0,
                __relay_internal__pv__PolarisCannesGuardianExperienceEnabledrelayprovider: !0,
                __relay_internal__pv__PolarisCASB976ProfileEnabledrelayprovider: !1,
                __relay_internal__pv__PolarisRepostsConsumptionEnabledrelayprovider: !1,
                __relay_internal__pv__PolarisWebSchoolsEnabledrelayprovider: !1
            })
        }, i = {...p, "X-Fb-Friendly-Name": "PolarisProfilePageContentQuery"};
        A && (n.fb_dtsg = A, n.jazoest = "2" + [...A].reduce((e, t) => e + t.charCodeAt(0), 0));
        T && (n.lsd = T, i["X-Fb-Lsd"] = T);
        const s = await fetch("https://www.instagram.com/graphql/query", {
            method: "POST",
            headers: i,
            body: new URLSearchParams(n),
            credentials: "include",
            signal: t.signal
        });
        if (200 != s.status) throw browser.i18n.getMessage("limitError");
        const a = (await s.text()).replace(/^for\s*\(;;\);/, "");
        let r = null;
        try {
            r = JSON.parse(a);
        } catch (e) {}
        if (!r)
            throw console.log("Profile Tracker: GraphQL responded without JSON", {fb_dtsg: !!A, lsd: !!T, body: a.slice(0, 300)}), browser.i18n.getMessage("limitError");
        if (!(r.data && r.data.user) && Array.isArray(r.errors) && r.errors.some(e => !e.is_transient && Array.isArray(e.path) && "user" == e.path[0]))
            return null;
        if (!r.data || r.errors)
            throw console.log("Profile Tracker: GraphQL responded with error", r), browser.i18n.getMessage("limitError");
        return r.data.user || null;
    }

    function B() {
        const e = Math.floor(2e3 * Math.random()) + 1e3;
        return new Promise(n => {
            function i() {
                clearTimeout(s), t.signal.removeEventListener("abort", i), n();
            }
            const s = setTimeout(i, e);
            t.signal.addEventListener("abort", i, {once: !0});
        });
    }

    function P() {
        return t.signal.aborted;
    }

    function H() {
        y.disabled = !1;
        y.innerText = browser.i18n.getMessage("add");
    }

    function C(e) {
        e <= n || e >= 1 || (n = e, y.innerText = browser.i18n.getMessage("loading") + " (" + Math.round(100 * e) + "%)");
        if (AUTO && activeProgress) activeProgress.setProgress(Math.round(100 * e), browser.i18n.getMessage("loading") + " (" + Math.round(100 * e) + "%)");
    }

    function $() {
        const e = document.querySelector(".loading");
        e && e.classList.remove("loading");
    }

    function D() {
        const e = new Date;
        return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`;
    }

    function R(e) {
        return {
            id: String(void 0 !== e.pk ? e.pk : e.pk_id),
            username: e.username,
            full_name: e.full_name || "",
            profile_pic: e.profile_pic_url
        };
    }

    const N = 200, z = 100;

    async function j(e, n) {
        const i = await fetch(function (e, t) {
            let n = "https://www.instagram.com/api/v1/friendships/" + e + "/following/?count=" + N;
            return t && (n += "&max_id=" + encodeURIComponent(t)), n;
        }(e, n), {headers: p, signal: t.signal});
        if (200 != i.status) throw browser.i18n.getMessage("limitError");
        return i.json();
    }

    async function F(e) {
        const n = await async function (e) {
            const n = e.toLowerCase();
            try {
                const i = await fetch("https://www.instagram.com/api/v1/web/search/topsearch/?context=blended&query=" + encodeURIComponent(e), {headers: p, signal: t.signal});
                if (200 == i.status) {
                    const e = ((await i.json()).users || []).find(e => e.user && e.user.username && e.user.username.toLowerCase() == n);
                    if (e) return String(e.user.pk);
                }
            } catch (e) {}
            if (P()) return null;
            let i = !1;
            try {
                const n = await fetch("https://www.instagram.com/" + encodeURIComponent(e) + "/", {credentials: "include", signal: t.signal});
                if (404 == n.status && (i = !0), 200 == n.status) {
                    const t = function (e, t) {
                        const n = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                            i = [new RegExp('"id":"(\\d+)","username":"' + n + '"', "i"), new RegExp('"username":"' + n + '","id":"(\\d+)"', "i"), /"profilePage_(\d+)"/, /"profile_id":"(\d+)"/, /"owner":\{"id":"(\d+)"/];
                        for (const t of i) {
                            const n = e.match(t);
                            if (n) return n[1];
                        }
                        return null;
                    }(await n.text(), e);
                    if (t) return t;
                }
            } catch (e) {}
            if (i) throw browser.i18n.getMessage("userNotFound");
            return null;
        }(e);
        if (!n) throw browser.i18n.getMessage("tryAnotherAccount");
        if (o) return X(e, n);
        const i = await fetch("https://www.instagram.com/api/v1/users/" + n + "/info/", {headers: p, signal: t.signal});
        if (404 == i.status) throw browser.i18n.getMessage("userNotFound");
        if (429 == i.status && (o = !0), 200 != i.status) {
            if (P()) throw browser.i18n.getMessage("limitError");
            return X(e, n);
        }
        const s = await i.json().catch(() => null), a = s ? s.user : null;
        if (!a) throw browser.i18n.getMessage("tryAnotherAccount");
        let r = !1;
        return a.friendship_status ? r = !!a.friendship_status.following : a.is_private && (r = await U(n)), {
            id: String(void 0 !== a.pk ? a.pk : n),
            username: a.username ? a.username : e,
            profile_pic: a.profile_pic_url,
            count: a.following_count ? a.following_count : 0,
            is_private: !!a.is_private,
            followed_by_viewer: r
        };
    }

    async function X(e, t) {
        const n = await q(t);
        if (!n) throw browser.i18n.getMessage("userNotFound");
        const i = !!n.is_private;
        let s = !(!n.friendship_status || !n.friendship_status.following);
        return !s && i && (s = await U(t)), {
            id: String(n.pk || n.id || t),
            username: n.username ? n.username : e,
            profile_pic: n.profile_pic_url || n.hd_profile_pic_url_info && n.hd_profile_pic_url_info.url,
            count: n.following_count ? n.following_count : 0,
            is_private: i,
            followed_by_viewer: s
        };
    }

    async function U(e) {
        try {
            const n = await fetch("https://www.instagram.com/api/v1/friendships/show/" + e + "/", {headers: p, signal: t.signal});
            if (200 != n.status) return !1;
            return !!(await n.json()).following;
        } catch (e) {
            return !1;
        }
    }

    async function G(t) {
        let o = null;
        s.length > 0 && s.forEach((e, n) => {
            e.username == t && (o = n);
        });
        null != o && function (e) {
            spinIndex = e;
            const t = document.getElementById(e);
            t && t.querySelector(".sync").classList.add("loading");
        }(o);
        n = 0;
        y.disabled = !0;
        y.innerText = browser.i18n.getMessage("loading") + " (" + n + "%)";
        C(0);
        e = !0;
        try {
            const n = await F(t);
            if (P()) return;
            if (n.is_private && !n.followed_by_viewer && n.username != f)
                throw browser.i18n.getMessage("privateAccount");
            const l = {id: n.id, username: n.username, profile_pic: n.profile_pic, count: n.count, following: []};
            null == o ? (s.push(l), a = s.length - 1) : (s[o].profile_pic = l.profile_pic, s[o].count = l.count, a = o);
            await async function (t) {
                e = !0;
                const n = {};
                let a = [];
                async function o(e) {
                    const i = s[t].count, r = N - z, o = i > 0 ? 2 * Math.ceil(i / r) + 10 : 400, l = Math.max(1, Math.ceil(i / r)), c = {};
                    let d = 0, u = "", m = 0, g = 0, f = 0, h = 0, p = 0;
                    for (; m < o;) {
                        const i = await j(s[t].id, u);
                        if (m++, i.special_empty_state && 0 == a.length && 0 == (i.users || []).length)
                            throw browser.i18n.getMessage("restrictedList");
                        (i.users || []).forEach(e => {
                            g++;
                            const t = R(e);
                            c[t.id] && f++;
                            c[t.id] = !0;
                            n[t.id] || (n[t.id] = !0, a.push(t), p++);
                        });
                        const o = [0, .9, .97, .99], w = o[Math.min(e, o.length - 2)];
                        C(w + (o[Math.min(e + 1, o.length - 1)] - w) * Math.min(m / l, .99));
                        const v = i.next_max_id;
                        if (null == v || "" === v) break;
                        if (/^\d+$/.test(String(v))) {
                            const e = Number(v) - d;
                            let t = r;
                            e > 0 && (t = Math.max(Math.ceil(e / 2), e - z));
                            h += Math.max(0, e - t);
                            d += t;
                            u = String(d);
                        } else {
                            if (String(v) == u) break;
                            u = String(v);
                        }
                        if (await B(), P()) return {lost: 0, added: p};
                    }
                    const w = Math.max(0, f - h);
                    console.log("Profile Tracker: pass " + (e + 1) + ", " + m + " pages, " + g + " received, " + f + " duplicates (" + h + " from overlap), " + w + " lost, " + p + " added, " + a.length + " unique, profile count " + i);
                    return {lost: w, added: p};
                }
                const l = 3;
                try {
                    const c = s[t].count;
                    let d = null;
                    for (let e = 0; e < l; e++) {
                        if (e > 0 && (await B(), P())) return;
                        const t = await o(e);
                        if (P()) return;
                        const n = Math.max(a.length, 1);
                        d = null === d ? t.lost : d * t.lost / n;
                        const i = c > 0 && a.length < .95 * c;
                        if (e > 0 && 0 == t.added) break;
                        if (d < 1 && !i) break;
                    }
                    c > 0 && a.length < .95 * c && console.log("Profile Tracker: " + a.length + "/" + c + " profiles loaded");
                    const u = s[t].following;
                    if (u.length > 0) {
                        const e = b(u[u.length - 1].users), i = e.filter(e => !n[e.id]).slice(0, 30);
                        for (let e = 0; e < i.length; e++) {
                            const r = i[e];
                            if (y.innerText = browser.i18n.getMessage("checking") + " (" + (e + 1) + "/" + i.length + ")", AUTO && activeProgress && activeProgress.setProgress(100, browser.i18n.getMessage("checking") + " (" + (e + 1) + "/" + i.length + ")"), await B(), P()) return;
                            let o = await S(s[t].id, r);
                            if (!1 === o) {
                                if (await B(), P()) return;
                                const e = await I(r.id);
                                if (null === e) continue;
                                if (!e.disabled && e.username && e.username != r.username) {
                                    if (r.username = e.username, await B(), P()) return;
                                    o = await S(s[t].id, r);
                                }
                                !1 === o && (r.disabled = e.disabled);
                            }
                            !0 === o && (delete r.disabled, n[r.id] = !0, a.push({id: r.id, username: r.username, full_name: r.full_name || "", profile_pic: r.profile_pic}));
                        }
                        const o = r[s[t].id] || [];
                        a.forEach(e => {
                            o.includes(e.id) && (e.reactivated = !0);
                        });
                        r[s[t].id] = e.filter(e => !0 === e.disabled).map(e => e.id);
                    }
                    e = !1;
                    H();
                    $();
                    u.push({date: D(), users: a});
                    u.length > 2 && u.shift();
                    i++;
                    await browser.storage.local.set({data: s, limit: i, disabledAccounts: r});
                    E();
                    L();
                } catch (t) {
                    if (e = !1, P()) return;
                    H();
                    $();
                    notify(t);
                }
            }(a);
        } catch (t) {
            if (e = !1, P()) return;
            H();
            $();
            notify(t);
        }
    }

    async function autoRun() {
        let stored;
        try {
            stored = await browser.storage.local.get(["data", "disabledAccounts", "limit", "theme", "autoAttempt"]);
        } catch (err) {
            return;
        }
        if (stored.theme === "light" || stored.theme === "dark") theme = stored.theme;
        s = stored.data || [];
        r = stored.disabledAccounts || {};
        if (void 0 !== stored.limit) i = stored.limit;
        const today = D();
        const failed = stored.autoAttempt && stored.autoAttempt.date === today ? (stored.autoAttempt.failed || []) : [];
        const targets = s.filter(u => u.autoUpdate === true && !failed.includes(u.username) &&
            (!u.following || !u.following.length || u.following[u.following.length - 1].date !== today));
        if (!targets.length) return;
        const progress = progressToast();
        activeProgress = progress;
        try {
            for (const target of targets) {
                const idx = s.findIndex(u => u.username === target.username);
                const before = s[idx] && s[idx].following ? s[idx].following.slice(-2) : [];
                autoError = null;
                progress.setTitle(browser.i18n.getMessage("autoUpdating", [target.username]));
                progress.setProgress(0, browser.i18n.getMessage("loading") + " (0%)");
                try {
                    await G(target.username);
                } catch (err) {
                    autoError = err;
                }
                if (autoError) {
                    failed.push(target.username);
                    makeToast(browser.i18n.getMessage("autoUpdateFailed", [target.username]), String(autoError), {kind: "error", duration: 8000});
                    continue;
                }
                const after = s[idx] && s[idx].following ? s[idx].following.slice(-2) : [];
                if (!before.length) {
                    makeToast(browser.i18n.getMessage("autoUpdateFirst", [target.username]), browser.i18n.getMessage("firstSnapshot"), {kind: "info", username: target.username, duration: 6000});
                    continue;
                }
                const prev = {}, curr = {};
                b(before[before.length - 1].users).forEach(u => prev[u.id] = !0);
                b(after.length ? after[after.length - 1].users : []).forEach(u => curr[u.id] = !0);
                const added = Object.keys(curr).filter(id => !prev[id]).length;
                const removed = Object.keys(prev).filter(id => !curr[id]).length;
                if (added || removed) {
                    const parts = [];
                    if (added) parts.push(browser.i18n.getMessage("startedFollowingCount", [String(added)]));
                    if (removed) parts.push(browser.i18n.getMessage("unfollowedCount", [String(removed)]));
                    makeToast(browser.i18n.getMessage("newUpdates", [target.username]), browser.i18n.getMessage("clickToView", [parts.join(", ")]), {kind: "update", username: target.username});
                } else {
                    makeToast(browser.i18n.getMessage("noChanges", [target.username]), browser.i18n.getMessage("checkedToday"), {kind: "info", username: target.username, duration: 4000});
                }
            }
            await browser.storage.local.set({autoAttempt: {date: today, failed}});
        } finally {
            activeProgress = null;
            progress.remove();
        }
    }

    if (AUTO) {
        try {
            await autoRun();
        } catch (err) {
            makeToast(browser.i18n.getMessage("autoUpdateError"), String(err), {kind: "error", duration: 8000});
        } finally {
            v.remove();
            document.documentElement.removeAttribute("data-igft-mode");
        }
        return;
    }
}
init();
