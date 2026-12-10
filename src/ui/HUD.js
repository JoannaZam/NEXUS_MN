let toastTimer;
export function showToast(message){const el=document.querySelector('#toast');if(!el)return;el.textContent=message;el.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hidden'),2400);}
