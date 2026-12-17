(() => {
    const section = document.querySelector('#loading');
    const get = id => section.querySelector('#' + id);
    const film = get('film');
    const seek = get('seek');
    const fps = 60;
    // 先頭を0とし、終端は含まない。元録画の2.80秒〜5.75秒。
    const stalls = [[187, 263], [263, 306]];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let start = 168, end = 345;
    let wantsPlay = !reduced;
    let visible = false;

    function render(frame) {
        const offset = Math.max(0, Math.min(end - start - 1, frame - start));
        seek.value = offset;
        get('needle').style.left = 100 * offset / (end - start) + '%';
    }

    function resume() {
        if (wantsPlay && visible && film.readyState >= 1) {
            film.play().catch(() => { get('play').textContent = '▶ 再生'; });
        }
    }

    function choose(clip, userAction) {
        start = clip ? 168 : 0;
        end = clip ? 345 : 571;
        seek.max = end - start - 1;
        get('clip').setAttribute('aria-pressed', String(clip));
        get('full').setAttribute('aria-pressed', String(!clip));
        section.querySelectorAll('.band').forEach((band, i) => {
            const [from, to] = stalls[i];
            band.style.left = 100 * (from - start) / (end - start) + '%';
            band.style.width = 100 * (to - from) / (end - start) + '%';
        });
        film.currentTime = start / fps;
        render(start);
        if (userAction) wantsPlay = true;
        resume();
    }

    function tick(time) {
        if (film.seeking) return;
        const frame = Math.round(time * fps);
        if (start && frame >= end && !film.paused) {
            film.currentTime = start / fps;
            render(start);
        } else render(frame);
    }

    if (film.requestVideoFrameCallback) {
        function update(_, info) {
            tick(info.mediaTime);
            film.requestVideoFrameCallback(update);
        }
        film.requestVideoFrameCallback(update);
    } else film.ontimeupdate = () => tick(film.currentTime);

    film.onplay = () => { get('play').textContent = 'Ⅱ 一時停止'; };
    film.onpause = () => { get('play').textContent = '▶ 再生'; };
    film.onended = () => { wantsPlay = false; };
    get('play').onclick = () => {
        wantsPlay = film.paused;
        if (!wantsPlay) return film.pause();
        if (film.ended || film.currentTime >= (end - 1) / fps) film.currentTime = start / fps;
        resume();
    };
    film.onclick = () => get('play').click();
    get('clip').onclick = () => choose(true, true);
    get('full').onclick = () => choose(false, true);
    get('slow').onclick = () => {
        film.playbackRate = film.playbackRate === 1 ? 0.5 : 1;
        get('slow').setAttribute('aria-pressed', String(film.playbackRate === 0.5));
    };
    seek.oninput = () => {
        wantsPlay = false;
        film.pause();
        const frame = start + Number(seek.value);
        film.currentTime = frame / fps;
        render(frame);
    };

    const timing = get('timing');
    function animateDiagram() {
        timing.classList.remove('moving');
        void timing.offsetWidth;
        timing.classList.add('moving');
    }
    get('again').onclick = animateDiagram;
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.target === film) {
                visible = entry.isIntersecting;
                if (visible) resume();
                else film.pause();
            } else if (entry.isIntersecting) {
                animateDiagram();
                observer.unobserve(timing);
            }
        }
    }, { threshold: 0.4 });
    observer.observe(film);
    observer.observe(timing);
    if (film.readyState >= 1) choose(true, false);
    else film.onloadedmetadata = () => choose(start !== 0, false);
})();
