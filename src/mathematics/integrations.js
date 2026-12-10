export function integrate(f,a,b,n=8,method='trapezoid'){
 n=Math.max(1,Math.floor(n));const h=(b-a)/n;let sum=0,label='';
 if(method==='rectangle'){for(let i=0;i<n;i++)sum+=f(a+(i+.5)*h)*h;label='Rectángulo (punto medio)';}
 else if(method==='trapezoid'){sum=(f(a)+f(b))/2;for(let i=1;i<n;i++)sum+=f(a+i*h);sum*=h;label='Trapecio';}
 else{if(n%2)n++;const step=(b-a)/n;sum=f(a)+f(b);for(let i=1;i<n;i++)sum+=(i%2?4:2)*f(a+i*step);sum*=step/3;label='Simpson 1/3';}
 return{value:sum,n,step:method==='simpson'?(b-a)/n:h,label};
}
