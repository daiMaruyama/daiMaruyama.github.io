// 最初の幕の演出：「丸山　輔」の空いた所へ、足の生えた「大」が走ってきて名前が完成する。
// 着地の衝撃で幕が開き、「大」がもう一度足を出して、名前ごと本文の名前の位置まで運ぶ。
(() => {
    const NS = "http://www.w3.org/2000/svg";
    const TAU = Math.PI * 2;
    const rand = (a, b) => a + Math.random() * (b - a);
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = {
        linear: t => t,
        inOut: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
        out: t => 1 - (1 - t) ** 3,
        in: t => t ** 3,
        back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
    };
    const tween = (ms, fn, e = ease.inOut) => new Promise(res => {
        const t0 = performance.now();
        const step = now => {
            const t = Math.min(1, (now - t0) / ms);
            fn(e(t));
            t < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
    });
    const wait = ms => new Promise(res => setTimeout(res, ms));
    const every = (ms, fn) => { const id = setInterval(fn, ms); return () => clearInterval(id); };

    /* ---------- 足：腿と脛を別々に曲げて、走りの周期で動かす ---------- */
    const THIGH = 25, SHIN = 25, HIPS = [48, 72];
    function buildLegs(svg) {
        return HIPS.map(hx => {
            const g = document.createElementNS(NS, "g");
            const outline = document.createElementNS(NS, "polyline");
            const fill = document.createElementNS(NS, "polyline");
            const foot = document.createElementNS(NS, "rect");
            outline.setAttribute("style", "fill:none;stroke:#111;stroke-width:13;stroke-linecap:round;stroke-linejoin:round");
            fill.setAttribute("style", "fill:none;stroke:#fff;stroke-width:6.5;stroke-linecap:round;stroke-linejoin:round");
            Object.entries({ x: -6, y: -5, width: 21, height: 11, rx: 5.5 }).forEach(([k, v]) => foot.setAttribute(k, v));
            foot.setAttribute("style", "fill:#fff;stroke:#111;stroke-width:3.5");
            g.append(outline, fill, foot);
            svg.appendChild(g);
            return { outline, fill, foot, hx };
        });
    }
    // a：腿の角度（正＝後ろ）、k：膝の曲げ（正＝足先が後ろ）
    function poseLeg(leg, a, k) {
        const r = Math.PI / 180, b = a + k;
        const kx = leg.hx - Math.sin(a * r) * THIGH, ky = 2 + Math.cos(a * r) * THIGH;
        const ax = kx - Math.sin(b * r) * SHIN, ay = ky + Math.cos(b * r) * SHIN;
        const points = `${leg.hx},2 ${kx},${ky} ${ax},${ay}`;
        leg.outline.setAttribute("points", points);
        leg.fill.setAttribute("points", points);
        leg.foot.setAttribute("transform", `translate(${ax} ${ay}) rotate(${b * .35})`);
    }
    const poses = {
        run(c, i) {
            const p = c.phase + i * .5;
            return [c.stride * Math.sin(TAU * p), 10 + c.stride * 1.9 * Math.max(0, Math.sin(TAU * (p - .25)))];
        },
        stand(c, i) { return [i ? 4 : -4, 2]; },
    };

    /* ---------- 役者：足の生えた字 ---------- */
    class Actor {
        constructor(text, fontSize) {
            this.el = document.createElement("div");
            this.el.className = "title-actor";
            this.el.setAttribute("aria-hidden", "true");
            this.svg = document.createElementNS(NS, "svg");
            this.svg.setAttribute("viewBox", "0 0 120 64");
            this.name = document.createElement("div");
            this.name.className = "name-sticker";
            this.name.style.fontSize = fontSize + "px";
            this.name.innerHTML = text;
            this.el.append(this.svg, this.name);
            this.legs = buildLegs(this.svg);
            this.shadow = document.createElement("div");
            this.shadow.className = "title-shadow";
            this.fx = document.createElement("div");
            this.fx.className = "title-fx";
            document.body.append(this.fx, this.shadow, this.el);
            this.c = { x: 0, ground: 0, y: 0, lean: 0, sx: 1, sy: 1, scale: 1, legs: 0, phase: 0, cadence: 0, stride: 40, pose: "stand", dir: 1 };
            this.measure();
            this.last = performance.now();
            const loop = now => {
                if (!this.el.isConnected) return;
                this.c.phase += this.c.cadence * Math.min(.05, (now - this.last) / 1000);
                this.last = now;
                this.render();
                requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);
        }
        // 足は「大」の真下に付ける。
        measure() {
            this.aw = this.name.offsetWidth;
            this.ah = this.name.offsetHeight;
            const legH = this.ah * 1.35;
            this.legPx = legH * 52 / 64;
            const dai = [...this.name.querySelectorAll("span")].find(s => s.textContent === "大");
            const center = dai ? dai.offsetLeft + dai.offsetWidth / 2 : this.aw / 2;
            Object.assign(this.svg.style, { height: legH + "px", width: legH * 120 / 64 + "px", left: center - legH * 60 / 64 + "px" });
            Object.assign(this.shadow.style, { width: this.ah * 1.6 + "px", height: this.ah * .16 + "px", marginLeft: -this.ah * .8 + "px", marginTop: -this.ah * .08 + "px" });
        }
        render() {
            const c = this.c;
            const bob = c.pose === "run" && c.legs > .5 ? Math.abs(Math.cos(TAU * c.phase)) * this.ah * .07 : 0;
            const raise = c.legs * this.legPx * c.scale;
            const top = c.ground - this.ah - raise - c.y - bob;
            this.el.style.transform = `translate(${c.x - this.aw / 2}px, ${top}px) skewX(${-c.lean * c.dir}deg) scale(${c.sx * c.scale}, ${c.sy * c.scale})`;
            this.svg.style.transform = `scaleX(${c.dir}) scaleY(${Math.max(0, c.legs)})`;
            this.legs.forEach((leg, i) => { const [a, k] = poses[c.pose](c, i); poseLeg(leg, a, k); });
            const lift = Math.min(1, c.y / (this.ah * 2));
            this.shadow.style.transform = `translate(${c.x}px, ${c.ground}px) scale(${c.scale * (1 - lift * .5)}, ${c.scale})`;
            this.shadow.style.opacity = (1 - lift * .6) * Math.min(1, c.legs * 3);
        }
        remove() { this.el.remove(); this.shadow.remove(); this.fx.remove(); }

        /* ---- 足元の効果 ---- */
        puff(back = 1, size = 1) {
            const c = this.c, d = document.createElement("i"), s = rand(.5, .75) * this.ah * size;
            d.className = "title-puff";
            Object.assign(d.style, { width: s + "px", height: s + "px", left: c.x - s / 2 + "px", top: c.ground - s * .8 + "px" });
            this.fx.appendChild(d);
            d.animate([
                { transform: "scale(.3)", opacity: 1 },
                { transform: `translate(${-c.dir * back * rand(.4, .9) * this.ah}px, ${-rand(4, 14)}px) scale(1.15)`, opacity: .9, offset: .6 },
                { transform: `translate(${-c.dir * back * rand(.7, 1.2) * this.ah}px, ${-rand(10, 20)}px) scale(.6)`, opacity: 0 }
            ], { duration: rand(420, 560), easing: "ease-out" }).onfinish = () => d.remove();
        }
        speedLine() {
            const c = this.c, d = document.createElement("i"), w = rand(.8, 1.8) * this.ah;
            d.className = "title-line";
            const y = c.ground - this.legPx * c.legs * c.scale - rand(0, this.ah * c.scale);
            Object.assign(d.style, { width: w + "px", left: c.x - c.dir * (this.aw * c.scale / 2 + w * .2) - (c.dir > 0 ? w : 0) + "px", top: y + "px" });
            this.fx.appendChild(d);
            d.animate([{ transform: "scaleX(.2)", opacity: 0 }, { transform: "scaleX(1)", opacity: .9, offset: .3 }, { transform: `translateX(${-c.dir * w}px) scaleX(.4)`, opacity: 0 }], { duration: 260 }).onfinish = () => d.remove();
        }
        ticks() {
            const c = this.c, ox = c.x - c.dir * this.aw * .46, oy = c.ground - this.legPx * c.legs - this.ah * 1.05;
            [-55, -25, 5].forEach(rot => {
                const d = document.createElement("i");
                d.className = "title-tick";
                Object.assign(d.style, { height: this.ah * .4 + "px", left: ox + "px", top: oy + "px", rotate: rot * c.dir + "deg" });
                this.fx.appendChild(d);
                d.animate([{ transform: "scaleY(0)", opacity: 1 }, { transform: `translateY(-${this.ah * .15}px) scaleY(1)`, opacity: 1, offset: .4 }, { transform: `translateY(-${this.ah * .4}px) scaleY(.2)`, opacity: 0 }], { duration: 380, easing: "ease-out" }).onfinish = () => d.remove();
            });
        }

        /* ---- 動き ---- */
        async sprout(k = 1) {                                          // 一瞬かがんで、足がポンと生える
            const c = this.c;
            await tween(90 * k, t => { c.sx = lerp(1, 1.12, t); c.sy = lerp(1, .84, t); }, ease.out);
            this.ticks();
            await tween(190 * k, t => { c.legs = lerp(0, 1, t); c.sx = lerp(1.12, .9, t); c.sy = lerp(.84, 1.14, t); }, ease.back);
            await tween(140 * k, t => { c.sx = lerp(.9, 1, t); c.sy = lerp(1.14, 1, t); }, ease.out);
        }
        async squashLand(k = 1) {
            const c = this.c;
            await tween(80 * k, t => { c.sx = lerp(c.sx, 1.18, t); c.sy = lerp(c.sy, .82, t); }, ease.out);
            await tween(230 * k, t => { c.sx = lerp(1.18, 1, t); c.sy = lerp(.82, 1, t); }, ease.back);
        }
    }

    const rectOf = el => el.getBoundingClientRect();
    function bump(el, dir, power, ah) {                                   // 周りの字が着地の衝撃で弾む
        return el.animate([
            { transform: "none" },
            { transform: `translateY(${-ah * .18 * power}px) rotate(${dir * 14 * power}deg) scale(.92, 1.1)`, offset: .35 },
            { transform: `translateY(0) rotate(${-dir * 4 * power}deg) scale(1.08, .92)`, offset: .7 },
            { transform: "none" }
        ], { duration: 420, easing: "ease-out" });
    }

    // 最初の幕も、ページを移るときと同じ布（cloth.js）で描く。
    const introEl = document.getElementById("intro");
    if (introEl && window.ClothCurtain && !document.documentElement.classList.contains("intro-skip")) {
        introEl.cloth = window.ClothCurtain(introEl);
        introEl.cloth.snapClosed();
        introEl.classList.add("has-cloth");
    }
    window.openIntroCurtain = intro => intro.cloth ? intro.cloth.open() : intro.classList.add("open");

    window.playTitleRun = async intro => {
        const root = document.documentElement;
        const nameEl = intro.querySelector(".intro-name");
        const hero = document.getElementById("opening-name");
        if (!nameEl || !hero) throw new Error("title-run: 名前の要素がない");
        const [head, slot, tail] = nameEl.querySelectorAll("span");
        window.scrollTo(0, 0);
        root.classList.add("title-running");

        // 1. 右から「大」が駆け込み、「輔」を跳び越えて空いた所に着地する
        const fontSize = parseFloat(getComputedStyle(nameEl).fontSize);
        const dai = new Actor("<span>大</span>", fontSize);
        const c = dai.c, sr = rectOf(slot), tr = rectOf(tail);
        c.ground = sr.bottom; c.dir = -1; c.legs = 1;
        c.x = innerWidth + dai.aw; c.pose = "run"; c.cadence = 6.5; c.lean = 10;
        const stopPuffs = every(80, () => dai.puff(1, .8));
        const takeoff = tr.right + dai.aw * .7;
        await tween(380, t => { c.x = lerp(innerWidth + dai.aw, takeoff, t); }, ease.linear);
        stopPuffs();
        await tween(70, t => { c.sx = lerp(1, 1.15, t); c.sy = lerp(1, .82, t); }, ease.out);
        const x0 = c.x, land = sr.left + sr.width / 2;
        c.pose = "stand";
        await tween(300, t => {
            c.x = lerp(x0, land, t); c.y = Math.sin(t * Math.PI) * dai.ah * 1.25;
            c.sx = lerp(1.15, .92, Math.min(1, t * 3)); c.sy = lerp(.82, 1.1, Math.min(1, t * 3));
            c.legs = t < .7 ? 1 : lerp(1, 0, (t - .7) / .3); c.lean = lerp(10, -4, t);
        }, ease.linear);
        c.legs = 0; c.y = 0; c.lean = 0;
        dai.puff(-1, 1.1); dai.puff(1, 1.1); dai.puff(-1, .8); dai.puff(1, .8);
        const bumps = [bump(head, -1, .6, dai.ah), bump(tail, 1, .6, dai.ah)];
        intro.animate([{ transform: "translateY(0)" }, { transform: `translateY(${dai.ah * .08}px)` }, { transform: "translateY(0)" }], { duration: 140 });

        // 2. 着地の衝撃で幕が開く
        window.openIntroCurtain(intro);
        await dai.squashLand();

        // 3. 完成した名前を1つの役者に入れ替え、「大」にもう一度足を出して本文の名前の位置まで運ぶ
        //    周りの字が弾み終わってから入れ替える（途中だと字の位置がずれて見える）。
        await Promise.all(bumps.map(a => a.finished));
        const nr = rectOf(nameEl);
        nameEl.style.visibility = "hidden";
        dai.name.innerHTML = "<span>丸</span><span>山</span><span>大</span><span>輔</span>";
        dai.measure();
        c.x = nr.left + nr.width / 2; c.dir = 1;
        dai.render();                                                                // 書き換えたフレームで位置も合わせる
        await wait(140);

        const range = document.createRange();
        range.selectNodeContents(hero);
        const textRect = range.getBoundingClientRect(), heroRect = rectOf(hero);
        const tx = textRect.left + textRect.width / 2, tg = heroRect.bottom;
        const ts = parseFloat(getComputedStyle(hero).fontSize) / fontSize;
        const k = .7;
        await dai.sprout(k);
        await tween(110 * k, t => { c.sx = lerp(1, .8, t); }, ease.out);              // 振り向く
        c.dir = tx < c.x ? -1 : 1;
        await tween(110 * k, t => { c.sx = lerp(.8, 1, t); }, ease.out);
        c.pose = "run"; c.stride = 38; c.cadence = 5.5; c.lean = 12;
        const stopRunPuffs = every(80, () => dai.puff(1, .8)), stopLines = every(60, () => dai.speedLine());
        const rx0 = c.x, runX = lerp(rx0, tx, .5);
        await tween(340 * k, t => { c.x = lerp(rx0, runX, t); }, ease.in);
        stopRunPuffs(); stopLines();
        const g0 = c.ground, x1 = c.x;                                                // 跳んで縮みながら本文の名前に重なる
        c.pose = "stand";
        dai.name.classList.add("name-sticker--red");
        await tween(500 * k, t => {
            c.x = lerp(x1, tx, t); c.ground = lerp(g0, tg, t); c.scale = lerp(1, ts, t);
            c.y = Math.sin(t * Math.PI) * dai.ah * 1.1; c.legs = 1 - t; c.lean = lerp(12, 0, t);
        }, ease.linear);
        c.legs = 0; c.dir = 1; c.y = 0;
        dai.puff(-1, .6 * ts); dai.puff(1, .6 * ts);
        await dai.squashLand(k);

        // 4. 本文の名前と入れ替えて、周りの文・ヘッダー・代表作を順に出す
        root.classList.add("title-enter");
        root.classList.remove("title-running");
        setTimeout(() => root.classList.remove("title-enter"), 1200);
        dai.el.style.visibility = "hidden";
        dai.shadow.style.opacity = 0;
        await wait(600);
        dai.remove();
    };
})();
