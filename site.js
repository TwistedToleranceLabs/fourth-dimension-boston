'use strict';
const $ = (s, within = document) => within.querySelector(s);
const $$ = (s, within = document) => [...within.querySelectorAll(s)];
const menu = $('.menu');
function setMenu(open) {
  document.body.classList.toggle('menu-on',open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open?'Close menu':'Open menu');
  $('main').inert = $('footer').inert = open;
  if(open) $("#nav a").focus({preventScroll:true});
}
menu.addEventListener('click',()=>setMenu(!document.body.classList.contains('menu-on')));
$('#nav').addEventListener('click',()=>setMenu(false));
window.addEventListener('pageshow',()=>setMenu(false));
matchMedia('(max-width: 960px)').addEventListener('change',()=>setMenu(false));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('menu-on')){setMenu(false);menu.focus()}
});

const film=$('#film');
const firstSession=$('.first-session video');
if(firstSession) {
  // Let the original nine-second clip play once when it comes into view.
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let started=false;
  firstSession.addEventListener('play',()=>{started=true});
  const stop=()=>{if(!firstSession.paused)firstSession.pause()};
  motion.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  menu.addEventListener('click',stop);
  if('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      const ratio=entries[entries.length-1].intersectionRatio;
      if(ratio===0){stop();return}
      if(ratio<.55||started||motion.matches||navigator.connection?.saveData||
         document.hidden||film?.open||document.body.classList.contains('menu-on'))return;
      started=true;
      firstSession.muted=true;
      firstSession.play().catch(()=>{ /* Native controls remain available. */ });
    },{threshold:[0,.55]});
    observer.observe(firstSession);
  }
}
if(film) {
  const video=$('video',film);
  const clips=$$('[data-src]',film);
  const note=$('.film-bottom p',film);
  const post=$('.film-bottom a',film);
  const chooseClip=button=>{
    const {src,poster,caption,post:original}=button.dataset;
    clips.forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
    video.pause();
    video.poster=poster;
    video.setAttribute('aria-label',caption+' Silent video.');
    note.textContent=caption+' Silent clip.';
    post.hidden=!original;
    if(original)post.href=original;
    video.src=src;
    video.play().catch(error=>{
      if(error.name!=='AbortError' && film.open && !video.error && video.paused) {
        note.textContent='Press play to start the silent clip.';
      }
    });
  };
  video.addEventListener('error',()=>{
    if(film.open&&video.hasAttribute('src'))note.textContent='This clip couldn’t load. Choose another clip or try again.';
  });
  clips.forEach(button=>button.addEventListener('click',()=>chooseClip(button)));
  $$('[data-reel]').forEach(link=>link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||!film.showModal)return;
    e.preventDefault();
    firstSession?.pause();
    film.showModal();
    chooseClip(clips[0]);
  }));
  film.addEventListener('close',()=>{
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
}


$$('dialog').forEach(d=>d.addEventListener('click',e=>{
  const rect=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom))d.close();
}));

const bios=$$('.profile');
function openBio(id) {
  const target=bios.find(b=>b.id===id);
  if(!target||target.open)return;
  bios.forEach(b=>{if(b.open)b.close()});
  target.showModal();
  target.scrollTop=0;
}
bios.forEach((d,i)=>{
  d.addEventListener('close',()=>{
    if(location.hash==='#'+d.id) history.replaceState(null,'',location.pathname+location.search);
  });
  $$('button[data-step]',d).forEach(b=>b.addEventListener('click',()=>{
    const id=bios[(i+Number(b.dataset.step)+bios.length)%bios.length].id;
    history.replaceState(null,'','#'+id);
    openBio(id);
  }));
});
$$('[data-profile]').forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey)return;
  e.preventDefault();
  history.replaceState(null,'',a.hash);
  openBio(a.dataset.profile);
}));
function fromHash() {
  const id=location.hash.slice(1), target=document.getElementById(id);
  if(target?.matches('dialog.profile'))openBio(id);
  else if(target?.matches('.production')){
    target.open=true;
    requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
  }
}
fromHash();
window.addEventListener('hashchange',fromHash);

const filter=$('.filter');
if(filter) {
  const update=()=>{
    let count=0;
    $$('.day').forEach(section=>{
      let matches=0;
      $$('li',section).forEach(item=>{
        item.hidden=(filter.day.selectedIndex!==0&&filter.day.value!==section.dataset.day)||
                    (filter.level.selectedIndex!==0&&filter.level.value!==item.dataset.level);
        if(!item.hidden)matches++;
      });
      section.hidden=!matches;
      count+=matches;
    });
    $('[role=status]',filter).textContent=count+(count===1?' class':' classes');
    $('#empty').hidden=!!count;
  };
  filter.addEventListener('change',update);
  filter.addEventListener('reset',()=>setTimeout(update,0));
  window.addEventListener('pageshow',update);
}

const inquiry=$('#booking');
if (inquiry) {
  const draft=$('.draft');
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
  inquiry.date.min=today;
  inquiry.message.addEventListener('input',()=>inquiry.message.setCustomValidity(''));
  inquiry.addEventListener('submit',e=>{
    e.preventDefault();
    const form = Object.fromEntries([...new FormData(inquiry)].map(([k,v])=>[k,v.trim()]));
    if(!form.message){
      inquiry.message.setCustomValidity('Tell us a little about the event.');
      inquiry.reportValidity();return;
    }
    const body=['Hello Fourth Dimension,','','I’m interested in booking the company.','',
      'Event: '+form.event,'Date: '+(form.date||'Flexible'),'Location: '+(form.venue||'To be confirmed'),
      'Floor and stage: '+(form.floor||'To be confirmed'),
      '',form.message,'',form.name,form.email].join('\n');
    $('pre',draft).textContent=body;
    $('.copy',draft).dataset.copy=body;
    $('#send').href=inquiry.action+'?subject='+encodeURIComponent('Booking inquiry — '+form.event)+'&body='+encodeURIComponent(body);
    inquiry.hidden=true;
    draft.hidden=false;
    $('#send').focus();
  });
  $('#edit').addEventListener('click',()=>{draft.hidden=true;inquiry.hidden=false;inquiry.message.focus()});
}
$$('.copy').forEach(b=>b.addEventListener('click',async()=>{
  if(b.disabled)return;
  const original=b.textContent;
  b.disabled=true;
  try{
    await navigator.clipboard.writeText(b.dataset.copy);
    b.textContent='Copied';
  }catch{
    const source=b.closest('.draft')?$('.draft pre'):$('.email a');
    const range=document.createRange();range.selectNodeContents(source);
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
    b.textContent='Text selected · Copy manually';
  }
  setTimeout(()=>{b.textContent=original;b.disabled=false},2400);
}));
