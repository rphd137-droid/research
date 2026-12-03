/* StatLab numerical core, part 2: optimisation, Dunnett, Kolmogorov, linear algebra helpers */
(function(G){
const M=G.SLM;
M.zeros=(r,c)=>Array.from({length:r},()=>new Array(c).fill(0));
M.eye=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));
M.add=(A,B)=>A.map((r,i)=>r.map((v,j)=>v+B[i][j]));
M.sub=(A,B)=>A.map((r,i)=>r.map((v,j)=>v-B[i][j]));
M.scale=(A,s)=>A.map(r=>r.map(v=>v*s));
M.tr=A=>{let s=0;for(let i=0;i<A.length;i++)s+=A[i][i];return s};
M.dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
M.mv=(A,v)=>A.map(r=>M.dot(r,v));
M.chol=function(A){const n=A.length,L=M.zeros(n,n);for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=A[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];if(i===j){if(s<=0)return null;L[i][i]=Math.sqrt(s)}else L[i][j]=s/L[j][j]}return L};
M.cov=function(X){const n=X.length,p=X[0].length,m=new Array(p).fill(0);X.forEach(r=>r.forEach((v,j)=>m[j]+=v/n));const S=M.zeros(p,p);for(const r of X){for(let i=0;i<p;i++){const a=r[i]-m[i];for(let j=i;j<p;j++)S[i][j]+=a*(r[j]-m[j])}}for(let i=0;i<p;i++)for(let j=i;j<p;j++){S[i][j]/=n-1;S[j][i]=S[i][j]}return{S,m}};
M.cor=S=>S.map((r,i)=>r.map((v,j)=>v/Math.sqrt(S[i][i]*S[j][j])));
/* BFGS minimiser with analytic or numeric gradient */
M.bfgs=function(f,x0,grad,opt={}){const n=x0.length,maxIt=opt.maxIt||500,tol=opt.tol||1e-9;const g=grad||(x=>{const h=1e-6,gr=new Array(n);for(let i=0;i<n;i++){const a=x.slice(),b=x.slice();a[i]+=h;b[i]-=h;gr[i]=(f(a)-f(b))/(2*h)}return gr});let x=x0.slice(),fx=f(x),gx=g(x),H=M.eye(n),it=0;for(;it<maxIt;it++){const d=M.mv(H,gx).map(v=>-v);let slope=M.dot(d,gx);if(!(slope<0)){H=M.eye(n);for(let i=0;i<n;i++)d[i]=-gx[i];slope=M.dot(d,gx)}let t=1,xn,fn;for(let k=0;k<60;k++){xn=x.map((v,i)=>v+t*d[i]);fn=f(xn);if(isFinite(fn)&&fn<=fx+1e-4*t*slope)break;t*=0.5}if(!isFinite(fn)||fn>fx){break}const gn=g(xn),s=xn.map((v,i)=>v-x[i]),y=gn.map((v,i)=>v-gx[i]),sy=M.dot(s,y);if(sy>1e-12){const Hy=M.mv(H,y),yHy=M.dot(y,Hy);for(let i=0;i<n;i++)for(let j=0;j<n;j++)H[i][j]+=((sy+yHy)*s[i]*s[j])/(sy*sy)-(Hy[i]*s[j]+s[i]*Hy[j])/sy}const df=fx-fn;x=xn;fx=fn;gx=gn;if(Math.max(...gx.map(Math.abs))<tol||df<1e-14*Math.max(1,Math.abs(fx)))break}return{x,f:fx,g:gx,iter:it,converged:Math.max(...gx.map(Math.abs))<1e-4}};
/* Kolmogorov distribution: P(sqrt(n) D > x), asymptotic */
M.kolmogorovQ=x=>{if(x<=0)return 1;if(x<0.27)return 1;let s=0;for(let k=1;k<=100;k++){const t=2*Math.pow(-1,k-1)*Math.exp(-2*k*k*x*x);s+=t;if(Math.abs(t)<1e-12)break}return Math.min(1,Math.max(0,s))};
/* Dunnett: P(max_i |T_i| < c) for many-to-one comparisons, T_i correlated via lambda_i (product structure), df */
M.dunnettP=function(c,lam,df){const nz=161,zl=-8.5,zh=8.5,hz=(zh-zl)/(nz-1);const inner=s=>{let tot=0;for(let a=0;a<nz;a++){const z=zl+a*hz;let pr=1;for(const l of lam){const d=Math.sqrt(1-l*l);pr*=M.pnorm((l*z+c*s)/d)-M.pnorm((l*z-c*s)/d);if(pr<1e-300)break}const w=(a===0||a===nz-1)?1:(a%2?4:2);tot+=w*pr*M.dnorm(z)}return tot*hz/3};if(!isFinite(df)||df>2000)return inner(1);const ns=121,lgc=(df/2)*Math.log(df)-M.lgam(df/2)-(df/2-1)*Math.LN2;const sd=1/Math.sqrt(2*df),sl=Math.max(1e-6,1-9*sd),sh=1+10*sd,hs=(sh-sl)/(ns-1);let tot=0;for(let b=0;b<ns;b++){const s=sl+b*hs,ld=lgc+(df-1)*Math.log(s)-df*s*s/2,w=(b===0||b===ns-1)?1:(b%2?4:2);tot+=w*Math.exp(ld)*inner(s)}return tot*hs/3};
M.dunnettCrit=function(alpha,lam,df){let lo=0,hi=10;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(M.dunnettP(m,lam,df)<1-alpha)lo=m;else hi=m}return(lo+hi)/2};
/* binomial helpers */
M.lchoose=(n,k)=>M.lgam(n+1)-M.lgam(k+1)-M.lgam(n-k+1);
M.pbinom=(k,n,p)=>{let s=0;for(let i=0;i<=k;i++)s+=Math.exp(M.lchoose(n,i)+i*Math.log(p)+(n-i)*Math.log(1-p));return Math.min(1,s)};
M.qbeta=(q,a,b)=>{let lo=0,hi=1;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(M.ibeta(m,a,b)<q)lo=m;else hi=m}return(lo+hi)/2};
/* symmetric matrix inverse square root via eigen */
M.symPow=(S,pw)=>{const E=M.eigSym(S),n=S.length,R=M.zeros(n,n);for(let i=0;i<n;i++)for(let j=0;j<n;j++){let s=0;for(let k=0;k<n;k++)s+=E.vectors[i][k]*Math.pow(Math.max(E.values[k],1e-12),pw)*E.vectors[j][k];R[i][j]=s}return R};
})(typeof window!=='undefined'?window:globalThis);
