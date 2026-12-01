// 演出C：幕の場面転換。ゲームのロード画面と同じく、幕を閉じてから移り、着いた先で幕を開ける。
(() => {
    const curtain = document.querySelector('.stage-curtain');
    const root = document.documentElement;
    const cloth = window.ClothCurtain(curtain);
    const on = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 連打されても動きが崩れないよう、移る途中は次の押下を受け付けない。
    let leaving = false;
    function open() {
        cloth.snapClosed();
        // 「#その他の制作」などへ戻ってきたときは、幕が閉じている間に一瞬でその場所へ移っておく。
        // なめらかスクロールのままだと、幕が開いてから上から滑っていくのが見えてしまう。
        root.style.scrollBehavior = 'auto';
        const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) target.scrollIntoView();
        root.classList.remove('curtain-arrive');
        cloth.open().then(() => { root.style.scrollBehavior = ''; });
    }
    // 開いている途中に押されたら、今の位置からそのまま閉じ直す（cloth.js が向きを変える）。
    function close(then) {
        leaving = true;
        root.classList.remove('curtain-arrive');
        cloth.close().then(then);
    }
    // 着いたとき：閉じて移ってきたなら開ける。
    // 戻る・進むボタンで来たときも、幕を開けて迎える（離れる側は止められないので、開ける側だけ）。
    let arrived = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    try { arrived = sessionStorage.getItem('tb-curtain') === '1' || arrived; sessionStorage.removeItem('tb-curtain'); } catch (e) {}
    if (arrived && on()) open(); else root.classList.remove('curtain-arrive');
    // 離れるときは閉じた幕で保存しておき、戻るボタンで復元されたら開ける。
    addEventListener('pagehide', () => { if (on()) cloth.snapClosed(); });
    addEventListener('pageshow', e => { if (e.persisted) { leaving = false; if (on()) open(); else cloth.hide(); } });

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
