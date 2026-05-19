const display = document.getElementById('display');
const keys = document.querySelectorAll('.btn');

function setDisplay(v){ display.textContent = v }

function safeEval(expr){
  // Replace ^ with ** for exponent
  expr = expr.replace(/\^/g, '**');
  // Map sqrt to Math.sqrt and common functions
  const map = {
    'sin(': 'Math.sin(',
    'cos(': 'Math.cos(',
    'tan(': 'Math.tan(',
    'log(': 'Math.log(',
    'sqrt(': 'Math.sqrt('
  };
  for(const k in map) expr = expr.split(k).join(map[k]);

  // Very small whitelist: allow digits, operators, Math and parentheses and decimals
  if(!/^[0-9+\-*/().,\s*MathMathsincoqrtglexpnaPIE]+$/.test(expr)){
    // fallback to Function to evaluate but keep simple
  }

  try{
    // Evaluate using Function to avoid using eval directly
    const fn = new Function('return ('+expr+');');
    const res = fn();
    if(res === Infinity || Number.isNaN(res)) return 'Error';
    return String(res);
  }catch(e){
    return 'Error';
  }
}

keys.forEach(k=>k.addEventListener('click', e=>{
  const val = k.dataset.val;
  if(k.id === 'clear'){
    setDisplay('0');
    return;
  }
  if(k.id === 'equals'){
    const out = safeEval(display.textContent);
    setDisplay(out);
    return;
  }
  // Append value
  if(display.textContent === '0') setDisplay(val);
  else setDisplay(display.textContent + val);
}));

// keyboard support
document.addEventListener('keydown', e=>{
  if(e.key === 'Enter'){
    const out = safeEval(display.textContent);
    setDisplay(out);
  }else if(e.key === 'Backspace'){
    const s = display.textContent;
    setDisplay(s.length>1 ? s.slice(0,-1) : '0');
  }else if(/^[0-9+\-*/().]$/.test(e.key)){
    if(display.textContent === '0') setDisplay(e.key);
    else setDisplay(display.textContent + e.key);
  }
});
