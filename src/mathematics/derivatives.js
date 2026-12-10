// Diferencias finitas para datos (t, x). Se requieren al menos dos mediciones.
export function derivativeAt(samples,index){
 if(samples.length<2)return{value:0,method:'Pendiente inicial',formula:'Δx / Δt'};
 const p=samples[index];
 if(index===0){const q=samples[1];return{value:(q.x-p.x)/(q.t-p.t),method:'Hacia adelante',formula:'(x₁ − x₀) / (t₁ − t₀)'};}
 if(index===samples.length-1){const q=samples[index-1];return{value:(p.x-q.x)/(p.t-q.t),method:'Hacia atrás',formula:'(xᵢ − xᵢ₋₁) / (tᵢ − tᵢ₋₁)'};}
 const a=samples[index-1],b=samples[index+1];return{value:(b.x-a.x)/(b.t-a.t),method:'Central',formula:'(xᵢ₊₁ − xᵢ₋₁) / (tᵢ₊₁ − tᵢ₋₁)'};
}
export function forwardDifference(f,t,h){return(f(t+h)-f(t))/h;}
export function backwardDifference(f,t,h){return(f(t)-f(t-h))/h;}
export function centralDifference(f,t,h){return(f(t+h)-f(t-h))/(2*h);}
