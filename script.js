const exprEl = document.getElementById('expr');
const display = document.getElementById('display');
const memValEl = document.getElementById('memVal');
const modeToggle = document.getElementById('modeToggle');
const keys = document.querySelectorAll('.btn');

let isDeg = true;
let memory = 0;
let lastAns = 0;

function setExpr(v){ exprEl.textContent = v }
function setDisplay(v){ display.textContent = v }

function updateMemUI(){ memValEl.textContent = String(memory) }

// Pre-process expression when in DEG mode
function preprocess(expr){
  // Allow functions without parentheses, e.g. sin30 -> sin(30)
  expr = expr.replace(/\b(sin|cos|tan|asin|acos|atan|ln|log10|sqrt)\s*([+-]?\d+(?:\.\d+)?|pi|e|Ans|M)/gi, '$1($2)');
  // Allow using ^ as power
  expr = expr.replace(/\^/g, '**');
  // Replace pi and e tokens
  expr = expr.replace(/\bpi\b/g, 'PI').replace(/\be\b/g, 'E');
  // Replace Ans and M
  expr = expr.replace(/\bAns\b/g, String(lastAns));
  expr = expr.replace(/\bM\b/g, String(memory));
  // Replace factorial notation n! with factorial(n) for fallback
  expr = expr.replace(/(\d+(?:\.\d+)?)!/g, 'factorial($1)');

  if(isDeg){
    expr = expr.replace(/\bsin\(/g, 'sinDeg(')
               .replace(/\bcos\(/g, 'cosDeg(')
               .replace(/\btan\(/g, 'tanDeg(')
               .replace(/\basin\(/g, 'asinDeg(')
               .replace(/\bacos\(/g, 'acosDeg(')
               .replace(/\batan\(/g, 'atanDeg(');
  }

  return expr;
}

function degToRad(x){ return x * Math.PI / 180 }
function radToDeg(x){ return x * 180 / Math.PI }

function formatResult(value){
  if(typeof value !== 'number') return String(value);
  if(!isFinite(value)) return 'Error';
  const rounded = Math.round(value * 1e12) / 1e12;
  return String(rounded).replace(/\.0+$|(?<=\.[0-9]*?)0+$/,'');
}

function evaluateExpression(raw){
  if(!raw || raw.trim() === '') return '0';
  const expr = preprocess(raw);
  // create scope with helper functions
  const scope = {
    PI: Math.PI,
    E: Math.E,
    sinDeg: x => Math.sin(x * Math.PI / 180),
    cosDeg: x => Math.cos(x * Math.PI / 180),
    tanDeg: x => Math.tan(x * Math.PI / 180),
    asinDeg: x => Math.asin(x) * 180 / Math.PI,
    acosDeg: x => Math.acos(x) * 180 / Math.PI,
    atanDeg: x => Math.atan(x) * 180 / Math.PI,
    Ans: lastAns,
    M: memory,
    deg2rad: degToRad,
    rad2deg: radToDeg
  };
  // add common helpers so math.js can use them by name
  scope.ln = Math.log;
  scope.log10 = Math.log10 || (x => Math.log(x)/Math.LN10);
  scope.factorial = function(n){ n = Math.floor(n); if(n<0) return NaN; let r=1; for(let i=1;i<=n;i++) r*=i; return r };

  try{
    // use math.js if available, otherwise fallback to Function
    if(window.math && typeof window.math.evaluate === 'function'){
      const res = window.math.evaluate(expr, scope);
      if(typeof res === 'number' && !isFinite(res)) return 'Error';
      lastAns = (typeof res === 'number') ? res : lastAns;
      return formatResult(res);
    }else{
      // Provide helpers (ln, log10, factorial, deg2rad, rad2deg) for the fallback evaluator
      const helpers = "var ln=Math.log; var log10=Math.log10||function(x){return Math.log(x)/Math.LN10;}; var factorial=function(n){n=Math.floor(n); if(n<0) return NaN; var r=1; for(var i=1;i<=n;i++) r*=i; return r}; var deg2rad=function(x){return x*Math.PI/180}; var rad2deg=function(x){return x*180/Math.PI}; ";
      const fn = new Function(helpers + 'with(Math){return ('+expr+');}');
      const res = fn();
      lastAns = (typeof res === 'number') ? res : lastAns;
      return formatResult(res);
    }
  }catch(e){
    return 'Error';
  }
}

// Button clicks
keys.forEach(k=>k.addEventListener('click', ()=>{
  const val = k.dataset.val;
  if(k.id === 'clear'){
    setExpr(''); setDisplay('0'); return;
  }
  if(k.id === 'equals'){
    const raw = exprEl.textContent;
    const out = evaluateExpression(raw);
    setDisplay(out);
    if(out !== 'Error') lastAns = Number(out);
    return;
  }
  if(k.id === 'fact'){
    // append factorial operator for math.js
    appendToExpr('!');
    return;
  }
  // append value
  appendToExpr(val);
}));

function appendToExpr(s){
  if(!s) return;
  const cur = exprEl.textContent;
  if(!cur || cur === '0') setExpr(s);
  else setExpr(cur + s);
}

// mode toggle
modeToggle.addEventListener('click', ()=>{
  isDeg = !isDeg;
  modeToggle.textContent = isDeg ? 'DEG' : 'RAD';
});

const degRadBtn = document.getElementById('degRad');
const radDegBtn = document.getElementById('radDeg');
if(degRadBtn) degRadBtn.addEventListener('click', ()=>{
  const value = Number(display.textContent);
  if(isNaN(value)) return;
  const out = degToRad(value);
  setDisplay(out);
  setExpr(String(out));
});
if(radDegBtn) radDegBtn.addEventListener('click', ()=>{
  const value = Number(display.textContent);
  if(isNaN(value)) return;
  const out = radToDeg(value);
  setDisplay(out);
  setExpr(String(out));
});

// Keyboard support
document.addEventListener('keydown', e=>{
  if(e.key === 'Enter'){
    const out = evaluateExpression(exprEl.textContent);
    setDisplay(out);
    if(out !== 'Error') lastAns = Number(out);
  }else if(e.key === 'Backspace'){
    const s = exprEl.textContent;
    setExpr(s.length>1 ? s.slice(0,-1) : '0');
  }else if(e.ctrlKey && e.key.toLowerCase() === 'm'){
    // Ctrl+M memory store
    memory = Number(display.textContent) || 0; updateMemUI();
  }else if(/^[0-9+\-*/().^]$/.test(e.key)){
    appendToExpr(e.key);
  }
});

// backspace button handler
const backBtn = document.getElementById('backspace');
if(backBtn) backBtn.addEventListener('click', ()=>{
  const s = exprEl.textContent;
  setExpr(s.length>1 ? s.slice(0,-1) : '0');
});

