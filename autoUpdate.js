(function () {
    function trigger() {
        if (document.documentElement.dataset.igftMode) return;
        document.documentElement.dataset.igftMode = "auto";
        browser.runtime.sendMessage({type: "autoUpdate"}).catch(function () {
            document.documentElement.removeAttribute("data-igft-mode");
        });
    }
    trigger();
    window.addEventListener("pageshow", function (e) {
        if (e.persisted) trigger();
    });
})();
