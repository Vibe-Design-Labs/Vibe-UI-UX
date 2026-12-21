import {locale} from './i18n.js';
import {effects, normalize, decodePreset, encodePreset, maxPlanBytes} from './composer-plan.js';

const words = {
  back:['单效果工作台','Single effect studio','単体エフェクト','단일 효과','Einzeleffekte'],
  title:['组合工作台','Effect Composer','エフェクト合成','효과 조합','Effektstudio'],
  intro:['在同一张卡片上叠加效果，拖动参数即时查看变化。','Layer effects on one card and adjust them live.','同じカードに効果を重ね、その場で調整できます。','한 카드에 효과를 겹치고 실시간으로 조절하세요.','Effekte auf einer Karte kombinieren und direkt anpassen.'],
  compare:['并排对比','Compare side by side','並べて比較','나란히 비교','Nebeneinander vergleichen'],
  before:['组合前','Before','適用前','적용 전','Vorher'],
  after:['组合后','After','適用後','적용 후','Nachher'],
  preview:['实时预览','Live preview','ライブプレビュー','실시간 미리보기','Live-Vorschau'],
  size:['预览尺寸','Preview size','プレビューサイズ','미리보기 크기','Vorschaugröße'],
  desktop:['桌面','Desktop','デスクトップ','데스크톱','Desktop'],
  mobile:['手机','Phone','スマートフォン','휴대전화','Smartphone'],
  reset:['复位','Reset preview','プレビューを戻す','미리보기 초기화','Vorschau zurücksetzen'],
  effects:['效果与参数','Effects and settings','効果と設定','효과 및 설정','Effekte und Einstellungen'],
  plans:['本地方案','Local presets','ローカルプリセット','로컬 프리셋','Lokale Vorlagen'],
  importPlan:['导入方案','Import preset','プリセットを読み込む','프리셋 가져오기','Vorlage importieren'],
  exportPlan:['导出当前方案','Export current preset','現在のプリセットを書き出す','현재 프리셋 내보내기','Aktuelle Vorlage exportieren'],
  imported:['已导入并保存到此浏览器。','Imported and saved in this browser.','読み込み、このブラウザーに保存しました。','가져와서 이 브라우저에 저장했습니다.','Importiert und in diesem Browser gespeichert.'],
  invalidFile:['无法读取此方案文件。请选择有效的 IntentKit JSON 方案。','Choose a valid IntentKit preset JSON file.','有効な IntentKit の JSON プリセットを選択してください。','유효한 IntentKit JSON 프리셋을 선택하세요.','Wähle eine gültige IntentKit-Vorlage im JSON-Format.'],
  replace:['已存在同名方案。要替换吗？','Replace the preset with the same name?','同じ名前のプリセットを置き換えますか？','이름이 같은 프리셋을 바꿀까요?','Gleichnamige Vorlage ersetzen?'],
  name:['方案名称','Preset name','プリセット名','프리셋 이름','Vorlagenname'],
  save:['保存','Save','保存','저장','Speichern'],
  load:['打开','Open','開く','열기','Öffnen'],
  saved:['已保存到此浏览器。','Saved in this browser.','このブラウザーに保存しました。','이 브라우저에 저장했습니다.','In diesem Browser gespeichert.'],
  loaded:['已打开方案。','Preset opened.','プリセットを開きました。','프리셋을 열었습니다.','Vorlage geöffnet.'],
  empty:['暂无已保存方案','No saved presets','保存済みプリセットなし','저장된 프리셋 없음','Keine gespeicherten Vorlagen'],
  error:['无法访问浏览器存储。','Browser storage is unavailable.','ブラウザーの保存領域を利用できません。','브라우저 저장소를 사용할 수 없습니다.','Browserspeicher nicht verfügbar.'],
  missingName:['请输入方案名称。','Enter a preset name.','名前を入力してください。','프리셋 이름을 입력하세요.','Vorlagennamen eingeben.'],
  storage:['方案保存在当前浏览器，同名保存会更新已有方案。无需登录或 API。','Presets stay in this browser. Saving the same name updates it. No login or API needed.','プリセットはこのブラウザーに保存され、同じ名前で上書きできます。ログインや API は不要です。','프리셋은 현재 브라우저에 저장되며 같은 이름으로 덮어쓸 수 있습니다. 로그인이나 API는 필요 없습니다.','Vorlagen bleiben in diesem Browser und werden bei gleichem Namen aktualisiert. Kein Login oder API-Zugriff nötig.'],
  sample:['山野手记','Mountain Notes','山の手記','산길 노트','Bergnotizen'],
  sampleBody:['走进山间，看看光线如何改变色彩。','Follow the trail and see how light changes the colors.','山を歩き、光が色を変える様子を見てみましょう。','산길을 걸으며 빛이 색을 바꾸는 모습을 보세요.','Folge dem Pfad und sieh, wie Licht die Farben verändert.'],
  details:['路线详情','Trail details','ルートの詳細','경로 상세','Wegbeschreibung'],
  detailsBody:['沿山脊往西走，日落前抵达观景台。','Follow the ridge west to reach the lookout before sunset.','尾根を西に進み、日没前に展望台に着きます。','능선을 따라 서쪽으로 걸어 해 지기 전에 전망대에 도착하세요.','Folge dem Grat nach Westen bis zum Aussichtspunkt.'],
  hint:['悬停、聚焦或轻触卡片体验效果，点按钮查看背面。','Hover, focus, or tap the card. Use the button to see the back.','カードにカーソルを合わせるか、フォーカス、タップします。ボタンで裏面を表示できます。','카드에 마우스를 올리거나 포커스 또는 탭하세요. 버튼으로 뒷면을 볼 수 있습니다.','Karte berühren, fokussieren oder mit der Maus darüberfahren. Die Taste zeigt die Rückseite.'],
  flip:['查看背面','Show back','裏面を見る','뒷면 보기','Rückseite zeigen'],
  demo:['试试按钮','Try button','ボタンを試す','버튼 체험','Taste ausprobieren'],
  front:['返回正面','Show front','表面に戻る','앞면 보기','Vorderseite zeigen'],
  lift:['悬停上浮','Hover lift','ホバーで浮上','호버 시 띄우기','Anheben bei Hover'],
  image:['图片显色','Color reveal','画像の彩度変化','이미지 채도 변화','Bildfarben einblenden'],
  pattern:['文字底纹','Text pattern','文字パターン','텍스트 패턴','Textmuster'],
  turn:['点击翻面','Flip on click','クリックで反転','클릭으로 뒤집기','Per Klick wenden'],
  card:['卡片','Card','カード','카드','Karte'],
  picture:['图片','Image','画像','이미지','Bild'],
  button:['按钮','Button','ボタン','버튼','Taste'],
  background:['背景','Background','背景','배경','Hintergrund'],
  target:['作用位置','Target','対象','적용 위치','Ziel'],
  duration:['时长','Duration','時間','시간','Dauer'],
  distance:['上浮距离','Lift distance','浮上距離','이동 거리','Hub'],
  saturation:['初始饱和度','Initial saturation','初期彩度','초기 채도','Anfangssättigung'],
  shadow:['阴影扩散','Shadow blur','影のぼかし','그림자 흐림','Schattenunschärfe'],
  color:['阴影颜色','Shadow color','影の色','그림자 색','Schattenfarbe']
};
const language = Math.max(0, ['zh-CN','en','ja','ko','de'].indexOf(locale));
const t = key => words[key][language];
document.documentElement.lang = locale;
document.title = t('title') + ' · IntentKit';
for (const element of document.querySelectorAll('[data-word]')) element.textContent = t(element.dataset.word);

const storageKey = 'intentkit-composer-presets-v1';
const byId = id => document.getElementById(id);
const stage = byId('stage');
const card = byId('sample');
const flip = byId('flip');
const status = byId('status');
const saved = byId('saved');
const name = byId('name');

function readPresets() {
  const entries = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(entries)) throw new Error('Invalid presets');
  return entries.filter(entry => typeof entry?.name === 'string' && entry.name.length <= 60 && entry.plan);
}

const embedded = globalThis.intentKitPreview;
if (embedded) document.body.classList.add('compose-embedded');
let plan = normalize(embedded?.plan);
let flipped = false;

function draw() {
  const {pattern,lift,image,turn} = plan.effects;
  stage.dataset.size = plan.size;
  byId('baseline-stage').dataset.size = plan.size;
  stage.toggleAttribute('data-pattern',pattern.enabled);
  stage.dataset.lift = lift.enabled ? lift.target : '';
  stage.dataset.image = image.enabled ? image.target : '';
  const css = {
    '--pattern-shadow':pattern.shadow+'px', '--pattern-color':pattern.color,
    '--lift-time':lift.duration+'ms', '--lift':lift.distance+'px',
    '--image-time':image.duration+'ms', '--rest-saturation':image.enabled ? image.saturation : 1,
    '--flip-time':turn.duration+'ms'
  };
  for (const [key,value] of Object.entries(css)) stage.style.setProperty(key,value);
  if (!turn.enabled) flipped = false;
  stage.toggleAttribute('data-flipped',flipped);
  flip.hidden = !turn.enabled && !(lift.enabled && lift.target === 'button');
  const baselineButton = byId('baseline').querySelector('button');
  baselineButton.hidden = flip.hidden;
  baselineButton.textContent = t(turn.enabled ? 'flip' : 'demo');
  flip.textContent = t(turn.enabled ? (flipped ? 'front' : 'flip') : 'demo');
  if (turn.enabled) {
    flip.setAttribute('aria-controls','reverse');
    flip.setAttribute('aria-expanded',String(flipped));
    flip.removeAttribute('aria-pressed');
  } else {
    flip.removeAttribute('aria-controls');
    flip.removeAttribute('aria-expanded');
    flip.setAttribute('aria-pressed',String(flip.hasAttribute('data-pressed')));
  }
  byId('front').setAttribute('aria-hidden',String(flipped));
  byId('reverse').setAttribute('aria-hidden',String(!flipped));
  card.tabIndex = lift.enabled || image.enabled ? 0 : -1;
}

function control(label, input, className = '') {
  const element = document.createElement('label');
  element.className = className;
  const caption = document.createElement('span');
  caption.textContent = label;
  element.append(caption,input);
  return element;
}
function renderControls() {
  byId('size').value = plan.size;
  const container = byId('effects');
  container.replaceChildren();
  for (const [id, config] of Object.entries(effects)) {
    const settings = plan.effects[id];
    const row = document.createElement('div');
    row.className = 'compose-effect';
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.checked = settings.enabled;
    const heading = control(t(id),toggle);
    heading.prepend(toggle);
    const params = document.createElement('div');
    params.hidden = !settings.enabled;
    toggle.addEventListener('change',() => {
      settings.enabled = toggle.checked;
      params.hidden = !toggle.checked;
      draw();
    });
    const target = document.createElement('select');
    target.replaceChildren(...config.targets.map(key => new Option(t(key),key)));
    target.value = settings.target;
    target.disabled = config.targets.length === 1;
    target.addEventListener('change',() => {settings.target = target.value; draw();});
    params.append(control(t('target'),target));
    for (const [key,rule] of Object.entries(config.params)) {
      const input = document.createElement('input');
      const output = document.createElement('output');
      let unit = '';
      if (typeof rule === 'string') {
        input.type = 'color';
      } else {
        input.type = 'range';
        const [min,max,step,,suffix] = rule;
        Object.assign(input,{min,max,step});
        unit = suffix;
      }
      input.value = settings[key];
      const label = control(t(key),input,'compose-param');
      output.textContent = settings[key]+unit;
      label.insertBefore(output,input);
      input.setAttribute('aria-label',t(id)+' · '+t(key));
      input.addEventListener('input',() => {
        settings[key] = input.type === 'range' ? input.valueAsNumber : input.value;
        output.textContent = settings[key]+unit;
        draw();
      });
      params.append(label);
    }
    row.append(heading,params);
    container.append(row);
  }
  draw();
}

function refreshPresets(entries, selected = '') {
  saved.replaceChildren(...entries.map(entry => new Option(entry.name,entry.name)));
  if (!entries.length) saved.append(new Option(t('empty'),''));
  if (selected) saved.value = selected;
  saved.disabled = byId('load').disabled = entries.length === 0;
}
function storePreset(entry, entries) {
  const next = [entry,...entries.filter(item => item.name !== entry.name)];
  localStorage.setItem(storageKey,JSON.stringify(next));
  refreshPresets(next,entry.name);
}

function openPreset(entry) {
  plan = normalize(entry.plan);
  flipped = false;
  flip.removeAttribute('data-pressed');
  card.removeAttribute('data-touch');
  name.value = entry.name;
  renderControls();
}

if (!embedded) {
  const nativeSave = globalThis.webkit?.messageHandlers?.saveIntentKitPreset;
  if (nativeSave) {
    document.body.classList.add('compose-native-editor');
    byId('save').querySelector('button').textContent =
      ['保存到工作台','Save to workbench','ワークスペースに保存','작업대에 저장','Im Arbeitsbereich speichern'][language];
  }
  try {
    refreshPresets(readPresets());
  } catch {
    refreshPresets([]);
    status.textContent = t('error');
  }

  const currentName = () => {
    const title = name.value.trim();
    if (!title) {
      status.textContent = t('missingName');
      name.focus();
    }
    return title;
  };

  byId('save').addEventListener('submit',event => {
    event.preventDefault();
    const title = currentName();
    if (!title) return;
    if (nativeSave) {
      nativeSave.postMessage(JSON.stringify(encodePreset(title,plan)));
      return;
    }
    try {
      storePreset({name:title,plan:normalize(plan)},readPresets());
      name.value = title;
      status.textContent = t('saved');
    } catch {
      status.textContent = t('error');
    }
  });
  byId('load').addEventListener('click',() => {
    try {
      const entry = readPresets().find(item => item.name === saved.value);
      if (!entry) return;
      openPreset(entry);
      status.textContent = t('loaded');
    } catch {
      status.textContent = t('error');
    }
  });

  const picker = byId('preset-file');
  byId('import-plan').addEventListener('click',() => picker.click());
  picker.addEventListener('change',async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    let entry;
    try {
      if (file.size > maxPlanBytes) throw new Error('Preset too large');
      entry = decodePreset(JSON.parse(await file.text()));
    } catch {
      status.textContent = t('invalidFile');
      return;
    }
    try {
      const entries = readPresets();
      if (entries.some(item => item.name === entry.name) && !window.confirm(t('replace'))) return;
      storePreset(entry,entries);
      openPreset(entry);
      status.textContent = t('imported');
    } catch {
      status.textContent = t('error');
    }
  });
  byId('export-plan').addEventListener('click',() => {
    const title = currentName();
    if (!title) return;
    const file = encodePreset(title,plan);
    const url = URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_')+'.intentkit.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  });
}

const compare = byId('compare');
function setComparing(comparing) {
  compare.setAttribute('aria-pressed',String(comparing));
  byId('preview-pair').classList.toggle('is-comparing',comparing);
  byId('baseline').hidden = !comparing;
  byId('after-label').hidden = !comparing;
}

function resetPreview() {
  flipped = false;
  flip.removeAttribute('data-pressed');
  card.removeAttribute('data-touch');
  draw();
}
compare.addEventListener('click',() => setComparing(compare.getAttribute('aria-pressed') !== 'true'));
byId('size').addEventListener('change',event => {plan.size = event.target.value; draw();});
byId('reset-preview').addEventListener('click',resetPreview);
flip.addEventListener('click',() => {
  if (plan.effects.turn.enabled) flipped = !flipped;
  else flip.toggleAttribute('data-pressed');
  draw();
});
card.addEventListener('pointerup',event => {
  if (event.pointerType === 'touch' && !event.target.closest('button')) card.toggleAttribute('data-touch');
});
const background = stage.querySelector('.compose-pattern');
for (let i=0;i<48;i++) {
  const tile = document.createElement('span');
  tile.textContent = 'IDEA';
  background.append(tile);
}
renderControls();
if (embedded) globalThis.intentKitPreviewControls = {setComparing, reset:resetPreview};
