(() => {
    const robotStage = document.getElementById("robotStage");
    const statusText = document.getElementById("statusText");
    const robotThought = document.getElementById("robotThought");
    const chatBox = document.getElementById("chatBox");
    const promptInput = document.getElementById("prompt");
    const sendBtn = document.getElementById("sendBtn");
    const chatForm = document.getElementById("chatForm");
    const clearBtn = document.getElementById("clearBtn");
    const pupils = document.querySelectorAll(".robot-pupil");

    let isBusy = false;
    let phaseTimers = [];
    let activeTypingTimer = null;
    let errorResetTimer = null;

    const THINK_PHASES = [
        { delay: 0, text: "Scanning Gale Encyclopedia index..." },
        { delay: 750, text: "Retrieving top matching passages..." },
        { delay: 1600, text: "Synthesizing grounded medical answer..." }
    ];

    const SUGGESTIONS = [
        "What is asthma?",
        "What are the symptoms of diabetes?",
        "What causes high blood pressure?",
        "How are migraines treated?"
    ];

    function setRobotState(state, statusLabel, thoughtLabel) {
        if (!robotStage) return;
        robotStage.dataset.state = state;
        if (statusText) statusText.textContent = statusLabel;
        if (robotThought && thoughtLabel) robotThought.textContent = thoughtLabel;

        if (state === "thinking" || state === "error") {
            resetPupils();
        } else if (state === "listening") {
            setPupilOffset(0.8, 1.8);
        }
    }

    function resetPupils() {
        pupils.forEach((p) => {
            p.style.transform = "translate(0px, 0px)";
        });
    }

    function setPupilOffset(x, y) {
        pupils.forEach((p) => {
            p.style.transform = `translate(${x}px, ${y}px)`;
        });
    }

    function clearPhaseTimers() {
        phaseTimers.forEach((id) => clearTimeout(id));
        phaseTimers = [];
    }

    function scrollToBottom() {
        if (chatBox) {
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    }

    function createMiniAvatar() {
        const avatar = document.createElement("div");
        avatar.className = "mini-avatar";
        avatar.setAttribute("aria-hidden", "true");
        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("width", "17");
        svg.setAttribute("height", "17");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");

        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", "4");
        rect.setAttribute("y", "7");
        rect.setAttribute("width", "16");
        rect.setAttribute("height", "12");
        rect.setAttribute("rx", "4");
        svg.appendChild(rect);

        const ant = document.createElementNS(svgNS, "path");
        ant.setAttribute("d", "M12 3v4");
        svg.appendChild(ant);

        const eyeL = document.createElementNS(svgNS, "circle");
        eyeL.setAttribute("cx", "9.5");
        eyeL.setAttribute("cy", "13");
        eyeL.setAttribute("r", "1");
        eyeL.setAttribute("fill", "currentColor");
        svg.appendChild(eyeL);

        const eyeR = document.createElementNS(svgNS, "circle");
        eyeR.setAttribute("cx", "14.5");
        eyeR.setAttribute("cy", "13");
        eyeR.setAttribute("r", "1");
        eyeR.setAttribute("fill", "currentColor");
        svg.appendChild(eyeR);

        avatar.appendChild(svg);
        return avatar;
    }

    function appendFormattedText(targetEl, text) {
        const normalized = String(text).replace(/\r\n/g, "\n");
        const lines = normalized.split("\n");
        lines.forEach((line, idx) => {
            targetEl.appendChild(document.createTextNode(line));
            if (idx < lines.length - 1) {
                targetEl.appendChild(document.createElement("br"));
            }
        });
    }

    function hideWelcomeCard() {
        const welcome = document.getElementById("welcomeCard");
        if (welcome) welcome.remove();
    }

    function buildWelcomeCard() {
        const card = document.createElement("div");
        card.className = "welcome-card";
        card.id = "welcomeCard";

        const title = document.createElement("div");
        title.className = "welcome-title";
        title.textContent = "Hi, I'm MED-BOT";
        card.appendChild(title);

        const desc = document.createElement("p");
        desc.className = "welcome-desc";
        desc.textContent = "Ask me any medical question. I'll search The Gale Encyclopedia of Medicine, think through the best matching passages, and answer strictly from the text.";
        card.appendChild(desc);

        const grid = document.createElement("div");
        grid.className = "suggestion-grid";
        SUGGESTIONS.forEach((question) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "suggestion-chip";
            chip.dataset.prompt = question;
            chip.textContent = question;
            grid.appendChild(chip);
        });
        card.appendChild(grid);
        return card;
    }

    function appendMessage(role, content, extraClass = "") {
        hideWelcomeCard();

        const row = document.createElement("div");
        row.className = `message-row ${role}`;

        if (role === "assistant") {
            row.appendChild(createMiniAvatar());
        }

        const bubble = document.createElement("div");
        bubble.className = `message ${role}${extraClass ? " " + extraClass : ""}`;

        const label = document.createElement("div");
        label.className = "message-label";
        label.textContent = role === "user" ? "You" : "MED-BOT";
        bubble.appendChild(label);

        const body = document.createElement("div");
        body.className = "message-body";
        if (content) {
            appendFormattedText(body, content);
        }
        bubble.appendChild(body);

        row.appendChild(bubble);
        chatBox.appendChild(row);
        scrollToBottom();
        return { row, bubble, body };
    }

    function appendThinkingCard(initialText) {
        hideWelcomeCard();
        const row = document.createElement("div");
        row.className = "message-row assistant";
        row.id = "thinkingRow";

        row.appendChild(createMiniAvatar());

        const card = document.createElement("div");
        card.className = "thinking-card";

        const dots = document.createElement("div");
        dots.className = "wave-dots";
        for (let i = 0; i < 3; i += 1) {
            dots.appendChild(document.createElement("span"));
        }
        card.appendChild(dots);

        const textSpan = document.createElement("span");
        textSpan.id = "thinkingStepText";
        textSpan.textContent = initialText;
        card.appendChild(textSpan);

        row.appendChild(card);
        chatBox.appendChild(row);
        scrollToBottom();
        return { row, textSpan };
    }

    function typewriteAnswer(bubble, body, fullText) {
        return new Promise((resolve) => {
            const text = String(fullText || "No response").replace(/\r\n/g, "\n");
            const totalLen = text.length;
            const targetDurationMs = Math.min(2400, Math.max(450, totalLen * 16));
            const intervalMs = 20;
            const charsPerTick = Math.max(1, Math.ceil((totalLen / (targetDurationMs / intervalMs))));

            let index = 0;
            let finished = false;
            bubble.classList.add("is-typing");
            bubble.title = "Click to reveal full answer";

            const cursor = document.createElement("span");
            cursor.className = "typing-cursor";

            function finish() {
                if (finished) return;
                finished = true;
                if (activeTypingTimer) {
                    clearInterval(activeTypingTimer);
                    activeTypingTimer = null;
                }
                bubble.classList.remove("is-typing");
                bubble.removeAttribute("title");
                bubble.removeEventListener("click", finish);
                body.textContent = "";
                appendFormattedText(body, text);
                scrollToBottom();
                resolve();
            }

            bubble.addEventListener("click", finish);

            activeTypingTimer = setInterval(() => {
                index = Math.min(totalLen, index + charsPerTick);
                const slice = text.slice(0, index);
                body.textContent = "";
                appendFormattedText(body, slice);
                body.appendChild(cursor);
                scrollToBottom();

                if (index >= totalLen) {
                    finish();
                }
            }, intervalMs);
        });
    }

    function setBusy(busy) {
        isBusy = busy;
        if (promptInput) promptInput.disabled = busy;
        if (sendBtn) sendBtn.disabled = busy;
    }

    async function submitQuestion(rawPrompt) {
        const prompt = (rawPrompt || "").trim();
        if (!prompt || isBusy) return;

        if (errorResetTimer) {
            clearTimeout(errorResetTimer);
            errorResetTimer = null;
        }

        setBusy(true);
        promptInput.value = "";
        appendMessage("user", prompt);

        const startedAt = Date.now();
        setRobotState("thinking", "Thinking", THINK_PHASES[0].text);
        const thinkingUI = appendThinkingCard(THINK_PHASES[0].text);

        THINK_PHASES.slice(1).forEach((phase) => {
            const id = setTimeout(() => {
                if (thinkingUI.textSpan) {
                    thinkingUI.textSpan.textContent = phase.text;
                }
                if (robotThought && robotStage.dataset.state === "thinking") {
                    robotThought.textContent = phase.text;
                }
            }, phase.delay);
            phaseTimers.push(id);
        });

        try {
            const res = await fetch("/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt })
            });

            const payload = await res.json().catch(() => ({}));

            const elapsed = Date.now() - startedAt;
            if (elapsed < 650) {
                await new Promise((r) => setTimeout(r, 650 - elapsed));
            }

            clearPhaseTimers();
            if (thinkingUI.row && thinkingUI.row.parentNode) {
                thinkingUI.row.remove();
            }

            if (!res.ok) {
                throw new Error(payload.error || `Request failed (${res.status})`);
            }

            const answer = payload.answer || "No response";
            setRobotState("speaking", "Responding", "Sharing the answer from the medical encyclopedia...");
            const { bubble, body } = appendMessage("assistant", "");
            await typewriteAnswer(bubble, body, answer);

            setRobotState("idle", "Online & Ready", "Ask me another medical question anytime.");
        } catch (err) {
            clearPhaseTimers();
            if (thinkingUI.row && thinkingUI.row.parentNode) {
                thinkingUI.row.remove();
            }
            const errMsg = err && err.message ? err.message : "Something went wrong.";
            setRobotState("error", "Error", errMsg);
            appendMessage("assistant", `Error: ${errMsg}`, "error-bubble");

            errorResetTimer = setTimeout(() => {
                if (!isBusy) {
                    setRobotState("idle", "Online & Ready", "Ready to try again whenever you are.");
                }
            }, 3200);
        } finally {
            setBusy(false);
            if (promptInput) {
                promptInput.focus();
            }
        }
    }

    // Mouse eye tracking (subtle, only when idle/listening)
    document.addEventListener("mousemove", (e) => {
        if (!robotStage) return;
        const state = robotStage.dataset.state;
        if (state !== "idle" && state !== "listening") return;
        const rect = robotStage.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
        setPupilOffset((dx * 2.8).toFixed(2), (dy * 2.4).toFixed(2));
    });

    // Listening state when focused or typing
    function updateListeningState() {
        if (isBusy) return;
        const hasText = promptInput && promptInput.value.trim().length > 0;
        const isFocused = document.activeElement === promptInput;
        if (hasText || isFocused) {
            setRobotState(
                "listening",
                "Listening",
                hasText
                    ? "Reading your question... hit Enter or Send!"
                    : "I'm listening. Type your medical question below."
            );
        } else if (robotStage.dataset.state !== "error") {
            setRobotState("idle", "Online & Ready", "Ask me anything from The Gale Encyclopedia of Medicine.");
            resetPupils();
        }
    }

    if (promptInput) {
        promptInput.addEventListener("focus", updateListeningState);
        promptInput.addEventListener("input", updateListeningState);
        promptInput.addEventListener("blur", updateListeningState);
    }

    // Intercept form submission
    if (chatForm) {
        chatForm.addEventListener("submit", (e) => {
            e.preventDefault();
            submitQuestion(promptInput.value);
        });
    }

    // Delegate suggestion chip clicks (works after Clear Chat too)
    if (chatBox) {
        chatBox.addEventListener("click", (e) => {
            const chip = e.target.closest(".suggestion-chip");
            if (!chip || isBusy) return;
            const q = chip.dataset.prompt || chip.textContent;
            if (promptInput) promptInput.value = q;
            submitQuestion(q);
        });
    }

    // Clear chat via AJAX
    if (clearBtn) {
        clearBtn.addEventListener("click", async (e) => {
            e.preventDefault();
            if (isBusy) return;
            try {
                await fetch("/clear", {
                    method: "POST",
                    headers: { Accept: "application/json" }
                });
            } catch (_) {
                window.location.href = "/clear";
                return;
            }
            if (chatBox) {
                chatBox.textContent = "";
                chatBox.appendChild(buildWelcomeCard());
            }
            setRobotState("idle", "Online & Ready", "Memory cleared. Ready for a new question!");
            resetPupils();
            if (promptInput) promptInput.focus();
        });
    }

    // Auto scroll on initial load
    scrollToBottom();
})();
