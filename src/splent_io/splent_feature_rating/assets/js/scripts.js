// The like/dislike widget of a published dataset (rating/_rating_widget.html):
// it reads the counts and the caller's vote, and sends a vote, from the
// widget's data-url. What the page knows (the address, whether the caller
// signed in or owns it, where to sign in, the words in the page's language)
// comes in data-* attributes, and the calls go through SPLENT.json, which
// sends the page's CSRF token.
//
// Bootstrap is the shell's (a peerDependency, window.bootstrap). The bundle
// is a module, so it runs once the page is parsed, after the shell's script.
import { Tooltip } from "bootstrap";

const box = document.getElementById("dataset-rating");

if (box) {
    const authed = box.dataset.authenticated === "true";
    const own = box.dataset.own === "true";
    const url = box.dataset.url;
    const text = box.dataset;
    const likeBtn = box.querySelector('[data-vote="like"]');
    const dislikeBtn = box.querySelector('[data-vote="dislike"]');
    const likeCount = box.querySelector(".rating-like-count");
    const dislikeCount = box.querySelector(".rating-dislike-count");
    const hint = box.querySelector(".rating-hint");
    // No dislike button in a hub that takes no dislikes.
    const buttons = [likeBtn, dislikeBtn].filter(Boolean);

    function paint(state) {
        likeCount.textContent = state.likes ?? 0;
        likeBtn.classList.toggle("btn-primary", state.my_vote === "like");
        likeBtn.classList.toggle("btn-light", state.my_vote !== "like");
        // The colour says which vote is yours; aria-pressed says it too.
        likeBtn.setAttribute("aria-pressed", String(state.my_vote === "like"));
        if (!dislikeBtn) return;
        dislikeCount.textContent = state.dislikes ?? 0;
        dislikeBtn.classList.toggle("btn-danger", state.my_vote === "dislike");
        dislikeBtn.classList.toggle("btn-light", state.my_vote !== "dislike");
        dislikeBtn.setAttribute("aria-pressed", String(state.my_vote === "dislike"));
    }

    function currentVote() {
        if (likeBtn.classList.contains("btn-primary")) return "like";
        if (dislikeBtn && dislikeBtn.classList.contains("btn-danger")) return "dislike";
        return null;
    }

    // The page script (splent-ui.js, deferred at the end of the page) has
    // run by DOMContentLoaded; this module may run before it.
    function load() {
        window.SPLENT.json(url)
            .then(paint)
            .catch(() => {});
    }
    if (window.SPLENT?.json) load();
    else document.addEventListener("DOMContentLoaded", load, { once: true });

    // Flash a tooltip with `message` over `btn`, restoring its previous title after.
    function flashTooltip(btn, message) {
        const tooltip = Tooltip.getOrCreateInstance(btn);
        const originalTitle = btn.getAttribute("data-bs-original-title") || btn.getAttribute("title");
        tooltip.setContent({ ".tooltip-inner": message });
        tooltip.show();
        setTimeout(() => {
            tooltip.hide();
            tooltip.setContent({ ".tooltip-inner": originalTitle });
        }, 1500);
    }

    if (own) {
        hint.textContent = text.textOwn;
        buttons.forEach((btn) => {
            btn.disabled = true;
        });
    } else if (!authed) {
        if (box.dataset.loginUrl) {
            const signIn = document.createElement("a");
            signIn.href = box.dataset.loginUrl;
            signIn.textContent = text.textSignIn;
            hint.replaceChildren(signIn, " ", text.textToVote);
        }
        buttons.forEach((btn) => btn.addEventListener("click", () => flashTooltip(btn, text.textSignInToVote)));
    } else {
        buttons.forEach((btn) =>
            btn.addEventListener("click", () => {
                const clicked = btn.dataset.vote;
                const vote = currentVote() === clicked ? "none" : clicked; // click again to undo
                buttons.forEach((b) => (b.disabled = true));
                window.SPLENT.json(url, { method: "POST", body: { vote } })
                    .then(paint)
                    .catch(() => {
                        hint.textContent = text.textFailed;
                    })
                    .finally(() => buttons.forEach((b) => (b.disabled = false)));
            })
        );
    }
}
