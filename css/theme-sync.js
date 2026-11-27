
/* =========================================================
   NEMS GLOBAL THEME SYNCHRONIZATION
   ========================================================= */

(function () {
    "use strict";

    const STORAGE_KEY = "nems-prototype-preferences-v1";

    function readSavedTheme() {
        try {
            const preferences = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "{}"
            );

            return preferences.theme === "dark" ? "dark" : "light";
        } catch {
            return document.body.classList.contains("dark") ? "dark" : "light";
        }
    }

    function applyTheme(theme) {
        const dark = theme === "dark";

        document.body.classList.toggle("dark", dark);
        document.documentElement.dataset.theme = dark ? "dark" : "light";
        document.documentElement.style.colorScheme = dark ? "dark" : "light";

        document.querySelectorAll(
            "#theme-toggle, [data-theme-toggle]"
        ).forEach(button => {
            button.setAttribute(
                "aria-label",
                dark ? "Switch to light mode" : "Switch to dark mode"
            );

            button.setAttribute("aria-pressed", String(dark));
        });

        document.dispatchEvent(new CustomEvent("nems:themechange", {
            detail: { theme: dark ? "dark" : "light" }
        }));
    }

    function toggleTheme() {
        applyTheme(
            document.body.classList.contains("dark") ? "light" : "dark"
        );

        try {
            const preferences = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "{}"
            );

            preferences.theme = document.body.classList.contains("dark")
                ? "dark"
                : "light";

            localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
        } catch (error) {
            console.error("Could not persist NEMS theme preference:", error);
        }
    }

    document.addEventListener("click", event => {
        const toggle = event.target.closest(
            "#theme-toggle, [data-theme-toggle]"
        );

        if (toggle) toggleTheme();
    });

    window.NEMSTheme = Object.freeze({
        apply: applyTheme,
        toggle: toggleTheme,
        current: () => document.body.classList.contains("dark") ? "dark" : "light"
    });

    applyTheme(readSavedTheme());

})();



(function () {
    "use strict";

    function synchronizeTheme() {
        const dark = document.body.classList.contains("dark");

        document.documentElement.dataset.theme = dark ? "dark" : "light";
        document.documentElement.style.colorScheme = dark ? "dark" : "light";

        document.querySelectorAll("#theme-toggle, [data-theme-toggle]")
            .forEach(button => {
                button.setAttribute(
                    "aria-label",
                    dark ? "Switch to light mode" : "Switch to dark mode"
                );
                button.setAttribute("aria-pressed", String(dark));
            });
    }

    const observer = new MutationObserver(synchronizeTheme);

    observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
    });

    synchronizeTheme();

    window.NEMSTheme = Object.freeze({
        current: () => document.body.classList.contains("dark")
            ? "dark"
            : "light",
        synchronize: synchronizeTheme
    });
})();
