let pendingTabId = null;

async function inject(tabId) {
    try {
        await browser.scripting.insertCSS({
            files: ["contentScript.css"],
            origin: "USER",
            target: {tabId}
        });
    } catch (e) {
        await browser.scripting.insertCSS({
            files: ["contentScript.css"],
            target: {tabId}
        });
    }
    await browser.scripting.executeScript({
        files: ["contentScript.js"],
        target: {tabId}
    });
}

browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (tabId !== pendingTabId || changeInfo.status !== "complete") return;
    if (!tab.url || !tab.url.startsWith("https://www.instagram.com/")) return;
    pendingTabId = null;
    try {
        await inject(tabId);
    } catch (e) {
        console.error("Instagram Following Tracker:", e);
    }
});

browser.action.onClicked.addListener(async (tab) => {
    try {
        if (tab.url && tab.url.startsWith("https://www.instagram.com/")) {
            await inject(tab.id);
            return;
        }
        const newTab = await browser.tabs.create({url: "https://www.instagram.com/"});
        pendingTabId = newTab.id;
    } catch (e) {
        console.error("Instagram Following Tracker:", e);
    }
});

browser.runtime.onMessage.addListener((msg, sender) => {
    if (!sender.tab) return;
    if (msg.type === "autoUpdate") {
        return browser.scripting.executeScript({
            files: ["contentScript.js"],
            target: {tabId: sender.tab.id}
        }).catch(e => console.error("Instagram Following Tracker:", e));
    }
    if (msg.type === "openAbout") {
        return browser.tabs.create({url: browser.runtime.getURL("about.html")}).catch(e => console.error("Instagram Following Tracker:", e));
    }
    if (msg.type === "openTracker") {
        return (async () => {
            await inject(sender.tab.id);
            await browser.tabs.sendMessage(sender.tab.id, {type: "selectUser", username: msg.username});
        })().catch(e => console.error("Instagram Following Tracker:", e));
    }
});
