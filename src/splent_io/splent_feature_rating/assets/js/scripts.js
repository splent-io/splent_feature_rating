// The like/dislike widget of a published dataset (rating/_rating_widget.html):
// it reads the counts and the caller's vote, and sends a vote, from
// /datasets/<id>/rating. What the page knows (the dataset, whether the
// caller signed in or owns it, the CSRF token) comes in data-* attributes.
//
// Bootstrap is the shell's (a peerDependency, window.bootstrap). The bundle
// is a module, so it runs once the page is parsed, after the shell's script.
import { Tooltip } from "bootstrap";

const box = document.getElementById("dataset-rating");

if (box) {
    const datasetId = box.dataset.datasetId;
    const authed = box.dataset.authenticated === "true";
    const own = box.dataset.own === "true";
    const csrfToken = box.dataset.csrfToken;
    const url = `/datasets/${datasetId}/rating`;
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

    fetch(url, { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((state) => {
            if (state) paint(state);
        });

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
        hint.textContent = "Others rate your dataset; you cannot rate it yourself.";
        buttons.forEach((btn) => {
            btn.disabled = true;
        });
    } else if (!authed) {
        const signIn = document.createElement("a");
        signIn.href = "/login";
        signIn.textContent = "Sign in";
        hint.replaceChildren(signIn, " to vote.");
        buttons.forEach((btn) => btn.addEventListener("click", () => flashTooltip(btn, "Sign in to vote")));
    } else {
        buttons.forEach((btn) =>
            btn.addEventListener("click", () => {
                const clicked = btn.dataset.vote;
                const vote = currentVote() === clicked ? "none" : clicked; // click again to undo
                buttons.forEach((b) => (b.disabled = true));
                fetch(url, {
                    method: "POST",
                    credentials: "same-origin",
                    // SPLENT protects every POST.
                    headers: { "Content-Type": "application/json", "X-CSRFToken": csrfToken },
                    body: JSON.stringify({ vote }),
                })
                    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
                    .then(paint)
                    .catch(() => {
                        hint.textContent = "Could not save your vote. Try again.";
                    })
                    .finally(() => buttons.forEach((b) => (b.disabled = false)));
            })
        );
    }
}
