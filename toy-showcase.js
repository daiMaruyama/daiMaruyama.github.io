(()=>{
const $=s=>document.querySelector(s),each=(s,fn)=>document.querySelectorAll(s).forEach(fn);
// PDF links can arrive before fonts settle or before the subtitle panel opens.
function alignChapter() {
 const target = document.getElementById(location.hash.slice(1));
 if (!target?.matches('.case-section, #trailer, #story-subtitles')) return;
 if (target.id === 'story-subtitles') target.open = true;
 document.fonts.ready.then(() => requestAnimationFrame(() => {
  if (location.hash === '#' + target.id) target.scrollIntoView({behavior: 'instant'});
 }));
}
alignChapter();
window.addEventListener('hashchange', alignChapter);
new MutationObserver(()=>{
 $('#station').textContent=$('.tv-now b').textContent;
 const view=$('.tv-now span').textContent;
 $('#view').textContent=view.includes('砂嵐')?'砂嵐':view;
}).observe($('.tv-now'),{childList:true});
function ratio(r){
 const desk=$('.desk');
 desk.style.setProperty('--screen',r/21*100+'%');
 desk.style.setProperty('--field',Math.min(1,16/r)*100+'%');
 desk.classList.toggle('out',r===12);
 each('[data-r]',b=>b.setAttribute('aria-pressed',+b.dataset.r===r));
 $('#decision').textContent=({16:'16:9　見られて止まる。',21:'21:9　16:9と同じ範囲で止まる。',12:'4:3　画面の外なので動ける。'})[r];
}
ratio(16);each('[data-r]',b=>b.onclick=()=>ratio(+b.dataset.r));
const a=$('#audio'),ear=$('#ear');
function reset(){each('[data-s]',b=>b.setAttribute('aria-pressed',false))}
const bar=$('#voiceTime');
a.ontimeupdate=()=>bar.value=a.duration?a.currentTime/a.duration:0;
a.onended=()=>{reset();bar.value=1};
each('[data-s]',b=>b.onclick=()=>{
 const stop=b.getAttribute('aria-pressed')==='true', key=b.dataset.s;
 a.pause();reset();bar.value=0;if(stop){ear.textContent='再生を止めました。';return}
 b.setAttribute('aria-pressed',true);
 ear.textContent=({near:'すぐそばのおもちゃの声です。次は「遠く」を押してみてください。',far:'遠ざかると、声が小さくなります。',box:'高い音を抑えて、箱越しのこもった声に。',human:'おもちゃに聞こえる、人間の低い声。',toy:'人間に聞こえる、おもちゃの高い声。'})[key];
 const scene={near:['近くの仲間','目の前に立つクマのおもちゃ'],far:['遠くの仲間','リビングから奥の部屋を見たところ'],box:['箱の中から','外から見たおもちゃ箱'],human:['話す人間 ／ 聞くおもちゃ','ベッドのそばの人間を見上げる視点'],toy:['話すおもちゃ ／ 聞く人間','床のおもちゃを見下ろす視点']}[key];
 $('#situation').src='../assets/toy-or-not/voice/'+key+'.jpg';
 $('#situation').alt=scene[1];
 $('#where').textContent=scene[0];
 const clip=['human','box','far'].includes(key)?key+'-half':key;
 a.src=($('#rawVoice').checked?'../assets/toy-or-not/voice/original/':'../assets/toy-or-not/voice/listen/')+clip+'.wav';a.play().catch(e=>{if(e.name!=='AbortError'){reset();ear.textContent='音声を再生できませんでした。'}});
});
$('#rawVoice').onchange=()=>{
 const playing=document.querySelector('[data-s][aria-pressed="true"]');
 if(playing){reset();playing.click()}
 else ear.textContent=$('#rawVoice').checked?'録音時の音量で再生します。':'聞き取りやすい音量で再生します。';
};
const feedback=[
 '映像は箱の中の端末が描きます。観戦先を指定するには何が必要でしょう？',
 '番号を受け取った箱の中の端末が、その視点を描きます。',
 '乗っていた時間だけでは、どのボタンを押したか分かりません。',
 '描画設定は端末ごとに異なります。共有したいのは観戦先です。'
];
each('[data-q]',b=>b.onclick=()=>{
 const choice=Number(b.dataset.q), ok=choice===1;
 each('[data-q]',c=>{
  c.setAttribute('aria-pressed',String(c===b));
  c.dataset.mark=c===b?(ok?'right':'wrong'):'';
 });
 const result=$('#result');
 result.dataset.mark=b.dataset.mark;
 const label=document.createElement('strong');
 label.textContent=ok?'○ 正解！':'× 不正解';
 result.replaceChildren(label,document.createTextNode(feedback[choice]));
});
})();
