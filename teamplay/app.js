const inquiry = document.querySelector('#inquiry');
const statusLine = document.querySelector('#status');
const fallback = document.querySelector('#fallback');
const recipient = 'esuposub@gmail.com';
const subject = '法人向けeスポーツイベントの開催相談';
function draft() {
  const values = new FormData(inquiry);
  return [
    '合同会社えーすぽ ご担当者様',
    '', '社内eスポーツイベントについて相談します。',
    '会社名・担当者名：' + (values.get('org').trim() || '（ご記入ください）'),
    '希望プラン：' + values.get('plan'),
    '相談内容：' + (values.get('message').trim() || '（ご記入ください）')
  ].join('\r\n');
}
document.querySelectorAll('[data-plan]').forEach(link => {
  link.addEventListener('click', () => { inquiry.elements.plan.value = link.dataset.plan; });
});
inquiry.addEventListener('submit', event => {
  event.preventDefault();
  const body = draft();
  document.querySelector('#mail-body').textContent = body;
  document.querySelector('#launch-mail').href =
    'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  document.querySelector('#mail-dialog').showModal();
});
document.querySelector('#copy').addEventListener('click', async () => {
  const message = '宛先：' + recipient + '\n件名：' + subject + '\n\n' + draft();
  try {
    await navigator.clipboard.writeText(message);
    fallback.hidden = true;
    statusLine.textContent = '宛先・件名・相談文をコピーしました。';
  } catch {
    fallback.value = message;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
    statusLine.textContent = '選択した相談文をコピーしてください。';
  }
});

// Preserve the visitor's edits when switching between inquiry templates.
const template = document.querySelector('#template');
const messageBox = inquiry.elements.message;
const eventFields = '\n\n参加予定人数：未定\n希望時期：未定\n会場・開催形式：未定\n予算の目安：未定';
const draftByPurpose = new Map([
  ['交流', messageBox.defaultValue],
  ['歓迎', '新入社員と先輩社員が顔と名前を覚え、入社後も話しかけやすくなる歓迎会を検討しています。ゲームが初めての方も参加できる企画と見積もりをご提案いただきたいです。' + eventFields],
  ['対抗戦', '部署を越えた交流を目的に、社内対抗戦を検討しています。試合形式、チームの組み方、観戦する社員も一緒に楽しめる進行について相談したいです。' + eventFields]
]);
let purpose = '交流';
template.addEventListener('change', () => {
  draftByPurpose.set(purpose, messageBox.value);
  purpose = template.value;
  messageBox.value = draftByPurpose.get(purpose);
  statusLine.textContent = '相談文を切り替えました。';
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function makeTabs(list, panels, allowSwipe) {
  const tabs = Array.from(list.querySelectorAll('button'));
  const pages = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  list.setAttribute('role', 'tablist');
  tabs.forEach(tab => tab.setAttribute('role', 'tab'));
  pages.forEach(page => page.setAttribute('role', 'tabpanel'));
  let current = 0;
  function select(index, animate) {
    const last = current;
    current = index;
    tabs.forEach((tab, i) => {
      const selected = index === i;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      pages[i].getAnimations().forEach(animation => animation.cancel());
      pages[i].hidden = !selected;
      pages[i].tabIndex = selected ? 0 : -1;
    });
    list.style.setProperty('--step-position', (100 * index / (tabs.length - 1)) + '%');
    if (!animate || reducedMotion.matches || last === index) return;
    const distance = index > last ? 22 : -22;
    const incoming = pages[index];
    const outgoing = pages[last];
    outgoing.hidden = false;
    outgoing.inert = true;
    const exit = outgoing.animate([{opacity: 1}, {opacity: 0, transform: 'translateX(' + (-distance) + 'px)'}],
      {duration: 170, easing: 'ease-out', fill: 'forwards'});
    exit.onfinish = () => {
      if (current !== last) outgoing.hidden = true;
      outgoing.inert = false;
      exit.cancel();
    };
    incoming.inert = false;
    incoming.animate([{opacity: 0, transform: 'translateX(' + distance + 'px)'}, {opacity: 1, transform: 'none'}],
      {duration: 260, easing: 'ease-out'});
  }
  function activate(index) {
    select(index, true);
    pages[current].inert = false;
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activate(i));
    tab.addEventListener('keydown', event => {
      const positions = {ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length,
        Home: 0, End: tabs.length - 1};
      if (!(event.key in positions)) return;
      event.preventDefault();
      activate(positions[event.key]);
      tabs[current].focus();
    });
  });
  if (allowSwipe) {
    let start;
    panels.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive: true});
    panels.addEventListener('touchend', event => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < 2 * Math.abs(dy)) return;
      activate(Math.max(0, Math.min(tabs.length - 1, current + (dx < 0 ? 1 : -1))));
    }, {passive: true});
    panels.addEventListener('touchcancel', () => { start = null; });
  }
  select(0, false);
}
makeTabs(document.querySelector('.topic-list'), document.querySelector('.topic-panels'), false);
makeTabs(document.querySelector('.steps'), document.querySelector('.stages'), true);

const photoDialog = document.querySelector('#photo-dialog');
document.querySelector('#photo-open').addEventListener('click', () => photoDialog.showModal());
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
});
const header = document.querySelector('header');
function compactHeader() {
  if (window.scrollY > 100) header.classList.add('compact');
  if (window.scrollY < 30) header.classList.remove('compact');
}
window.addEventListener('scroll', compactHeader, {passive: true});
compactHeader();
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('appeared');
      reveal.unobserve(entry.target);
    });
  }, {threshold: 0.12});
  document.querySelectorAll('.plan, .examples article, .roots .editorial > div, .case > div').forEach(el => reveal.observe(el));
}
