const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storageKey = 'politics-years-practice-v2';
let papers = [];
let year = 2026;
let current = 1;
let answerVisible = false;
let state = {year:2026,papers:{}};

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === 'object') state = {year:saved.year || 2026,papers:saved.papers || {}};
  else {
    const previous = JSON.parse(localStorage.getItem('politics-2026-practice-v1'));
    if (previous) state.papers['2026'] = {attempts:previous.attempts || {},essays:previous.essays || {}};
  }
} catch {}

function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function activePaper(){return papers.find(p=>p.year===year);}
function paperState(){
  const paper=state.papers[String(year)] ||= {attempts:{},essays:{},submitted:false};
  // Earlier versions graded each answer immediately. Keep completed papers graded.
  paper.submitted ??= activePaper().questions.every(q=>typeof paper.attempts[q.number]?.correct==='boolean');
  return paper;
}
function questionNumbers(){const p=activePaper();return [...p.questions.map(q=>q.number),...p.essays.map(q=>q.number)];}
function answerKey(values){return [...values].sort().join('');}
function isCorrect(question,attempt){return answerKey(attempt.choice)===answerKey(question.answer);}
function defaultQuestion(){const p=activePaper(), attempts=paperState().attempts;return p.questions.find(q=>!attempts[q.number])?.number || p.questions[0].number;}
function navigate(number){if(!questionNumbers().includes(number))return;current=number;answerVisible=false;render();$('question-card').scrollIntoView({behavior:'smooth',block:'start'});}
function goNext(){const numbers=questionNumbers();navigate(numbers[numbers.indexOf(current)+1]);}
function changeYear(next){if(next===year)return;year=next;state.year=next;current=defaultQuestion();answerVisible=false;save();render();$('practice').scrollIntoView({behavior:'smooth',block:'start'});}

function renderYears(){
  $('year-options').innerHTML=[...papers].reverse().map(p=>`<button type="button" data-year="${p.year}" class="${p.year===year?'active':''}" ${p.year===year?'aria-current="true"':''}>${p.year}</button>`).join('');
  document.querySelectorAll('[data-year]').forEach(button=>button.addEventListener('click',()=>changeYear(Number(button.dataset.year))));
}
function renderStats(){
  const p=activePaper(),{attempts,submitted}=paperState();
  const done=p.questions.filter(q=>attempts[q.number]);
  const right=submitted?done.filter(q=>isCorrect(q,attempts[q.number])):[];
  const correct=right.length;
  const points=q=>q.type==='单选'?1:2;
  const score=right.reduce((sum,q)=>sum+points(q),0);
  const availableScore=p.questions.reduce((sum,q)=>sum+points(q),0);
  const maxScore=50;
  const missingPoints=maxScore-availableScore;
  const accuracy=done.length?Math.round(correct/done.length*100):0;
  const remaining=p.questions.length-done.length;
  $('sidebar-year').textContent=year;
  $('toolbar-year').textContent=year;
  $('progress-fraction').textContent=`${done.length} / ${p.questions.length}`;
  $('progress-bar').style.width=`${done.length/p.questions.length*100}%`;
  $('correct-count').textContent=submitted?correct:'—';
  $('wrong-count').textContent=submitted?done.length-correct:'—';
  $('left-count').textContent=remaining;
  $('accuracy-rate').textContent=submitted?`${accuracy}%`:'—';
  $('score-label').textContent=missingPoints?'已核算客观题':'客观题得分';
  $('live-score').textContent=submitted?score:'—';
  $('max-score').textContent=maxScore;
  $('score-rule').textContent=`正式试卷满分 100 分：单选 16 分、多选 34 分、分析题 50 分。多选须全部选对；分析题需人工评阅。${missingPoints?`原 PDF 缺题 ${missingPoints} 分，暂无法核算。`:''}`;
  $('score-summary').hidden=!submitted;
  $('summary-heading').textContent='本年客观题判分结果';
  $('final-score').textContent=missingPoints?`已核算 ${score} 分`:`${score} / ${maxScore} 分`;
  $('final-detail').textContent=missingPoints?`缺失 ${missingPoints} 分未核算，客观题实际得分为 ${score}—${score+missingPoints} 分（满分 50 分）`:`答对 ${correct} / ${p.questions.length} 题 · 正确率 ${accuracy}% · 分析题另有 50 分需人工评阅`;
  $('missing-note').hidden=p.missing.length===0;
  $('missing-note').textContent=p.missing.length?`原 PDF 未收录第 ${p.missing.join('、')} 题，已按原文件保留题号。`:'';
  $('submission-row').hidden=submitted;
  $('submit-paper').disabled=remaining>0;
  $('submission-status').textContent=remaining?`还剩 ${remaining} 道客观题，答完即可交卷。`:'客观题已答完，可以交卷。';
}
function renderNav(){
  const p=activePaper(),{attempts,submitted}=paperState();
  for (const [id,type,countId] of [['single-nav','单选','single-count'],['multi-nav','多选','multi-count']]){
    const questions=p.questions.filter(q=>q.type===type);
    $(countId).textContent=`${questions.length} 题`;
    $(id).innerHTML=questions.map(q=>{
      const n=q.number,attempt=attempts[n];
      const status=attempt?(submitted?(isCorrect(q,attempt)?'correct':'wrong'):'answered'):'';
      const label={correct:'已答对',wrong:'待巩固',answered:'已作答'}[status]||'未作答';
      const cls=[n===current?'active':'',status].join(' ');
      return `<button type="button" class="${cls}" data-go="${n}" aria-label="${year} 年第 ${n} 题，${label}" ${n===current?'aria-current="true"':''}>${String(n).padStart(2,'0')}</button>`;
    }).join('');
  }
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(Number(b.dataset.go))));
}
function renderObjective(){
  const p=activePaper(),q=p.questions.find(item=>item.number===current);
  const {attempts,submitted}=paperState(),attempt=attempts[current],chosen=attempt?.choice||'';
  const showAnswer=submitted||answerVisible;
  const correct=submitted&&isCorrect(q,attempt);
  $('section-name').textContent=q.type==='单选'?'单选题':'多选题';
  const options=Object.entries(q.options).map(([letter,copy])=>{
    const selected=chosen.includes(letter),right=showAnswer&&q.answer.includes(letter),wrong=submitted&&selected&&!right;
    return `<button type="button" class="${['option',selected?'selected':'',right?'answer-right':'',wrong?'answer-wrong':''].join(' ')}" data-option="${letter}" aria-pressed="${selected}" ${submitted?'disabled':''}><span class="option-letter">${letter}</span><span class="option-copy">${escapeHTML(copy)}</span></button>`;
  }).join('');
  const result=`<div id="question-answer" class="result ${submitted?(correct?'correct':'wrong'):'preview'}"${showAnswer?'':' hidden'}>${showAnswer?`${submitted?`<div class="result-title">${correct?'答对了':'答错了'}</div>`:''}<div class="answer-text">${submitted?`你的答案：${escapeHTML(chosen)}　·　`:''}正确答案：${escapeHTML(q.answer)}</div><div class="explanation"><strong>答案解析</strong><br>${escapeHTML(q.explanation)}</div>`:''}</div>`;
  const action=submitted?'<button type="button" class="retry" id="retry-question">重做本题</button>':`<button type="button" class="retry" id="toggle-answer" aria-expanded="${answerVisible}" aria-controls="question-answer">${answerVisible?'收起本题答案':'查看本题答案'}</button>`;
  const position=p.questions.findIndex(item=>item.number===current)+1;
  const hint=submitted?'已交卷，可通过题目导航查看每题结果。':q.type==='多选'?'选择所有你认为正确的选项，作答会自动保存。':'选择一个选项，作答会自动保存。';
  $('question-card').innerHTML=`<div class="question-meta"><span class="question-tag ${q.type==='多选'?'multi':''}">${q.type}</span><span class="year-pill">${year} 年</span><span>${escapeHTML(q.subject)}</span><span>·</span><span>${escapeHTML(q.topic)}</span><span class="question-count">${String(position).padStart(2,'0')} / ${p.questions.length}</span></div><h2>第 ${q.number} 题</h2><p class="question-stem">${escapeHTML(q.stem)}</p><p class="selection-hint">${hint}</p><div class="options">${options}</div><div class="action-row">${action}</div>${result}`;
  document.querySelectorAll('[data-option]').forEach(button=>button.addEventListener('click',()=>choose(button.dataset.option)));
  $('toggle-answer')?.addEventListener('click',()=>{
    answerVisible=!answerVisible;
    renderObjective();
    $('toggle-answer').focus({preventScroll:true});
  });
  $('retry-question')?.addEventListener('click',()=>{
    const paper=paperState();
    delete paper.attempts[current];
    paper.submitted=false;
    answerVisible=false;
    save();
    render();
  });
}
function choose(letter){
  const q=activePaper().questions.find(item=>item.number===current);
  const {attempts,submitted}=paperState();
  if(submitted)return;
  const previous=attempts[current]?.choice||'';
  const choice=q.type==='单选'?letter:previous.includes(letter)?previous.replace(letter,''):answerKey(previous+letter);
  if(choice)attempts[current]={choice};
  else delete attempts[current];
  save();
  renderStats();
  renderNav();
  renderObjective();
  document.querySelector(`[data-option="${letter}"]`).focus({preventScroll:true});
}
function submitPaper(){
  const paper=paperState();
  if(paper.submitted||activePaper().questions.some(q=>!paper.attempts[q.number]))return;
  paper.submitted=true;
  answerVisible=false;
  save();
  // Keep any in-progress essay text on screen while showing the objective score.
  renderStats();
  renderNav();
  if(activePaper().questions.some(q=>q.number===current))renderObjective();
  $('score-summary').scrollIntoView({behavior:'smooth',block:'start'});
}
// The supplied PDFs mix the material excerpt and the numbered prompts in one field.
function splitEssayContent(value){
  const text=String(value??'').trim().replace(/^结合材料(?:回答|分析)问题\s*[:：]\s*/,'');
  const first=text.search(/[（(]\s*1\s*[）)]/);
  if(first<0)return {material:'',prompts:text};
  const material=text.slice(0,first).trim().replace(/^(?:材料概述|材料节选)\s*[:：]\s*/,'');
  const prompts=text.slice(first).replace(/\s*([（(]\s*[1-9]\s*[）)])/g,'\n$1').trim();
  return {material,prompts};
}
function essaySource(paperYear,number){
  if(paperYear===2015)return 'https://bu.cnies.org/posts/graduate-entrance/politics/real/2015-politics/#:~:text='+encodeURIComponent('题目 '+number+'（材料分析题）');
  return 'https://www.guojiya.cn/exam/neem_politics_'+paperYear+'#:~:text='+encodeURIComponent('第 '+number+' 题 · 材料分析');
}
function renderEssay(){
  const q=activePaper().essays.find(item=>item.number===current);
  $('section-name').textContent='分析题';
  const {material,prompts}=splitEssayContent(q.content);
  const materialBlock=material
    ? `<div class="analysis-prompt essay-content">${escapeHTML(material)}</div>`
    : '<p>题库未收录本题材料，请打开原题查看。</p>';
  const source=essaySource(year,current);
  $('question-card').innerHTML=`<div class="question-meta"><span class="question-tag multi">分析题</span><span class="year-pill">${year} 年</span><span>${escapeHTML(q.subject)}</span><span>·</span><span>${escapeHTML(q.topic)}</span><span class="question-count">${current} / 38</span></div><h2>第 ${current} 题</h2><section aria-labelledby="essay-material-title"><h3 id="essay-material-title">材料（节选或概述）</h3>${materialBlock}<p class="selection-hint"><a href="${escapeHTML(source)}" target="_blank" rel="noopener noreferrer">查看原题材料 ↗</a>（外部页面，可能包含参考答案）</p></section><section aria-labelledby="essay-prompts-title"><h3 id="essay-prompts-title">小问</h3><div class="essay-content">${escapeHTML(prompts)}</div></section><p class="selection-hint" style="margin:23px 0 9px">我的作答</p><textarea id="essay-answer" class="analysis-text" placeholder="在这里写下你的思路或答案……">${escapeHTML(paperState().essays[current]||'')}</textarea><div class="action-row"><button type="button" class="submit" id="save-essay">保存作答</button><span id="save-status" class="save-status"></span></div>`;
  $('save-essay').addEventListener('click',()=>{paperState().essays[current]=$('essay-answer').value;save();$('save-status').textContent='已保存在本机浏览器';});
}
function render(){
  if(!papers.length)return;
  renderYears();renderStats();renderNav();
  if(activePaper().questions.some(q=>q.number===current))renderObjective();else renderEssay();
  const numbers=questionNumbers(),index=numbers.indexOf(current);
  $('prev-button').disabled=index<=0;$('next-button').disabled=index>=numbers.length-1;
  $('page-indicator').textContent=`${String(index+1).padStart(2,'0')} / ${numbers.length}`;
}

$('start-button').addEventListener('click',()=>$('practice').scrollIntoView({behavior:'smooth'}));
$('analysis-link').addEventListener('click',()=>navigate(34));
$('prev-button').addEventListener('click',()=>{const ns=questionNumbers();navigate(ns[ns.indexOf(current)-1]);});
$('next-button').addEventListener('click',goNext);
$('submit-paper').addEventListener('click',submitPaper);
$('reset-button').addEventListener('click',()=>{if(confirm(`确定清空 ${year} 年试卷的答题进度和分析题作答吗？`)){state.papers[String(year)]={attempts:{},essays:{},submitted:false};answerVisible=false;save();render();}});

fetch('papers.json').then(response=>{if(!response.ok)throw Error('试卷文件加载失败');return response.json()}).then(data=>{
  if(!Array.isArray(data)||data.length!==12)throw Error('试卷数量不完整');
  papers=data;year=papers.some(p=>p.year===state.year)?state.year:2026;current=defaultQuestion();render();
}).catch(error=>{$('question-card').innerHTML=`<div class="error-message">试卷暂时无法加载，请刷新页面重试。<br>${escapeHTML(error.message)}</div>`;});
