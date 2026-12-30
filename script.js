const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

/* 初回訪問で幕を開く。本文への直リンクでは演出を省く。 */
const intro = document.getElementById("intro");

if (intro) {
    let introSeen = false;
    try {
        introSeen = sessionStorage.getItem("introSeen") === "1";
    } catch {
        // ストレージが使えない場合は毎回表示する。
    }

    if (document.documentElement.classList.contains("intro-skip") || introSeen || motionQuery.matches || location.hash) {
        intro.classList.add("gone");
    } else {
        const dismissIntro = () => {
            if (intro.classList.contains("go")) {
                return;
            }

            intro.classList.add("go");
            try {
                sessionStorage.setItem("introSeen", "1");
            } catch {
                // 保存できなくても表示の切り替えは行う。
            }
            const finish = () => {
                intro.classList.add("gone");
                intro.dispatchEvent(new Event("introfinished"));
            };
            // 足の生えた「大」が走ってきて名前が完成し、その着地で幕が開く（intro-run.js）。
            if (window.playTitleRun) {
                window.playTitleRun(intro).then(finish, () => {
                    window.openIntroCurtain ? window.openIntroCurtain(intro) : intro.classList.add("open");
                    window.setTimeout(finish, 600);
                });
            } else {
                window.openIntroCurtain ? window.openIntroCurtain(intro) : intro.classList.add("open");
                window.setTimeout(finish, 700);
            }
        };

        intro.addEventListener("click", dismissIntro);
        intro.addEventListener("keydown", dismissIntro);
        window.addEventListener("keydown", dismissIntro, { once: true });
    }
}

const revealTargets = document.querySelectorAll("[data-reveal]");

if (motionQuery.matches || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
} else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) {
                return;
            }

            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        });
    }, {
        rootMargin: "0px 0px -7% 0px",
        threshold: 0.1,
    });

    revealTargets.forEach((element) => revealObserver.observe(element));
}

/* 画面中央に近い作品だけ動かし、ほかのカードは静止画に戻す。 */
const projectVideos = [...document.querySelectorAll("[data-project-video]")]
    .filter(video => video.dataset.videoSrc?.trim());

if (projectVideos.length) {
    const posterHoldMs = 2200;
    let activeVideo = null;
    let playbackTimer = 0;
    let frame = 0;

    const updatePreview = () => {
        frame = 0;
        let next = null;
        let nearest = Infinity;

        if (!document.hidden && !motionQuery.matches && (!intro || intro.classList.contains("gone"))) {
            const middle = window.innerHeight / 2;
            for (const video of projectVideos) {
                const rect = video.getBoundingClientRect();
                const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
                if (!rect.height || visible < Math.min(rect.height, window.innerHeight) * .45) continue;

                const distance = Math.abs(rect.top + rect.height / 2 - middle);
                if (distance < nearest) {
                    nearest = distance;
                    next = video;
                }
            }
        }

        if (next === activeVideo) return;
        window.clearTimeout(playbackTimer);
        if (activeVideo) {
            activeVideo.pause();
            activeVideo.classList.remove("is-ready");
        }
        activeVideo = next;
        if (!next) return;
        playbackTimer = window.setTimeout(() => {
            if (!next.hasAttribute("src")) next.src = next.dataset.videoSrc;
            next.play().then(() => {
                if (activeVideo === next) next.classList.add("is-ready");
            }).catch(() => {
                // 自動再生できない環境では静止画を表示する。
            });
        }, posterHoldMs);
    };

    const schedulePreview = () => {
        if (!frame) frame = window.requestAnimationFrame(updatePreview);
    };
    window.addEventListener("scroll", schedulePreview, { passive: true });
    window.addEventListener("resize", schedulePreview);
    window.addEventListener("load", schedulePreview);
    intro?.addEventListener("introfinished", schedulePreview, { once: true });
    document.addEventListener("visibilitychange", updatePreview);
    motionQuery.addEventListener("change", updatePreview);
    schedulePreview();
}

const inkColors = ["#e60029", "#e8f35a", "#f4f4f1"];

const createInkPop = (event) => {
    if (motionQuery.matches) {
        return;
    }

    const ink = document.createElement("span");
    const size = 25 + Math.random() * 18;
    const x = event.clientX;
    const y = event.clientY;

    ink.className = "home-ink-pop";
    ink.style.setProperty("--ink-color", inkColors[Math.floor(Math.random() * inkColors.length)]);
    ink.style.setProperty("--ink-size", `${size}px`);
    ink.style.setProperty("--ink-rotate", `${Math.round(Math.random() * 60 - 30)}deg`);
    ink.style.left = `${x}px`;
    ink.style.top = `${y}px`;
    document.body.appendChild(ink);
    window.setTimeout(() => ink.remove(), 680);
};

document.addEventListener("pointerdown", createInkPop);

const homeHeader = document.querySelector(".home-header");
if (homeHeader && "ResizeObserver" in window) {
    new ResizeObserver(() => {
        document.documentElement.style.setProperty("--home-header-height", homeHeader.offsetHeight + "px");
    }).observe(homeHeader);
}

const navigationLinks = [...document.querySelectorAll(".home-nav a[href^='#']")];
const navigationSections = navigationLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

if ("IntersectionObserver" in window && navigationSections.length) {
    const navigationObserver = new IntersectionObserver((entries) => {
        const visibleSection = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visibleSection) {
            return;
        }

        navigationLinks.forEach((link) => {
            const isCurrent = link.getAttribute("href") === `#${visibleSection.target.id}`;
            link.classList.toggle("is-current", isCurrent);
            if (isCurrent) {
                link.setAttribute("aria-current", "true");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }, {
        rootMargin: "-30% 0px -55% 0px",
        threshold: [0, 0.2, 0.5],
    });

    navigationSections.forEach((section) => navigationObserver.observe(section));
}

/* 問い合わせフォーム。Web3Forms へ fetch で送るのでページ遷移しない。
   access_key が未設定のうちは送信せず、その旨だけ出す。 */
const contactForm = document.querySelector("[data-contact-form]");

if (contactForm) {
    const status = contactForm.querySelector("[data-form-status]");
    const submitButton = contactForm.querySelector("button[type=submit]");

    const setStatus = (message, isError = false) => {
        if (!status) {
            return;
        }
        status.textContent = message;
        status.classList.toggle("is-error", isError);
    };

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!contactForm.reportValidity()) {
            return;
        }

        const key = contactForm.elements.access_key?.value;
        if (!key || key === "YOUR_ACCESS_KEY") {
            setStatus("送信先が未設定です（access_key を差し替えてください）。", true);
            return;
        }

        submitButton.disabled = true;
        setStatus("送信中…");

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                headers: { Accept: "application/json" },
                body: new FormData(contactForm),
            });
            const result = await response.json();

            if (result.success) {
                contactForm.reset();
                setStatus("送信が完了しました。ありがとうございます。");
            } else {
                setStatus("送信に失敗しました。GitHubからご連絡ください。", true);
            }
        } catch {
            setStatus("送信に失敗しました。通信環境をご確認ください。", true);
        } finally {
            submitButton.disabled = false;
        }
    });
}

if (document.querySelector(".menu-switch")) {
    const toggle = document.querySelector('.menu-switch');
    const menu = document.querySelector('#home-menu');
    function setMenu(open) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.querySelector('span').textContent = open ? '閉じる' : 'メニュー';
    }
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') === 'false'));
    menu.addEventListener('click', event => {
        const link = event.target.closest('a');
        if (!link || toggle.getAttribute('aria-expanded') !== 'true') return;
        setMenu(false);
        const target = document.querySelector(link.hash);
        target.tabIndex = -1;
        target.focus({preventScroll:true});
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setMenu(false);
            toggle.focus();
        }
    });
    for (const type of ['pointerdown','focusin']) {
        document.addEventListener(type, event => {
            if (!event.target.closest('.home-header')) setMenu(false);
        });
    }
    matchMedia('(max-width:860px)').addEventListener('change', () => setMenu(false));
}

const timelines = [...document.querySelectorAll('.home-timeline')];
if (timelines.length) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let pending = false;
    function updateTimeline() {
        pending = false;
        const line = innerHeight * 0.6;
        for (const track of timelines) {
            const { top, height, bottom } = track.getBoundingClientRect();
            const progress = reduced.matches || bottom <= line ? 1 : Math.max(0, (line - top) / height);
            if (track.style.getPropertyValue('--progress') === String(progress)) continue;
            track.style.setProperty('--progress', progress);
            for (const point of track.querySelectorAll('.timeline-point')) {
                point.parentElement.classList.toggle('passed', progress === 1 ||
                    point.getBoundingClientRect().top + point.offsetHeight / 2 <= line);
            }
        }
    }
    function scheduleTimeline() {
        if (!pending) requestAnimationFrame(updateTimeline);
        pending = true;
    }
    window.addEventListener('scroll', scheduleTimeline, { passive: true });
    window.addEventListener('resize', scheduleTimeline);
    reduced.addEventListener('change', scheduleTimeline);
    document.fonts.ready.then(scheduleTimeline);
    updateTimeline();
}

// 初回の直リンクでは和文フォントの読み込みで上の文章の行数が変わる。
// 操作を始めた人や「戻る」で復帰した人のスクロール位置は動かさない。
const initialSection = navigationSections.find(section => '#' + section.id === location.hash);
if (initialSection && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const input = new AbortController();
    document.documentElement.classList.add("landing-on-section");
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
        window.addEventListener(event, () => input.abort(), { passive: true, signal: input.signal });
    }
    window.addEventListener('load', async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        document.documentElement.classList.remove("landing-on-section");
        if (!input.signal.aborted && location.hash === '#' + initialSection.id) {
            initialSection.scrollIntoView({ behavior: 'instant' });
        }
        input.abort();
    }, { once: true });
}
