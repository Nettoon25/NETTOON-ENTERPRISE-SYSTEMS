
/* =========================================================
   NEMS PEOPLE PROFILE IMAGE INTEGRATION
   Requires binary-store.js
   ========================================================= */

(function () {
    "use strict";

    const api = window.NEMSProfileImages;

    if (!api) {
        console.error("NEMSProfileImages is unavailable. Check script order.");
        return;
    }

    const objectUrls = new Map();

    function revokePreviousUrl(personId) {
        const previous = objectUrls.get(String(personId));

        if (previous) {
            URL.revokeObjectURL(previous);
            objectUrls.delete(String(personId));
        }
    }

    async function refreshPersonAvatars(personId) {
        const id = String(personId);
        const record = await api.get(id);

        revokePreviousUrl(id);

        let url = null;

        if (record?.blob) {
            url = URL.createObjectURL(record.blob);
            objectUrls.set(id, url);
        }

        document.querySelectorAll("[data-person-avatar]").forEach(element => {
            if (String(element.dataset.personAvatar) !== id) return;

            if (element.tagName === "IMG") {
                if (url) {
                    element.src = url;
                    element.hidden = false;
                } else {
                    element.removeAttribute("src");
                    element.hidden = true;
                }
            } else {
                element.style.backgroundImage = url
                    ? `url("${url}")`
                    : "";

                element.classList.toggle("has-profile-image", Boolean(url));
            }
        });

        document.dispatchEvent(new CustomEvent("nems:profileimagechange", {
            detail: { personId: id, imageUrl: url }
        }));

        return url;
    }

    async function save(personId, file) {
        await api.save(personId, file);
        return refreshPersonAvatars(personId);
    }

    async function remove(personId) {
        await api.remove(personId);
        return refreshPersonAvatars(personId);
    }

    document.addEventListener("change", async event => {
        const input = event.target.closest("[data-person-photo-input]");
        if (!input) return;

        const personId = input.dataset.personPhotoInput;
        const file = input.files?.[0];

        if (!personId || !file) return;

        try {
            await save(personId, file);

            if (typeof window.NEMSToast === "function") {
                window.NEMSToast("Profile image updated.");
            }
        } catch (error) {
            console.error("Profile image upload failed:", error);
            alert(error.message || "Could not save the profile image.");
        } finally {
            input.value = "";
        }
    });

    document.addEventListener("click", async event => {
        const button = event.target.closest("[data-remove-person-photo]");
        if (!button) return;

        const personId = button.dataset.removePersonPhoto;
        if (!personId) return;

        if (!confirm("Remove this person's profile image?")) return;

        try {
            await remove(personId);
        } catch (error) {
            console.error(error);
            alert("Could not remove the profile image.");
        }
    });

    async function refreshAll() {
        const ids = new Set();

        document.querySelectorAll("[data-person-avatar]").forEach(element => {
            if (element.dataset.personAvatar) {
                ids.add(element.dataset.personAvatar);
            }
        });

        await Promise.all([...ids].map(refreshPersonAvatars));
    }

    window.NEMSProfileImagesUI = Object.freeze({
        save,
        remove,
        refresh: refreshPersonAvatars,
        refreshAll
    });

    document.addEventListener("DOMContentLoaded", refreshAll);

})();
