const el = (sel) => document.querySelector(sel);
const chatBox = el('#chatBox');
const userInput = el('#userInput');
const sendBtn = el('#sendBtn');
const newChatBtn = el('#newChat');
const editBtn = el('#editBtn');
const deleteBtn = el('#deleteBtn');
const regenBtn = el('#regenBtn');
const modelSelect = el('#modelSelect');
const historyList = el('#historyList');
const statusDot = el('#statusDot');
const statusText = el('#statusText');

let lastUserMessage = '';
let lastBotMessage = '';
let chatHistory = JSON.parse(localStorage.getItem('chatHistory') || '[]');

renderHistory();

function setStatus(state, text){
  statusDot.classList.remove('busy','error');
  if(state==='busy') statusDot.classList.add('busy');
  if(state==='error') statusDot.classList.add('error');
  statusText.textContent = text;
}

function autoResizeTextarea(){
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 200) + 'px';
}
userInput.addEventListener('input', autoResizeTextarea);

function createMessageEl(content, role){
  const wrap = document.createElement('div');
  wrap.className = `message ${role}`;
  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'U' : 'AI';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = content;
  wrap.appendChild(avatar);
  const body = document.createElement('div');
  body.style.flex = '1';
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = role === 'user' ? 'You' : 'Assistant';
  body.appendChild(meta);
  body.appendChild(bubble);
  wrap.appendChild(body);
  return {wrap, bubble};
}

function appendMessage(content, role){
  const {wrap} = createMessageEl(content, role);
  chatBox.appendChild(wrap);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function showTyping(){
  const {wrap, bubble} = createMessageEl('', 'bot');
  const typing = document.createElement('div');
  typing.className = 'typing';
  typing.innerHTML = '<span></span><span></span><span></span>';
  bubble.appendChild(typing);
  chatBox.appendChild(wrap);
  chatBox.scrollTop = chatBox.scrollHeight;
  return wrap;
}

function saveChat(user, bot, model){
  chatHistory.push({ user, bot, model, ts: Date.now() });
  localStorage.setItem('chatHistory', JSON.stringify(chatHistory));
  renderHistory();
}

function renderHistory(){
  historyList.innerHTML = '';
  chatHistory.slice().reverse().forEach((item) => {
    const li = document.createElement('li');
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = (item.user || '').slice(0, 40) || 'Empty prompt';
    const sub = document.createElement('div');
    sub.className = 'subtitle';
    const date = new Date(item.ts || Date.now()).toLocaleString();
    sub.textContent = `${item.model} • ${date}`;
    li.appendChild(title);
    li.appendChild(sub);
    li.onclick = () => {
      chatBox.innerHTML = '';
      appendMessage(item.user, 'user');
      appendMessage(item.bot, 'bot');
    };
    historyList.appendChild(li);
  });
}

async function sendMessage(){
  const userText = userInput.value.trim();
  if(!userText) return;
  appendMessage(userText, 'user');
  lastUserMessage = userText;
  userInput.value = '';
  autoResizeTextarea();

  setStatus('busy','Generating...');
  const typingEl = showTyping();

  const model = modelSelect.value;
  let reply = '';

  try{
    const res = await fetch('http://localhost:3000/api/chat',{
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({
        model,
        messages: [ { role:'user', content:userText } ]
      })
    });

    if(!res.ok){ throw new Error(`HTTP ${res.status}`); }
    const data = await res.json();
    reply = data.reply || 'No response';

    typingEl.remove();
    appendMessage(reply, 'bot');
    lastBotMessage = reply;
    saveChat(lastUserMessage, lastBotMessage, model);
    setStatus('','Idle');
  }catch(err){
    console.error(err);
    typingEl.remove();
    appendMessage('Error: Failed to get response.', 'bot');
    setStatus('error','Request failed');
  }
}

sendBtn.onclick = sendMessage;
userInput.addEventListener('keydown', (e)=>{
  if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); sendMessage(); }
});
newChatBtn.onclick = () => { chatBox.innerHTML=''; };
editBtn.onclick = () => { userInput.value = lastUserMessage; userInput.focus(); autoResizeTextarea(); };
deleteBtn.onclick = () => { chatBox.innerHTML=''; lastUserMessage=''; lastBotMessage=''; };
regenBtn.onclick = () => { if(lastUserMessage) sendMessage(); };

if(chatHistory.length>0){
  const last = chatHistory[chatHistory.length-1];
  appendMessage(last.user,'user');
  appendMessage(last.bot,'bot');
}
