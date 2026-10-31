/******/ var __webpack_modules__ = ({

/***/ "bootstrap"
/*!****************************!*\
  !*** external "bootstrap" ***!
  \****************************/
(module) {

module.exports = window["bootstrap"];

/***/ }

/******/ });
/************************************************************************/
/******/ // The module cache
/******/ const __webpack_module_cache__ = {};
/******/ 
/******/ // The require function
/******/ function __webpack_require__(moduleId) {
/******/ 	// Check if module is in cache
/******/ 	const cachedModule = __webpack_module_cache__[moduleId];
/******/ 	if (cachedModule !== undefined) {
/******/ 		return cachedModule.exports;
/******/ 	}
/******/ 	// Create a new module (and put it into the cache)
/******/ 	const module = __webpack_module_cache__[moduleId] = {
/******/ 		// no module.id needed
/******/ 		// no module.loaded needed
/******/ 		exports: {}
/******/ 	};
/******/ 
/******/ 	// Execute the module function
/******/ 	if (!(moduleId in __webpack_modules__)) {
/******/ 		delete __webpack_module_cache__[moduleId];
/******/ 		const e = new Error("Cannot find module '" + moduleId + "'");
/******/ 		e.code = 'MODULE_NOT_FOUND';
/******/ 		throw e;
/******/ 	}
/******/ 	__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 
/******/ 	// Return the exports of the module
/******/ 	return module.exports;
/******/ }
/******/ 
/************************************************************************/
/******/ /* webpack/runtime/compat get default export */
/******/ // getDefaultExport function for compatibility with non-harmony modules
/******/ __webpack_require__.n = (module) => {
/******/ 	const getter = module && module.__esModule ?
/******/ 		() => (module['default']) :
/******/ 		() => (module);
/******/ 	__webpack_require__.d(getter, { a: getter });
/******/ 	return getter;
/******/ };
/******/ 
/******/ /* webpack/runtime/define property getters */
/******/ // define getter/value functions for harmony exports
/******/ __webpack_require__.d = (exports, definition) => {
/******/ 	for(var key in definition) {
/******/ 		if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 			Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 		}
/******/ 	}
/******/ };
/******/ 
/******/ /* webpack/runtime/hasOwnProperty shorthand */
/******/ __webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop));
/******/ 
/******/ /* webpack/runtime/make namespace object */
/******/ // define __esModule on exports
/******/ __webpack_require__.r = (exports) => {
/******/ 	Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 	Object.defineProperty(exports, '__esModule', { value: true });
/******/ };
/******/ 
/************************************************************************/
let __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
/*!*******************************************************************!*\
  !*** ../src/splent_io/splent_feature_rating/assets/js/scripts.js ***!
  \*******************************************************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var bootstrap__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! bootstrap */ "bootstrap");
/* harmony import */ var bootstrap__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(bootstrap__WEBPACK_IMPORTED_MODULE_0__);
// The like/dislike widget of a published dataset (rating/_rating_widget.html):
// it reads the counts and the caller's vote, and sends a vote, from
// /datasets/<id>/rating. What the page knows (the dataset, whether the
// caller signed in or owns it, the CSRF token) comes in data-* attributes.
//
// Bootstrap is the shell's (a peerDependency, window.bootstrap). The bundle
// is a module, so it runs once the page is parsed, after the shell's script.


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
        const tooltip = bootstrap__WEBPACK_IMPORTED_MODULE_0__.Tooltip.getOrCreateInstance(btn);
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

})();


//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicmF0aW5nLmJ1bmRsZS5qcyIsIm1hcHBpbmdzIjoiOzs7Ozs7OztBQUFBLHFDOzs7Ozs7U0NBQTtTQUNBOztTQUVBO1NBQ0E7U0FDQTtTQUNBO1NBQ0E7U0FDQTtTQUNBO1NBQ0E7U0FDQTtTQUNBO1NBQ0E7U0FDQTtTQUNBOztTQUVBO1NBQ0E7U0FDQTtTQUNBO1NBQ0E7U0FDQTtTQUNBO1NBQ0E7O1NBRUE7U0FDQTtTQUNBOzs7O1NDNUJBO1NBQ0E7U0FDQTtTQUNBO1NBQ0E7U0FDQSxpQ0FBaUMsV0FBVztTQUM1QztTQUNBLEU7OztTQ1BBO1NBQ0E7U0FDQTtTQUNBO1NBQ0EseUNBQXlDLHdDQUF3QztTQUNqRjtTQUNBO1NBQ0EsRTs7O1NDUEEseUY7OztTQ0FBO1NBQ0E7U0FDQSxzREFBc0QsaUJBQWlCO1NBQ3ZFLGdEQUFnRCxhQUFhO1NBQzdELEU7Ozs7Ozs7Ozs7OztBQ0pBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ29DOztBQUVwQzs7QUFFQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsNkJBQTZCLFVBQVU7QUFDdkM7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7O0FBRUE7QUFDQTtBQUNBO0FBQ0E7QUFDQSxnREFBZ0Q7QUFDaEQ7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBO0FBQ0E7O0FBRUE7QUFDQTtBQUNBO0FBQ0E7QUFDQTs7QUFFQSxpQkFBaUIsNEJBQTRCO0FBQzdDO0FBQ0E7QUFDQTtBQUNBLFNBQVM7O0FBRVQ7QUFDQTtBQUNBLHdCQUF3Qiw4Q0FBTztBQUMvQjtBQUNBLDZCQUE2QiwyQkFBMkI7QUFDeEQ7QUFDQTtBQUNBO0FBQ0EsaUNBQWlDLGlDQUFpQztBQUNsRSxTQUFTO0FBQ1Q7O0FBRUE7QUFDQSxzREFBc0Q7QUFDdEQ7QUFDQTtBQUNBLFNBQVM7QUFDVCxNQUFNO0FBQ047QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLE1BQU07QUFDTjtBQUNBO0FBQ0E7QUFDQSwyRUFBMkU7QUFDM0U7QUFDQTtBQUNBO0FBQ0E7QUFDQTtBQUNBLCtCQUErQiw4REFBOEQ7QUFDN0YsMkNBQTJDLE1BQU07QUFDakQsaUJBQWlCO0FBQ2pCO0FBQ0E7QUFDQTtBQUNBO0FBQ0EscUJBQXFCO0FBQ3JCO0FBQ0EsYUFBYTtBQUNiO0FBQ0E7QUFDQSIsInNvdXJjZXMiOlsid2VicGFjazovL3NwbGVudF9mZWF0dXJlX3JhdGluZy9leHRlcm5hbCB3aW5kb3cgXCJib290c3RyYXBcIiIsIndlYnBhY2s6Ly9zcGxlbnRfZmVhdHVyZV9yYXRpbmcvd2VicGFjay9ib290c3RyYXAiLCJ3ZWJwYWNrOi8vc3BsZW50X2ZlYXR1cmVfcmF0aW5nL3dlYnBhY2svcnVudGltZS9jb21wYXQgZ2V0IGRlZmF1bHQgZXhwb3J0Iiwid2VicGFjazovL3NwbGVudF9mZWF0dXJlX3JhdGluZy93ZWJwYWNrL3J1bnRpbWUvZGVmaW5lIHByb3BlcnR5IGdldHRlcnMiLCJ3ZWJwYWNrOi8vc3BsZW50X2ZlYXR1cmVfcmF0aW5nL3dlYnBhY2svcnVudGltZS9oYXNPd25Qcm9wZXJ0eSBzaG9ydGhhbmQiLCJ3ZWJwYWNrOi8vc3BsZW50X2ZlYXR1cmVfcmF0aW5nL3dlYnBhY2svcnVudGltZS9tYWtlIG5hbWVzcGFjZSBvYmplY3QiLCJ3ZWJwYWNrOi8vc3BsZW50X2ZlYXR1cmVfcmF0aW5nLy4uL3NyYy9zcGxlbnRfaW8vc3BsZW50X2ZlYXR1cmVfcmF0aW5nL2Fzc2V0cy9qcy9zY3JpcHRzLmpzIl0sInNvdXJjZXNDb250ZW50IjpbIm1vZHVsZS5leHBvcnRzID0gd2luZG93W1wiYm9vdHN0cmFwXCJdOyIsIi8vIFRoZSBtb2R1bGUgY2FjaGVcbmNvbnN0IF9fd2VicGFja19tb2R1bGVfY2FjaGVfXyA9IHt9O1xuXG4vLyBUaGUgcmVxdWlyZSBmdW5jdGlvblxuZnVuY3Rpb24gX193ZWJwYWNrX3JlcXVpcmVfXyhtb2R1bGVJZCkge1xuXHQvLyBDaGVjayBpZiBtb2R1bGUgaXMgaW4gY2FjaGVcblx0Y29uc3QgY2FjaGVkTW9kdWxlID0gX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0aWYgKGNhY2hlZE1vZHVsZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0cmV0dXJuIGNhY2hlZE1vZHVsZS5leHBvcnRzO1xuXHR9XG5cdC8vIENyZWF0ZSBhIG5ldyBtb2R1bGUgKGFuZCBwdXQgaXQgaW50byB0aGUgY2FjaGUpXG5cdGNvbnN0IG1vZHVsZSA9IF9fd2VicGFja19tb2R1bGVfY2FjaGVfX1ttb2R1bGVJZF0gPSB7XG5cdFx0Ly8gbm8gbW9kdWxlLmlkIG5lZWRlZFxuXHRcdC8vIG5vIG1vZHVsZS5sb2FkZWQgbmVlZGVkXG5cdFx0ZXhwb3J0czoge31cblx0fTtcblxuXHQvLyBFeGVjdXRlIHRoZSBtb2R1bGUgZnVuY3Rpb25cblx0aWYgKCEobW9kdWxlSWQgaW4gX193ZWJwYWNrX21vZHVsZXNfXykpIHtcblx0XHRkZWxldGUgX193ZWJwYWNrX21vZHVsZV9jYWNoZV9fW21vZHVsZUlkXTtcblx0XHRjb25zdCBlID0gbmV3IEVycm9yKFwiQ2Fubm90IGZpbmQgbW9kdWxlICdcIiArIG1vZHVsZUlkICsgXCInXCIpO1xuXHRcdGUuY29kZSA9ICdNT0RVTEVfTk9UX0ZPVU5EJztcblx0XHR0aHJvdyBlO1xuXHR9XG5cdF9fd2VicGFja19tb2R1bGVzX19bbW9kdWxlSWRdKG1vZHVsZSwgbW9kdWxlLmV4cG9ydHMsIF9fd2VicGFja19yZXF1aXJlX18pO1xuXG5cdC8vIFJldHVybiB0aGUgZXhwb3J0cyBvZiB0aGUgbW9kdWxlXG5cdHJldHVybiBtb2R1bGUuZXhwb3J0cztcbn1cblxuIiwiLy8gZ2V0RGVmYXVsdEV4cG9ydCBmdW5jdGlvbiBmb3IgY29tcGF0aWJpbGl0eSB3aXRoIG5vbi1oYXJtb255IG1vZHVsZXNcbl9fd2VicGFja19yZXF1aXJlX18ubiA9IChtb2R1bGUpID0+IHtcblx0Y29uc3QgZ2V0dGVyID0gbW9kdWxlICYmIG1vZHVsZS5fX2VzTW9kdWxlID9cblx0XHQoKSA9PiAobW9kdWxlWydkZWZhdWx0J10pIDpcblx0XHQoKSA9PiAobW9kdWxlKTtcblx0X193ZWJwYWNrX3JlcXVpcmVfXy5kKGdldHRlciwgeyBhOiBnZXR0ZXIgfSk7XG5cdHJldHVybiBnZXR0ZXI7XG59OyIsIi8vIGRlZmluZSBnZXR0ZXIvdmFsdWUgZnVuY3Rpb25zIGZvciBoYXJtb255IGV4cG9ydHNcbl9fd2VicGFja19yZXF1aXJlX18uZCA9IChleHBvcnRzLCBkZWZpbml0aW9uKSA9PiB7XG5cdGZvcih2YXIga2V5IGluIGRlZmluaXRpb24pIHtcblx0XHRpZihfX3dlYnBhY2tfcmVxdWlyZV9fLm8oZGVmaW5pdGlvbiwga2V5KSAmJiAhX193ZWJwYWNrX3JlcXVpcmVfXy5vKGV4cG9ydHMsIGtleSkpIHtcblx0XHRcdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCBrZXksIHsgZW51bWVyYWJsZTogdHJ1ZSwgZ2V0OiBkZWZpbml0aW9uW2tleV0gfSk7XG5cdFx0fVxuXHR9XG59OyIsIl9fd2VicGFja19yZXF1aXJlX18ubyA9IChvYmosIHByb3ApID0+IChPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5LmNhbGwob2JqLCBwcm9wKSk7IiwiLy8gZGVmaW5lIF9fZXNNb2R1bGUgb24gZXhwb3J0c1xuX193ZWJwYWNrX3JlcXVpcmVfXy5yID0gKGV4cG9ydHMpID0+IHtcblx0T2JqZWN0LmRlZmluZVByb3BlcnR5KGV4cG9ydHMsIFN5bWJvbC50b1N0cmluZ1RhZywgeyB2YWx1ZTogJ01vZHVsZScgfSk7XG5cdE9iamVjdC5kZWZpbmVQcm9wZXJ0eShleHBvcnRzLCAnX19lc01vZHVsZScsIHsgdmFsdWU6IHRydWUgfSk7XG59OyIsIi8vIFRoZSBsaWtlL2Rpc2xpa2Ugd2lkZ2V0IG9mIGEgcHVibGlzaGVkIGRhdGFzZXQgKHJhdGluZy9fcmF0aW5nX3dpZGdldC5odG1sKTpcbi8vIGl0IHJlYWRzIHRoZSBjb3VudHMgYW5kIHRoZSBjYWxsZXIncyB2b3RlLCBhbmQgc2VuZHMgYSB2b3RlLCBmcm9tXG4vLyAvZGF0YXNldHMvPGlkPi9yYXRpbmcuIFdoYXQgdGhlIHBhZ2Uga25vd3MgKHRoZSBkYXRhc2V0LCB3aGV0aGVyIHRoZVxuLy8gY2FsbGVyIHNpZ25lZCBpbiBvciBvd25zIGl0LCB0aGUgQ1NSRiB0b2tlbikgY29tZXMgaW4gZGF0YS0qIGF0dHJpYnV0ZXMuXG4vL1xuLy8gQm9vdHN0cmFwIGlzIHRoZSBzaGVsbCdzIChhIHBlZXJEZXBlbmRlbmN5LCB3aW5kb3cuYm9vdHN0cmFwKS4gVGhlIGJ1bmRsZVxuLy8gaXMgYSBtb2R1bGUsIHNvIGl0IHJ1bnMgb25jZSB0aGUgcGFnZSBpcyBwYXJzZWQsIGFmdGVyIHRoZSBzaGVsbCdzIHNjcmlwdC5cbmltcG9ydCB7IFRvb2x0aXAgfSBmcm9tIFwiYm9vdHN0cmFwXCI7XG5cbmNvbnN0IGJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZGF0YXNldC1yYXRpbmdcIik7XG5cbmlmIChib3gpIHtcbiAgICBjb25zdCBkYXRhc2V0SWQgPSBib3guZGF0YXNldC5kYXRhc2V0SWQ7XG4gICAgY29uc3QgYXV0aGVkID0gYm94LmRhdGFzZXQuYXV0aGVudGljYXRlZCA9PT0gXCJ0cnVlXCI7XG4gICAgY29uc3Qgb3duID0gYm94LmRhdGFzZXQub3duID09PSBcInRydWVcIjtcbiAgICBjb25zdCBjc3JmVG9rZW4gPSBib3guZGF0YXNldC5jc3JmVG9rZW47XG4gICAgY29uc3QgdXJsID0gYC9kYXRhc2V0cy8ke2RhdGFzZXRJZH0vcmF0aW5nYDtcbiAgICBjb25zdCBsaWtlQnRuID0gYm94LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXZvdGU9XCJsaWtlXCJdJyk7XG4gICAgY29uc3QgZGlzbGlrZUJ0biA9IGJveC5xdWVyeVNlbGVjdG9yKCdbZGF0YS12b3RlPVwiZGlzbGlrZVwiXScpO1xuICAgIGNvbnN0IGxpa2VDb3VudCA9IGJveC5xdWVyeVNlbGVjdG9yKFwiLnJhdGluZy1saWtlLWNvdW50XCIpO1xuICAgIGNvbnN0IGRpc2xpa2VDb3VudCA9IGJveC5xdWVyeVNlbGVjdG9yKFwiLnJhdGluZy1kaXNsaWtlLWNvdW50XCIpO1xuICAgIGNvbnN0IGhpbnQgPSBib3gucXVlcnlTZWxlY3RvcihcIi5yYXRpbmctaGludFwiKTtcbiAgICAvLyBObyBkaXNsaWtlIGJ1dHRvbiBpbiBhIGh1YiB0aGF0IHRha2VzIG5vIGRpc2xpa2VzLlxuICAgIGNvbnN0IGJ1dHRvbnMgPSBbbGlrZUJ0biwgZGlzbGlrZUJ0bl0uZmlsdGVyKEJvb2xlYW4pO1xuXG4gICAgZnVuY3Rpb24gcGFpbnQoc3RhdGUpIHtcbiAgICAgICAgbGlrZUNvdW50LnRleHRDb250ZW50ID0gc3RhdGUubGlrZXMgPz8gMDtcbiAgICAgICAgbGlrZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKFwiYnRuLXByaW1hcnlcIiwgc3RhdGUubXlfdm90ZSA9PT0gXCJsaWtlXCIpO1xuICAgICAgICBsaWtlQnRuLmNsYXNzTGlzdC50b2dnbGUoXCJidG4tbGlnaHRcIiwgc3RhdGUubXlfdm90ZSAhPT0gXCJsaWtlXCIpO1xuICAgICAgICAvLyBUaGUgY29sb3VyIHNheXMgd2hpY2ggdm90ZSBpcyB5b3VyczsgYXJpYS1wcmVzc2VkIHNheXMgaXQgdG9vLlxuICAgICAgICBsaWtlQnRuLnNldEF0dHJpYnV0ZShcImFyaWEtcHJlc3NlZFwiLCBTdHJpbmcoc3RhdGUubXlfdm90ZSA9PT0gXCJsaWtlXCIpKTtcbiAgICAgICAgaWYgKCFkaXNsaWtlQnRuKSByZXR1cm47XG4gICAgICAgIGRpc2xpa2VDb3VudC50ZXh0Q29udGVudCA9IHN0YXRlLmRpc2xpa2VzID8/IDA7XG4gICAgICAgIGRpc2xpa2VCdG4uY2xhc3NMaXN0LnRvZ2dsZShcImJ0bi1kYW5nZXJcIiwgc3RhdGUubXlfdm90ZSA9PT0gXCJkaXNsaWtlXCIpO1xuICAgICAgICBkaXNsaWtlQnRuLmNsYXNzTGlzdC50b2dnbGUoXCJidG4tbGlnaHRcIiwgc3RhdGUubXlfdm90ZSAhPT0gXCJkaXNsaWtlXCIpO1xuICAgICAgICBkaXNsaWtlQnRuLnNldEF0dHJpYnV0ZShcImFyaWEtcHJlc3NlZFwiLCBTdHJpbmcoc3RhdGUubXlfdm90ZSA9PT0gXCJkaXNsaWtlXCIpKTtcbiAgICB9XG5cbiAgICBmdW5jdGlvbiBjdXJyZW50Vm90ZSgpIHtcbiAgICAgICAgaWYgKGxpa2VCdG4uY2xhc3NMaXN0LmNvbnRhaW5zKFwiYnRuLXByaW1hcnlcIikpIHJldHVybiBcImxpa2VcIjtcbiAgICAgICAgaWYgKGRpc2xpa2VCdG4gJiYgZGlzbGlrZUJ0bi5jbGFzc0xpc3QuY29udGFpbnMoXCJidG4tZGFuZ2VyXCIpKSByZXR1cm4gXCJkaXNsaWtlXCI7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIH1cblxuICAgIGZldGNoKHVybCwgeyBjcmVkZW50aWFsczogXCJzYW1lLW9yaWdpblwiIH0pXG4gICAgICAgIC50aGVuKChyKSA9PiAoci5vayA/IHIuanNvbigpIDogbnVsbCkpXG4gICAgICAgIC50aGVuKChzdGF0ZSkgPT4ge1xuICAgICAgICAgICAgaWYgKHN0YXRlKSBwYWludChzdGF0ZSk7XG4gICAgICAgIH0pO1xuXG4gICAgLy8gRmxhc2ggYSB0b29sdGlwIHdpdGggYG1lc3NhZ2VgIG92ZXIgYGJ0bmAsIHJlc3RvcmluZyBpdHMgcHJldmlvdXMgdGl0bGUgYWZ0ZXIuXG4gICAgZnVuY3Rpb24gZmxhc2hUb29sdGlwKGJ0biwgbWVzc2FnZSkge1xuICAgICAgICBjb25zdCB0b29sdGlwID0gVG9vbHRpcC5nZXRPckNyZWF0ZUluc3RhbmNlKGJ0bik7XG4gICAgICAgIGNvbnN0IG9yaWdpbmFsVGl0bGUgPSBidG4uZ2V0QXR0cmlidXRlKFwiZGF0YS1icy1vcmlnaW5hbC10aXRsZVwiKSB8fCBidG4uZ2V0QXR0cmlidXRlKFwidGl0bGVcIik7XG4gICAgICAgIHRvb2x0aXAuc2V0Q29udGVudCh7IFwiLnRvb2x0aXAtaW5uZXJcIjogbWVzc2FnZSB9KTtcbiAgICAgICAgdG9vbHRpcC5zaG93KCk7XG4gICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgdG9vbHRpcC5oaWRlKCk7XG4gICAgICAgICAgICB0b29sdGlwLnNldENvbnRlbnQoeyBcIi50b29sdGlwLWlubmVyXCI6IG9yaWdpbmFsVGl0bGUgfSk7XG4gICAgICAgIH0sIDE1MDApO1xuICAgIH1cblxuICAgIGlmIChvd24pIHtcbiAgICAgICAgaGludC50ZXh0Q29udGVudCA9IFwiT3RoZXJzIHJhdGUgeW91ciBkYXRhc2V0OyB5b3UgY2Fubm90IHJhdGUgaXQgeW91cnNlbGYuXCI7XG4gICAgICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKCFhdXRoZWQpIHtcbiAgICAgICAgY29uc3Qgc2lnbkluID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudChcImFcIik7XG4gICAgICAgIHNpZ25Jbi5ocmVmID0gXCIvbG9naW5cIjtcbiAgICAgICAgc2lnbkluLnRleHRDb250ZW50ID0gXCJTaWduIGluXCI7XG4gICAgICAgIGhpbnQucmVwbGFjZUNoaWxkcmVuKHNpZ25JbiwgXCIgdG8gdm90ZS5cIik7XG4gICAgICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiBidG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IGZsYXNoVG9vbHRpcChidG4sIFwiU2lnbiBpbiB0byB2b3RlXCIpKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgICAgYnV0dG9ucy5mb3JFYWNoKChidG4pID0+XG4gICAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBjbGlja2VkID0gYnRuLmRhdGFzZXQudm90ZTtcbiAgICAgICAgICAgICAgICBjb25zdCB2b3RlID0gY3VycmVudFZvdGUoKSA9PT0gY2xpY2tlZCA/IFwibm9uZVwiIDogY2xpY2tlZDsgLy8gY2xpY2sgYWdhaW4gdG8gdW5kb1xuICAgICAgICAgICAgICAgIGJ1dHRvbnMuZm9yRWFjaCgoYikgPT4gKGIuZGlzYWJsZWQgPSB0cnVlKSk7XG4gICAgICAgICAgICAgICAgZmV0Y2godXJsLCB7XG4gICAgICAgICAgICAgICAgICAgIG1ldGhvZDogXCJQT1NUXCIsXG4gICAgICAgICAgICAgICAgICAgIGNyZWRlbnRpYWxzOiBcInNhbWUtb3JpZ2luXCIsXG4gICAgICAgICAgICAgICAgICAgIC8vIFNQTEVOVCBwcm90ZWN0cyBldmVyeSBQT1NULlxuICAgICAgICAgICAgICAgICAgICBoZWFkZXJzOiB7IFwiQ29udGVudC1UeXBlXCI6IFwiYXBwbGljYXRpb24vanNvblwiLCBcIlgtQ1NSRlRva2VuXCI6IGNzcmZUb2tlbiB9LFxuICAgICAgICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IHZvdGUgfSksXG4gICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAgICAgLnRoZW4oKHIpID0+IChyLm9rID8gci5qc29uKCkgOiBQcm9taXNlLnJlamVjdChyLnN0YXR1cykpKVxuICAgICAgICAgICAgICAgICAgICAudGhlbihwYWludClcbiAgICAgICAgICAgICAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGhpbnQudGV4dENvbnRlbnQgPSBcIkNvdWxkIG5vdCBzYXZlIHlvdXIgdm90ZS4gVHJ5IGFnYWluLlwiO1xuICAgICAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgICAgICAuZmluYWxseSgoKSA9PiBidXR0b25zLmZvckVhY2goKGIpID0+IChiLmRpc2FibGVkID0gZmFsc2UpKSk7XG4gICAgICAgICAgICB9KVxuICAgICAgICApO1xuICAgIH1cbn1cbiJdLCJuYW1lcyI6W10sInNvdXJjZVJvb3QiOiIifQ==