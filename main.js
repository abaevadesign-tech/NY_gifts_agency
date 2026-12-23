'use strict';

// Source of truth for clickable predictions. The desktop layout follows the Figma canvas (1920 px).
const predictions = [
  { title: 'Глаз', image: 'prediction-eye.webp', x: 66, y: 4070, text: 'В новом году все взгляды будут прикованы к вам. Ваши идеи окажутся в центре внимания, проекты будут обсуждать, а конкуренты — внимательно изучать. Надеемся, хотя бы не сглазят.' },
  { title: 'Звезда', image: 'prediction-star.webp', x: 1009, y: 4070, text: 'Пока одни будут искать свет в конце тоннеля, вы сами станете источником света. Вас ждут яркие идеи, громкие проекты и, возможно, несколько красивых статуэток. Давайте только обойдемся без падений.' },
  { title: 'Молния', image: 'prediction-lightning.webp', x: 66, y: 5013, text: 'В следующем году вас ждут неожиданные озарения. Гениальные идеи будут приходить посреди ночи, в душе и на самых скучных встречах. Главное — не забывайте их записывать.' },
  { title: 'Рука', image: 'prediction-hand.webp', x: 1009, y: 5013, text: 'Что бы ни происходило вокруг, вам всегда будет на кого опереться. В нужный момент появится рука помощи. Или не рука. Или не помощи. Но что-нибудь — обязательно появится.' },
  { title: 'Стрела', image: 'prediction-arrow.webp', x: 66, y: 5956, text: 'В мире, где всё постоянно меняется, ваши идеи будут попадать точно в цель. Кстати, коллеги, цели поменялись.' },
  { title: 'Замок', image: 'prediction-lock.webp', x: 1009, y: 5956, text: 'В новом году перед вами откроются двери, о существовании которых вы даже не подозревали. За ними будут новые возможности, интересные проекты – ну, или возможно, еще несколько дверей.' },
  { title: 'Коза', image: 'prediction-goat.webp', x: 66, y: 6899, text: 'Кажется, следующий год потребует немного упрямства. Не отступайте от своих самых смелых идей, даже если окружающие будут смотреть на вас как на козу. В хорошем смысле.' },
  { title: 'Рыба', image: 'prediction-fish.webp', x: 1009, y: 6899, text: 'В мутной воде перемен вы сумеете поймать свою золотую рыбку. Главное — правильно загадать желания. И не тратить все три на согласование бюджета.' },
  { title: 'Гриб', image: 'prediction-mushroom.webp', x: 66, y: 7842, text: 'В новом году ваши идеи будут расти как грибы после дождя. Некоторые окажутся совершенно безумными, другие — неожиданно гениальными. Остальные — окажутся, и уже хорошо.' },
  { title: 'Корона', image: 'prediction-crown.webp', x: 1009, y: 7842, text: 'В 2027-м вы почувствуете себя королём положения. Даже если вокруг будет полный хаос, вы сумеете сохранить лицо, достоинство и контроль над бюджетом. Ну, или хотя бы лицо.' },
];

const grid = document.getElementById('prediction-grid');
const dialog = document.getElementById('prediction-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogBody = document.getElementById('dialog-body');
const dialogImage = document.getElementById('dialog-image');
const closeButton = document.getElementById('dialog-close');
let currentIndex = -1;
let trigger = null;

for (let i = 0; i < predictions.length; i++) {
  const item = predictions[i];
  const article = document.createElement('article');
  article.className = 'prediction';
  article.style.left = `${item.x}px`;
  article.style.top = `${item.y}px`;
  article.innerHTML = `
    <button class="prediction__trigger" type="button" aria-label="Открыть предсказание «${item.title}»">
      <img class="asset prediction__image" src="./assets/${item.image}" alt="Символ ${item.title.toLowerCase()}" loading="lazy" decoding="async">
    </button>
    <h3 class="prediction__title">${item.title}</h3>
  `;
  const button = article.querySelector('button');
  button.addEventListener('click', () => openPrediction(i, button));
  grid.appendChild(article);
}

function openPrediction(index, clickedButton, shouldFocus = true) {
  currentIndex = index;
  if (clickedButton) trigger = clickedButton;
  const item = predictions[index];
  dialogTitle.textContent = item.title;
  dialogBody.textContent = item.text;
  fixRussianLineBreaks(dialogBody);
  dialogImage.src = `./assets/${item.image}`;
  dialogImage.alt = `Символ «${item.title}»`;
  dialog.setAttribute('aria-hidden', 'false');
  dialog.classList.add('is-open');
  document.body.classList.add('modal-open');
  if (shouldFocus) closeButton.focus();
}

function closePrediction() {
  if (!dialog.classList.contains('is-open')) return;
  dialog.classList.remove('is-open');
  dialog.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  if (trigger) trigger.focus();
}

closeButton.addEventListener('click', closePrediction);
dialog.querySelector('[data-close-dialog]').addEventListener('click', closePrediction);
document.getElementById('dialog-prev').addEventListener('click', () => openPrediction((currentIndex - 1 + predictions.length) % predictions.length, null, false));
document.getElementById('dialog-next').addEventListener('click', () => openPrediction((currentIndex + 1) % predictions.length, null, false));
document.addEventListener('keydown', (event) => {
  if (!dialog.classList.contains('is-open')) return;
  if (event.key === 'Escape') closePrediction();
  if (event.key === 'ArrowRight') openPrediction((currentIndex + 1) % predictions.length, null, false);
  if (event.key === 'ArrowLeft') openPrediction((currentIndex + predictions.length - 1) % predictions.length, null, false);
  if (event.key === 'Tab') {
    const controls = dialog.querySelectorAll('button');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

// Scale the entire 1920px desktop composition uniformly on narrower desktops.
// CSS zoom scales both visual dimensions and the document's scroll height.
// Below 768px, the independent mobile layout takes over.
(function setupDesktopCanvasScaling(){
  const canvas = document.querySelector('.canvas');
  if (!canvas) return;
  function applyDesktopScale(){
    const viewportWidth = document.documentElement.clientWidth;
    if (viewportWidth >= 768 && viewportWidth < 1920){
      canvas.style.zoom = String(viewportWidth / 1920);
    } else {
      canvas.style.zoom = '';
    }
  }
  applyDesktopScale();
  window.addEventListener('resize', applyDesktopScale, {passive:true});
})();


/*
 * Russian typography: keep short function words attached to the next word.
 * NBSP survives all responsive widths; unlike manual line breaks it does
 * not force a particular line layout.
 */

const russianNonBreakingWords = new Set([
  'а','без','в','во','да','для','до','за','и','из','изо','или',
  'к','ко','на','над','не','ни','но','о','об','обо','от','ото',
  'по','под','при','про','с','со','у','через','между','перед',
  'после','безо','оттого','ведь'
]);

function fixRussianLineBreaks(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest('script,style,svg,textarea,code,pre,[contenteditable="true"]')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    let text = node.nodeValue;
    text = text.replace(/(^|[\s\u00a0«„(—–])([А-Яа-яЁё]{1,7})([ \t]+)(?=[А-Яа-яЁё0-9«„])/gu,
      (match, prefix, word) => russianNonBreakingWords.has(word.toLowerCase())
        ? prefix + word + '\u00a0'
        : match
    );
    text = text.replace(/([А-Яа-яЁё]+)[ \t]+(ли|же|бы|б)(?=$|[\s.,!?;:])/giu, '$1\u00a0$2');
    text = text.replace(/(\d+(?:[.,]\d+)?(?:[–—-]\d+(?:[.,]\d+)?)?)[ \t]+(?=(?:°[CcСс]|мл\b|мин(?:\.|ут[а-я]*)?\b|сек(?:\.|унд[а-я]*)?\b|кг\b|г\b|см\b|мм\b))/giu, '$1\u00a0');
    node.nodeValue = text;
  }
}

fixRussianLineBreaks(document.body);
