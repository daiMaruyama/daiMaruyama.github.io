// 演出C：幕の場面転換。ゲームのロード画面と同じく、幕を閉じてから移り、着いた先で幕を開ける。
(() => {
    const curtain = document.querySelector('.stage-curtain');
    const root = document.documentElement;
    const MOVE = 450;
    const on = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reset = () => { curtain.className = 'stage-curtain'; root.classList.remove('curtain-arrive'); };
    // 連打されても動きが崩れないよう、予約中の片付けは1つだけにし、移る途中は次の押下を受け付けない。
    let timer = 0;
    let leaving = false;
    function open() {
        clearTimeout(timer);
        curtain.classList.add('is-closed');
        root.classList.remove('curtain-arrive');
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (leaving) return;
            curtain.classList.add('is-moving', 'is-open');
            timer = setTimeout(reset, MOVE + 30);
        }));
    }
    function close(then) {
        clearTimeout(timer);
        leaving = true;
        // 開いている途中・閉じたままのときは、今の位置からそのまま閉じ直す。
        if (root.classList.contains('curtain-arrive') || curtain.classList.contains('is-closed')) {
            curtain.className = 'stage-curtain is-moving is-closed';
            root.classList.remove('curtain-arrive');
            timer = setTimeout(then, MOVE + 30);
            return;
        }
        reset();
        requestAnimationFrame(() => requestAnimationFrame(() => {
            curtain.classList.add('is-moving', 'is-closed');
            timer = setTimeout(then, MOVE + 30);
        }));
    }
    // 着いたとき：閉じて移ってきたなら開ける。
    // 戻る・進むボタンで来たときも、幕を開けて迎える（離れる側は止められないので、開ける側だけ）。
    let arrived = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    try { arrived = sessionStorage.getItem('tb-curtain') === '1' || arrived; sessionStorage.removeItem('tb-curtain'); } catch (e) {}
    if (arrived && on()) open(); else reset();
    // 離れるときは閉じた幕で保存しておき、戻るボタンで復元されたら開ける。
    addEventListener('pagehide', () => { if (on()) curtain.className = 'stage-curtain is-closed'; });
    addEventListener('pageshow', e => { if (e.persisted) { leaving = false; if (on()) open(); else reset(); } });

    document.addEventListener('click', e => {
        const a = e.target.closest('a[href]');
        if (a && leaving) { e.preventDefault(); return; }
        if (!a || !on() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const url = new URL(a.href, location.href);
        if (a.target === '_blank' || url.origin !== location.origin || url.protocol !== location.protocol || url.host !== location.host) return;
        if (/^https?:/.test(url.protocol) === false && url.protocol !== 'file:') return;
        if (url.pathname === location.pathname || a.hasAttribute('download')) return;
        e.preventDefault();
        close(() => {
            try {
                sessionStorage.setItem('tb-curtain', '1');
            } catch (err) {}
            location.href = a.href;
        });
    });
})();
