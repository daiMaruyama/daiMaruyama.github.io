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
{
 const field=$('#field'),duck=$('.duck'),reset=$('#reset'),out=$('#decision');
 let ratio=16,x=.21,y=.55,state='',timer,drag=null;
 // 21:9の図上に、凝視中の水平視野角70度（16:9基準）を投影する。
 const rad=Math.PI/180,clamp=v=>Math.min(.95,Math.max(.05,v));
 function status(v){if(out.textContent!==v)out.textContent=v}
 function update(){
  const aspect=Math.min(16,ratio)/9;
  const halfV=Math.atan(Math.tan(35*rad)*9/16);
  const halfH=Math.atan(Math.tan(halfV)*aspect);
  // 視界の端から5度を除外。凝視円の半角は12度。
  const f=.5/Math.tan(halfV),sx=f*Math.tan(halfH-5*rad)*9/21,sy=f*Math.tan(halfV-5*rad);
  const radius=f*Math.tan(12*rad);
  for(const [name,n] of Object.entries({frame:ratio/21,photo:Math.min(16,ratio)/21,seen:2*sx,high:2*sy,diameter:2*radius*9/21}))field.style.setProperty('--'+name,n*100+'%');
  duck.style.left=x*100+'%';duck.style.top=y*100+'%';
  const visible=Math.abs(x-.5)<=sx&&Math.abs(y-.5)<=sy;
  const inside=visible&&Math.hypot((x-.5)*21/9,y-.5)<=radius;
  const next=!visible?'away':state==='frozen'?'frozen':inside?'watching':'seen';
  if(state!==next){
   clearTimeout(timer);state=next;
   field.className=state;
   if(state==='watching')timer=setTimeout(()=>{state='frozen';field.className=state;update()},300);
  }
  reset.textContent=state==='frozen'?'視界から外す':'↻ 元に戻す';
  status(({away:'視界の外。自由に動けます。',seen:ratio===21?'16:9と同じ視界。まだ動けます。':'視界の中。まだ動けます。',watching:'凝視中…',frozen:'0.3秒で停止。視界から外れると動けます。'})[state]);
  for(const b of document.querySelectorAll('#ratios button'))b.setAttribute('aria-pressed',+b.dataset.r===ratio);
 }
 for(const b of document.querySelectorAll('#ratios button'))b.onclick=()=>{ratio=+b.dataset.r;update()};
 reset.onclick=()=>{x=state==='frozen' ? .06 : .21;y=.55;update()};
 function move(a,b){if(state==='frozen')return;x=clamp(a);y=clamp(b);update()}
 function point(e){
  const r=field.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]
 }
 field.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||state==='frozen')return;
  field.setPointerCapture(e.pointerId);
  const [a,b]=point(e);drag=e.target===duck?[a-x,b-y]:[0,0];
  move(a-drag[0],b-drag[1])
 };
 field.onpointermove=e=>{if(drag&&field.hasPointerCapture(e.pointerId)){const [a,b]=point(e);move(a-drag[0],b-drag[1])}};
 field.onlostpointercapture=()=>drag=null;
 field.onkeydown=e=>{
  const dir={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,-.07],ArrowDown:[0,.07]}[e.key];
  if(dir){e.preventDefault();move(x+dir[0],y+dir[1])}
  if(e.key==='Enter'){e.preventDefault();move(.5,.5)}
 };
 update();
}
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
 'チャンネル番号や観戦対象を受け取り、箱の中の端末が映像を描きます。',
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
