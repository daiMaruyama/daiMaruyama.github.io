// 幕の布。ひだの境目の曲線を隣のひだと共有し、上端はレールに沿って動き、布の中ほどと裾は遅れてついてくる。
// 最初の幕（#intro）と、ページを移るときの幕（.stage-curtain）の両方で使う。
(() => {
    const WIDTH = 1000, HEIGHT = 560, FOLDS = 7;
    const NS = "http://www.w3.org/2000/svg";
    // ひだ1本を、境目のくっきりした色の帯で塗る（暗い谷 → 明るい山 → 暗い谷）
    const COLORS = ["#671926", "#a32836", "#c94146", "#da5453", "#b82f3b", "#862331"];
    const STOPS = [0, .15, .34, .52, .60, .87, 1];

    function element(parent, tag, attrs = {}) {
        const node = document.createElementNS(NS, tag);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        parent.appendChild(node);
        return node;
    }

    function create(host) {
        const svg = element(host, "svg", { class: "cloth", viewBox: `0 0 ${WIDTH} ${HEIGHT}`, preserveAspectRatio: "none", "aria-hidden": "true" });
        const hands = [1, -1].map(side => Array.from({ length: FOLDS }, (_, i) => {
            const panels = COLORS.map(fill => element(svg, "path", { fill, stroke: fill, "stroke-width": 1 }));
            const hem = element(svg, "path", { fill: "#daa857", stroke: "#9a672f", "stroke-width": 1 });
            const seam = side === -1 && i === FOLDS - 1 ? element(svg, "path", { fill: "none", stroke: "#581523", "stroke-width": 2 }) : null;
            return { panels, hem, seam };
        }));
        // 0：開き（端に束ねる）、1：閉じ。top はレール、middle は布の中ほど、hem は裾
        let top = 0, middle = 0, hem = 0, velocity = 0, run = 0;

        function draw() {
            for (let h = 0; h < hands.length; h++) {
                const edge = u => {
                    // 束ねたときの細いひだから、閉じ切ったときの均等なひだへ。
                    const x = amount => {
                        const span = WIDTH / 2 * amount + 5;
                        const value = -3 + span * u ** (1 + .46 * (1 - amount));
                        return h === 0 ? value : WIDTH - value;
                    };
                    return { top: x(top), mid: x(middle), bottom: x(hem), y: HEIGHT + 3 + 3.4 * Math.cos(2 * Math.PI * FOLDS * u) };
                };
                const forward = a => `Q ${a.mid} ${HEIGHT * .57} ${a.bottom} ${a.y}`;
                const band = (a, b) => `M ${a.top} -2 L ${b.top} -2 ${forward(b)} L ${a.bottom} ${a.y} Q ${a.mid} ${HEIGHT * .57} ${a.top} -2 Z`;
                const at = (a, t) => {
                    const s = 1 - t;
                    return `${s * s * a.top + 2 * s * t * a.mid + t * t * a.bottom} ${-2 * s * s + 2 * s * t * HEIGHT * .57 + t * t * a.y}`;
                };
                hands[h].forEach(({ panels, hem: trim, seam }, i) => {
                    const edges = STOPS.map(s => edge((i + s) / FOLDS));
                    panels.forEach((panel, k) => panel.setAttribute("d", band(edges[k], edges[k + 1])));
                    const a = edges[0], b = edges[edges.length - 1], m = edge((i + .5) / FOLDS);
                    trim.setAttribute("d", `M ${at(a, .935)} Q ${at(m, .924)} ${at(b, .935)} L ${at(b, .949)} Q ${at(m, .938)} ${at(a, .949)} Z`);
                    if (seam) seam.setAttribute("d", `M ${b.top} -2 ${forward(b)}`);
                });
            }
        }

        // 途中で逆向きに動かされたら、今の位置からそのまま向きを変える。
        function move(goal, duration) {
            const id = ++run, from = top, start = performance.now();
            let last = start;
            svg.style.visibility = "visible";
            return new Promise(resolve => {
                const tick = now => {
                    if (id !== run) return resolve();
                    const t = Math.min(1, (now - start) / duration);
                    top = from + (goal - from) * t * t * (3 - 2 * t);
                    // 小刻みに積分し、低いフレームレートでも裾の戻り幅を安定させる。
                    let remaining = Math.min(.1, (now - last) / 1000);
                    last = now;
                    while (remaining > 0) {
                        const dt = Math.min(.008, remaining);
                        middle += (top - middle) * (1 - Math.exp(-dt / .031));
                        velocity += ((middle - hem) * 1050 - velocity * 44) * dt;
                        hem += velocity * dt;
                        remaining -= dt;
                    }
                    draw();
                    if (t < 1 || Math.abs(goal - hem) > .0015 || Math.abs(velocity) > .035) {
                        requestAnimationFrame(tick);
                    } else {
                        middle = hem = top = goal; velocity = 0; draw();
                        if (!goal) svg.style.visibility = "hidden";
                        resolve();
                    }
                };
                requestAnimationFrame(tick);
            });
        }
        function snap(goal) {
            run++;
            top = middle = hem = goal; velocity = 0;
            draw();
            svg.style.visibility = goal ? "visible" : "hidden";
        }

        snap(0);
        return {
            close: () => move(1, 420),
            open: () => move(0, 500),
            snapClosed: () => snap(1),
            hide: () => snap(0),
        };
    }

    window.ClothCurtain = create;
})();
