// 演出C：幕の場面転換。ゲームのロード画面と同じく、幕を閉じてから移り、着いた先で幕を開ける。
(() => {
    const curtain = document.querySelector('.stage-curtain');
    const root = document.documentElement;
    const MOVE = 450;
    const on = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reset = () => { curtain.className = 'stage-curtain'; root.classList.remove('curtain-arrive'); };
    function open() {
        curtain.classList.add('is-closed');
        root.classList.remove('curtain-arrive');
        requestAnimationFrame(() => requestAnimationFrame(() => {
            curtain.classList.add('is-moving', 'is-open');
            setTimeout(reset, MOVE + 30);
        }));
    }
    function close(then) {
        reset();
        requestAnimationFrame(() => requestAnimationFrame(() => {
            curtain.classList.add('is-moving', 'is-closed');
            setTimeout(then, MOVE + 30);
        }));
    }
    // 着いたとき：閉じて移ってきたなら開ける。
    // 戻る・進むボタンで来たときも、幕を開けて迎える（離れる側は止められないので、開ける側だけ）。
    let arrived = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    try { arrived = sessionStorage.getItem('tb-curtain') === '1' || arrived; sessionStorage.removeItem('tb-curtain'); } catch (e) {}
    if (arrived && on()) open(); else reset();
    // 離れるときは閉じた幕で保存しておき、戻るボタンで復元されたら開ける。
    addEventListener('pagehide', () => { if (on()) curtain.className = 'stage-curtain is-closed'; });
    addEventListener('pageshow', e => { if (e.persisted) { if (on()) open(); else reset(); } });

    document.addEventListener('click', e => {
        const a = e.target.closest('a[href]');
        if (!a || !on() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const url = new URL(a.href, location.href);
        if (a.target === '_blank' || url.origin !== location.origin || url.protocol !== location.protocol || url.host !== location.host) return;
        if (/^https?:/.test(url.protocol) === false && url.protocol !== 'file:') return;
        if (url.pathname === location.pathname || a.hasAttribute('download')) return;
        if (document.body.classList.contains('portfolio-home') && !url.pathname.endsWith('/projects/toy-or-not.html')) return;
        e.preventDefault();
        close(() => {
            try {
                if (url.pathname.endsWith('/index.html') || url.pathname.endsWith('/projects/toy-or-not.html')) sessionStorage.setItem('tb-curtain', '1');
            } catch (err) {}
            location.href = a.href;
        });
    });
})();
