(() => {
    const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const glowBoxSelector = ".panel, .card, .skill-box, .cert-tile, .contact-link";
    const activeGlowSelector = ".panel.is-glowing, .card.is-glowing, .skill-box.is-glowing, .cert-tile.is-glowing, .contact-link.is-glowing";

    // Theme switch (cycles accent colors)
    const themeToggle = document.querySelector(".theme-toggle");
    const themes = [
        { name: "Cyan / Purple", accent: "#00eaff", accent2: "#7c3aed" },
        { name: "Emerald / Teal", accent: "#34d399", accent2: "#06b6d4" },
        { name: "Orange / Pink", accent: "#fb923c", accent2: "#ec4899" },
        { name: "Blue / Amber", accent: "#60a5fa", accent2: "#f59e0b" },
    ];

    const hexToRgb = (hex) => {
        const h = hex.replace("#", "").trim();
        if (h.length !== 6) return null;
        const r = parseInt(h.slice(0, 2), 16);
        const g = parseInt(h.slice(2, 4), 16);
        const b = parseInt(h.slice(4, 6), 16);
        if ([r, g, b].some((n) => Number.isNaN(n))) return null;
        return `${r},${g},${b}`;
    };

    const themeRgb = { accentRgb: "0,234,255", accent2Rgb: "124,58,237" };
    const syncThemeRgb = () => {
        const cs = getComputedStyle(document.documentElement);
        themeRgb.accentRgb = (cs.getPropertyValue("--accent-rgb") || themeRgb.accentRgb).trim();
        themeRgb.accent2Rgb = (cs.getPropertyValue("--accent2-rgb") || themeRgb.accent2Rgb).trim();
    };

    let currentThemeIndex = 0;
    const applyTheme = (index) => {
        const i = ((index % themes.length) + themes.length) % themes.length;
        const t = themes[i];
        const accentRgb = hexToRgb(t.accent);
        const accent2Rgb = hexToRgb(t.accent2);
        document.documentElement.style.setProperty("--accent", t.accent);
        document.documentElement.style.setProperty("--accent2", t.accent2);
        if (accentRgb) document.documentElement.style.setProperty("--accent-rgb", accentRgb);
        if (accent2Rgb) document.documentElement.style.setProperty("--accent2-rgb", accent2Rgb);
        currentThemeIndex = i;
        try {
            localStorage.setItem("themeIndex", String(i));
        } catch {
            // ignore
        }
        if (themeToggle) themeToggle.setAttribute("title", `Theme: ${t.name}`);
        syncThemeRgb();
    };

    const storedIndex = (() => {
        try {
            const raw = localStorage.getItem("themeIndex");
            const n = raw == null ? 0 : Number(raw);
            return Number.isFinite(n) ? n : 0;
        } catch {
            return 0;
        }
    })();
    applyTheme(storedIndex);

    if (themeToggle) {
        themeToggle.addEventListener("click", () => applyTheme(currentThemeIndex + 1));
    }

    // Mobile nav
    const toggle = document.querySelector(".nav-toggle");
    const menu = document.getElementById("nav-menu");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));
    const setMenuOpen = (open) => {
        if (!toggle || !menu) return;
        menu.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };

    if (toggle && menu) {
        toggle.addEventListener("click", () => setMenuOpen(!menu.classList.contains("open")));
        navLinks.forEach((a) => a.addEventListener("click", () => setMenuOpen(false)));
        document.addEventListener("click", (e) => {
            const target = e.target;
            if (!(target instanceof HTMLElement)) return;
            if (!menu.classList.contains("open")) return;
            if (target.closest(".nav")) return;
            setMenuOpen(false);
        });
    }

    // Active nav link
    const sections = Array.from(document.querySelectorAll("main section[id]"));
    if (sections.length && "IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0))[0];
                if (!visible?.target) return;
                const id = visible.target.getAttribute("id");
                navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
            },
            { rootMargin: "-35% 0px -55% 0px", threshold: [0.08, 0.18, 0.28] }
        );
        sections.forEach((s) => sectionObserver.observe(s));
    }

    // Reveal on scroll
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    if (!prefersReducedMotion) {
        if ("IntersectionObserver" in window) {
            const revealObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((e) => {
                        if (!e.isIntersecting) return;
                        e.target.classList.add("is-visible");
                        revealObserver.unobserve(e.target);
                    });
                },
                { threshold: 0.12 }
            );
            revealEls.forEach((el) => revealObserver.observe(el));
        } else {
            revealEls.forEach((el) => el.classList.add("is-visible"));
        }
    } else {
        revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    // Typewriter
    const typingEl = document.querySelector(".typing");
    if (typingEl) {
        const roles = ["Problem Solver", "Developer", "Innovator"];
        let roleIndex = 0;
        let charIndex = 0;
        let deleting = false;
        const tick = () => {
            const current = roles[roleIndex] ?? "";
            const nextText = deleting ? current.slice(0, charIndex--) : current.slice(0, charIndex++);
            typingEl.textContent = nextText;

            const doneTyping = !deleting && charIndex > current.length;
            const doneDeleting = deleting && charIndex < 0;

            let delay = deleting ? 55 : 85;
            if (doneTyping) {
                deleting = true;
                delay = 900;
            } else if (doneDeleting) {
                deleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                delay = 260;
            } else if (!deleting && current[charIndex] === " ") {
                delay = 110;
            }

            window.setTimeout(tick, prefersReducedMotion ? 140 : delay);
        };
        tick();
    }

    // Certificates modal
    const modal = document.getElementById("cert-modal");
    const frame = document.getElementById("cert-frame");
    const titleEl = document.getElementById("cert-modal-title");
    const downloadBtn = document.getElementById("cert-download");

    const setModalOpen = (open) => {
        if (!modal) return;
        modal.classList.toggle("open", open);
        modal.setAttribute("aria-hidden", open ? "false" : "true");
        document.documentElement.style.overflow = open ? "hidden" : "";
        if (!open && frame) frame.setAttribute("src", "about:blank");
    };

    const openCert = (pdf, title) => {
        if (!modal || !frame) return;
        const safePdf = encodeURI(pdf);
        const src = `${safePdf}#toolbar=0&navpanes=0&view=FitH`;
        if (titleEl) titleEl.textContent = title || "Certificate";
        if (downloadBtn) downloadBtn.setAttribute("href", safePdf);
        frame.setAttribute("src", src);
        setModalOpen(true);
    };

    document.addEventListener("click", (e) => {
        const target = e.target;
        if (!(target instanceof HTMLElement)) return;

        const closeHit = target.closest("[data-close='true']");
        if (closeHit) {
            e.preventDefault();
            setModalOpen(false);
            return;
        }

        const tile = target.closest(".cert-tile");
        if (tile) {
            const pdf = tile.getAttribute("data-pdf");
            const title = tile.getAttribute("aria-label") || tile.querySelector(".cert-title")?.textContent || "Certificate";
            if (pdf) openCert(pdf, title);
        }
    });

    // Click glow for cards / boxes
    document.addEventListener("click", (e) => {
        const target = e.target;
        if (!(target instanceof HTMLElement)) return;

        const activeBox = target.closest(glowBoxSelector);
        document.querySelectorAll(activeGlowSelector).forEach((box) => {
            if (!(box instanceof HTMLElement) || box === activeBox) return;
            box.classList.remove("is-glowing");
        });

        if (!activeBox) return;
        activeBox.classList.add("is-glowing");
    });

    // Projects flip cards
    document.addEventListener("click", (e) => {
        const target = e.target;
        if (!(target instanceof HTMLElement)) return;
        const btn = target.closest(".project-flip-card");
        if (btn) {
            const card = btn.closest(".project-card");
            if (!card) return;

            const flipped = !card.classList.contains("is-flipped");
            document.querySelectorAll(".project-card.is-flipped").forEach((openCard) => {
                if (!(openCard instanceof HTMLElement) || openCard === card) return;
                openCard.classList.remove("is-flipped");
                const openBtn = openCard.querySelector(".project-flip-card");
                if (openBtn instanceof HTMLElement) openBtn.setAttribute("aria-pressed", "false");
            });
            card.classList.toggle("is-flipped", flipped);
            btn.setAttribute("aria-pressed", flipped ? "true" : "false");
            return;
        }

        document.querySelectorAll(".project-card.is-flipped").forEach((openCard) => {
            if (!(openCard instanceof HTMLElement)) return;
            if (target.closest(".project-card") === openCard) return;
            openCard.classList.remove("is-flipped");
            const openBtn = openCard.querySelector(".project-flip-card");
            if (openBtn instanceof HTMLElement) openBtn.setAttribute("aria-pressed", "false");
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        if (modal?.classList.contains("open")) {
            setModalOpen(false);
        }
        document.querySelectorAll(".project-card.is-flipped").forEach((openCard) => {
            if (!(openCard instanceof HTMLElement)) return;
            openCard.classList.remove("is-flipped");
            const openBtn = openCard.querySelector(".project-flip-card");
            if (openBtn instanceof HTMLElement) openBtn.setAttribute("aria-pressed", "false");
        });
    });

    // Background particles (canvas)
    const canvas = document.getElementById("bg-canvas");
    if (canvas instanceof HTMLCanvasElement && !prefersReducedMotion) {
        const ctx = canvas.getContext("2d", { alpha: true });
        if (ctx) {
            const particles = [];
            const maxParticles = Math.min(90, Math.max(48, Math.floor((window.innerWidth * window.innerHeight) / 24000)));

            const state = {
                w: 0,
                h: 0,
                dpr: 1,
                running: true,
            };

            const resize = () => {
                state.dpr = Math.min(2, window.devicePixelRatio || 1);
                state.w = Math.floor(window.innerWidth);
                state.h = Math.floor(window.innerHeight);
                canvas.width = Math.floor(state.w * state.dpr);
                canvas.height = Math.floor(state.h * state.dpr);
                canvas.style.width = `${state.w}px`;
                canvas.style.height = `${state.h}px`;
                ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
            };

            const rand = (min, max) => min + Math.random() * (max - min);
            const spawn = () => ({
                x: rand(0, window.innerWidth),
                y: rand(0, window.innerHeight),
                r: rand(1.1, 2.6),
                vx: rand(-0.24, 0.24),
                vy: rand(-0.20, 0.20),
                a: rand(0.18, 0.55),
                accent2: Math.random() < 0.35,
            });

            const init = () => {
                particles.length = 0;
                for (let i = 0; i < maxParticles; i++) particles.push(spawn());
            };

            const step = () => {
                if (!state.running) return;

                ctx.clearRect(0, 0, state.w, state.h);
                ctx.globalCompositeOperation = "source-over";

                for (const p of particles) {
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.x < -40) p.x = state.w + 40;
                    if (p.x > state.w + 40) p.x = -40;
                    if (p.y < -40) p.y = state.h + 40;
                    if (p.y > state.h + 40) p.y = -40;

                    ctx.beginPath();
                    const rgb = p.accent2 ? themeRgb.accent2Rgb : themeRgb.accentRgb;
                    ctx.fillStyle = `rgba(${rgb},${p.a})`;
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                }

                // Lines
                ctx.lineWidth = 1;
                for (let i = 0; i < particles.length; i++) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const a = particles[i];
                        const b = particles[j];
                        const dx = a.x - b.x;
                        const dy = a.y - b.y;
                        const dist2 = dx * dx + dy * dy;
                        const maxDist = 140;
                        if (dist2 > maxDist * maxDist) continue;
                        const t = 1 - Math.sqrt(dist2) / maxDist;
                        ctx.strokeStyle = `rgba(255,255,255,${0.10 * t})`;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }

                window.requestAnimationFrame(step);
            };

            resize();
            init();
            step();

            window.addEventListener("resize", () => {
                resize();
                init();
            });

            document.addEventListener("visibilitychange", () => {
                state.running = document.visibilityState === "visible";
                if (state.running) window.requestAnimationFrame(step);
            });
        }
    }
})();
