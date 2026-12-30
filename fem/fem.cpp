// Resolvedor de elementos finitos: tetraedros cuadráticos de 10 nodos, elasticidad lineal.
// Factorización de Cholesky multifrontal con disección anidada; modos por Krylov en bloque con desplazamiento.
#include <vector>
#include <algorithm>
#include <cmath>
#include <cstring>
#include <cstdint>
#include <cstdlib>
#include <numeric>
#ifdef __wasm__
#define EXP(n) __attribute__((export_name(#n)))
extern "C" __attribute__((import_module("env"),import_name("prog"))) void prog(int et,double f);
#else
#define EXP(n)
extern "C" void prog(int,double);
#endif
using namespace std; typedef double D; typedef double V2 __attribute__((vector_size(16),aligned(8)));
static int N,NT; static vector<D> X; static vector<int> T; // T: 10 por elemento
static D E_,nu_,rho_; static vector<uint8_t> fijo; static vector<D> Kad,Mad; static vector<D> U,Fv,Sg; static vector<D> W2,Phi; static int nm;
static const int AR[6][2]={{0,1},{1,2},{0,2},{0,3},{1,3},{2,3}};
extern "C"{
EXP(reserva) void*reserva(int n){return malloc(n);} EXP(libera) void libera(void*p){free(p);}
/* malla de 4 nodos -> 10 nodos. Devuelve el número de nodos */
EXP(malla) int malla(int nv,D*x,int nt,int*t){X.assign(x,x+3*nv);NT=nt;T.assign(10*nt,0);struct K{int a,b,e;};vector<K>k;k.reserve(6*nt);
  for(int i=0;i<nt;i++)for(int j=0;j<6;j++){int a=t[4*i+AR[j][0]],b=t[4*i+AR[j][1]];if(a>b)swap(a,b);k.push_back({a,b,10*i+4+j});}
  for(int i=0;i<nt;i++)for(int j=0;j<4;j++)T[10*i+j]=t[4*i+j];
  sort(k.begin(),k.end(),[](const K&p,const K&q){return p.a!=q.a?p.a<q.a:p.b<q.b;});N=nv;
  for(size_t i=0;i<k.size();i++){if(!i||k[i].a!=k[i-1].a||k[i].b!=k[i-1].b){for(int c=0;c<3;c++)X.push_back((X[3*k[i].a+c]+X[3*k[i].b+c])/2);N++;}T[k[i].e]=N-1;}
  fijo.assign(3*N,0);Kad.assign(6*N,0);Mad.assign(N,0);Fv.assign(3*N,0);U.assign(3*N,0);Sg.assign(6*N,0);return N;}
EXP(ptr) void*ptr(int q){switch(q){case 0:return X.data();case 1:return T.data();case 2:return fijo.data();case 3:return Kad.data();case 4:return Mad.data();case 5:return Fv.data();case 6:return U.data();case 7:return Sg.data();case 8:return W2.data();case 9:return Phi.data();}return 0;}
EXP(material) void material(D e,D n,D r){E_=e;nu_=n;rho_=r;}
}
/* gradientes de las funciones de forma en L (coordenadas de volumen) */
static D geo(int e,D g[4][3]){const D*p[4];for(int i=0;i<4;i++)p[i]=&X[3*T[10*e+i]];D a[3][3];for(int i=0;i<3;i++)for(int c=0;c<3;c++)a[i][c]=p[i+1][c]-p[0][c];
  D cx[3][3];for(int i=0;i<3;i++){const D*u=a[(i+1)%3],*v=a[(i+2)%3];cx[i][0]=u[1]*v[2]-u[2]*v[1];cx[i][1]=u[2]*v[0]-u[0]*v[2];cx[i][2]=u[0]*v[1]-u[1]*v[0];}
  D d=a[0][0]*cx[0][0]+a[0][1]*cx[0][1]+a[0][2]*cx[0][2];for(int c=0;c<3;c++){g[0][c]=0;for(int i=0;i<3;i++){g[i+1][c]=cx[i][c]/d;g[0][c]-=g[i+1][c];}}return d/6;}
static void dN(const D g[4][3],const D*L,D B[10][3]){for(int c=0;c<3;c++){for(int i=0;i<4;i++)B[i][c]=(4*L[i]-1)*g[i][c];for(int j=0;j<6;j++){int a=AR[j][0],b=AR[j][1];B[4+j][c]=4*(L[a]*g[b][c]+L[b]*g[a][c]);}}}
static const D GA=.58541019662496852,GB=.1381966011250105;
static void lame(D&l,D&m){l=E_*nu_/((1+nu_)*(1-2*nu_));m=E_/(2*(1+nu_));}
static D Me0[10][10]; static bool meok=false;
static void masa0(){if(meok)return;meok=true;// integración exacta: fórmula de momentos en coordenadas de volumen
  auto I=[](const int*p){D f=6;int s=0;static const D F[9]={1,1,2,6,24,120,720,5040,40320};for(int i=0;i<4;i++){f*=F[p[i]];s+=p[i];}return f/F[7]*(s==4?1:s==3?7:42);};// V·3!·Πp!/(s+3)!
  struct P{int n;D c[2];int e[2][4];}q[10];memset(q,0,sizeof q);for(int i=0;i<4;i++){q[i].n=2;q[i].c[0]=2;q[i].e[0][i]=2;q[i].c[1]=-1;q[i].e[1][i]=1;}for(int j=0;j<6;j++){q[4+j].n=1;q[4+j].c[0]=4;q[4+j].e[0][AR[j][0]]=1;q[4+j].e[0][AR[j][1]]=1;}
  for(int a=0;a<10;a++)for(int b=0;b<10;b++){D s=0;for(int i=0;i<q[a].n;i++)for(int j=0;j<q[b].n;j++){int e[4];for(int k=0;k<4;k++)e[k]=q[a].e[i][k]+q[b].e[j][k];s+=q[a].c[i]*q[b].c[j]*I(e);}Me0[a][b]=s;}}
static void elemK(int e,D sig,D*K){D g[4][3];D V=geo(e,g),l,m;lame(l,m);memset(K,0,900*sizeof(D));for(int q=0;q<4;q++){D L[4]={GB,GB,GB,GB};L[q]=GA;D B[10][3];dN(g,L,B);D w=V/4;
    for(int a=0;a<10;a++)for(int b=0;b<=a;b++){D s=B[a][0]*B[b][0]+B[a][1]*B[b][1]+B[a][2]*B[b][2];for(int i=0;i<3;i++)for(int j=0;j<3;j++)K[(3*b+j)*30+3*a+i]+=w*(l*B[a][i]*B[b][j]+m*B[a][j]*B[b][i]+(i==j?m*s:0));}}
  if(sig!=0){masa0();for(int a=0;a<10;a++)for(int b=0;b<=a;b++)for(int i=0;i<3;i++)K[(3*b+i)*30+3*a+i]+=sig*rho_*V*Me0[a][b];}
  for(int c=0;c<30;c++)for(int r=0;r<c;r++)K[c*30+r]=K[r*30+c];}
/* ---- orden y árbol ---- */
struct Sn{vector<int>own,hij,fil;int nc=0,nf=0;vector<D>L;};static vector<Sn>sn;static vector<int>pos,xad,adj;static vector<int>marca;
static void grafo(){vector<int>c(N+1,0),x(N+1,0);for(int v:T)c[v+1]++;for(int i=0;i<N;i++)c[i+1]+=c[i];vector<int>el(T.size()),p(c.begin(),c.end()-1);for(int e=0;e<NT;e++)for(int j=0;j<10;j++)el[p[T[10*e+j]]++]=e;
  xad.assign(N+1,0);adj.clear();vector<int>m(N,-1);for(int v=0;v<N;v++){m[v]=v;for(int k=c[v];k<c[v+1];k++)for(int j=0;j<10;j++){int w=T[10*el[k]+j];if(m[w]!=v){m[w]=v;adj.push_back(w);}}xad[v+1]=adj.size();}}
static int cnt;static vector<int>lado,par,vis;static int sello;
static bool aum(vector<int>&A,int s){// camino de aumento iterativo (bipartito)
  vector<pair<int,int>>st;st.push_back({s,xad[s]});vector<int>via;while(!st.empty()){int u=st.back().first;int&k=st.back().second;bool baja=false;while(k<xad[u+1]){int w=adj[k++];if(lado[w]!=2||vis[w]==sello)continue;vis[w]=sello;via.resize(st.size()-1);via.push_back(w);if(par[w]<0){for(size_t i=0;i<st.size();i++){int a=st[i].first,b=via[i];par[b]=a;par[a]=b;}return true;}st.push_back({par[w],xad[par[w]]});baja=true;break;}if(!baja){st.pop_back();if(via.size()>st.size())via.resize(st.size());if(!via.empty()&&via.size()==st.size()&&!st.empty())via.pop_back();}}return false;}
static int nd(vector<int>&l){int id;if(l.size()<=40){sn.push_back({});id=sn.size()-1;sn[id].own=l;for(int v:l)pos[v]=cnt++;return id;}
  D lo[3]={1e300,1e300,1e300},hi[3]={-1e300,-1e300,-1e300};for(int v:l)for(int c=0;c<3;c++){lo[c]=min(lo[c],X[3*v+c]);hi[c]=max(hi[c],X[3*v+c]);}int c=0;for(int i=1;i<3;i++)if(hi[i]-lo[i]>hi[c]-lo[c])c=i;
  size_t h=l.size()/2;nth_element(l.begin(),l.begin()+h,l.end(),[&](int a,int b){D p=X[3*a+c],q=X[3*b+c];return p!=q?p<q:a<b;});
  for(size_t i=0;i<l.size();i++)lado[l[i]]=i<h?1:2;vector<int>A;for(size_t i=0;i<h;i++){int v=l[i];for(int k=xad[v];k<xad[v+1];k++)if(lado[adj[k]]==2){A.push_back(v);break;}}
  // separador mínimo entre las dos mitades (cubierta de vértices del corte)
  for(int v:l)par[v]=-1;for(int v:A)for(int k=xad[v];k<xad[v+1];k++){int w=adj[k];if(lado[w]==2&&par[w]<0){par[w]=v;par[v]=w;break;}}
  for(int v:A)if(par[v]<0){sello++;aum(A,v);}
  sello++;vector<int>q;for(int v:A)if(par[v]<0){vis[v]=sello;q.push_back(v);}for(size_t i=0;i<q.size();i++){int u=q[i];for(int k=xad[u];k<xad[u+1];k++){int w=adj[k];if(lado[w]!=2||vis[w]==sello)continue;vis[w]=sello;int z=par[w];if(z>=0&&vis[z]!=sello){vis[z]=sello;q.push_back(z);}}}
  vector<int>S,P,Q;for(int v:A)if(vis[v]!=sello)S.push_back(v),lado[v]=3;for(size_t i=h;i<l.size();i++)if(vis[l[i]]==sello&&par[l[i]]>=0)S.push_back(l[i]),lado[l[i]]=3;
  for(int v:l){if(lado[v]==1)P.push_back(v);else if(lado[v]==2)Q.push_back(v);}for(int v:l)lado[v]=0;{vector<int>().swap(l);}
  int a=P.empty()?-1:nd(P),b=Q.empty()?-1:nd(Q);sn.push_back({});id=sn.size()-1;sn[id].own=S;if(a>=0)sn[id].hij.push_back(a);if(b>=0)sn[id].hij.push_back(b);for(int v:S)pos[v]=cnt++;return id;}
static double nnzL,flops;
static void simbolico(){grafo();sn.clear();cnt=0;pos.assign(N,0);lado.assign(N,0);par.assign(N,-1);vis.assign(N,0);sello=0;vector<int>l(N);iota(l.begin(),l.end(),0);nd(l);
  marca.assign(N,-1);nnzL=flops=0;for(size_t s=0;s<sn.size();s++){Sn&n=sn[s];int ult=-1;for(int v:n.own){marca[v]=s;ult=max(ult,pos[v]);}vector<int>u;auto mete=[&](int w){if(marca[w]!=(int)s&&pos[w]>ult){marca[w]=s;u.push_back(w);}};
    for(int v:n.own)for(int k=xad[v];k<xad[v+1];k++)mete(adj[k]);for(int h:n.hij)for(size_t i=sn[h].own.size();i<sn[h].fil.size();i++)mete(sn[h].fil[i]);
    auto ord=[&](int a,int b){return pos[a]<pos[b];};sort(n.own.begin(),n.own.end(),ord);sort(u.begin(),u.end(),ord);n.fil=n.own;n.fil.insert(n.fil.end(),u.begin(),u.end());n.nc=3*n.own.size();n.nf=3*n.fil.size();nnzL+=(D)n.nf*n.nc;D a=n.nf,b=n.nf-n.nc;flops+=(a*a*a-b*b*b)/3;}}
/* ---- álgebra densa: C -= A·Bᵀ, sólo lo que está en o bajo la diagonal cuando inf ---- */
static vector<D>pa,pb;
static void nucleo(int k,const D*a,const D*b,D*c,int ld,int m,int n){V2 r[4][2];memset(r,0,sizeof r);for(int p=0;p<k;p++,a+=4,b+=4){V2 x={a[0],a[1]},y={a[2],a[3]};for(int j=0;j<4;j++){V2 z={b[j],b[j]};r[j][0]+=x*z;r[j][1]+=y*z;}}
  if(m==4&&n==4){for(int j=0;j<4;j++){V2*q=(V2*)(c+(size_t)j*ld);q[0]-=r[j][0];q[1]-=r[j][1];}}else{D t[4][4];memcpy(t,r,sizeof t);for(int j=0;j<n;j++)for(int i=0;i<m;i++)c[(size_t)j*ld+i]-=t[j][i];}}
static void empaq(const D*A,int ld,int m,int k,D*o){for(int i=0;i<m;i+=4){int q=min(4,m-i);for(int p=0;p<k;p++){const D*a=A+(size_t)p*ld+i;int j=0;for(;j<q;j++)*o++=a[j];for(;j<4;j++)*o++=0;}}}
static void syrk(D*A,int ld,int m,int k,D*C,int lc){// C(m×m) -= A Aᵀ, triángulo inferior; bloques para la caché
  pa.resize((size_t)(m+4)*k);empaq(A,ld,m,k,pa.data());const int MC=96;for(int jj=0;jj<m;jj+=MC)for(int ii=jj;ii<m;ii+=MC)for(int j=jj;j<min(m,jj+MC);j+=4)for(int i=max(ii,j);i<min(m,ii+MC);i+=4)nucleo(k,&pa[(size_t)i*k],&pa[(size_t)j*k],C+(size_t)j*lc+i,lc,min(4,m-i),min(4,m-j));}
static bool chol(D*A,int n,int nc){const int B=48;for(int k=0;k<nc;k+=B){int b=min(B,nc-k);D*P=A+(size_t)k*n+k;int m=n-k;for(int j=0;j<b;j++){D*cj=P+(size_t)j*n;for(int p=0;p<j;p++){D*cp=P+(size_t)p*n;D f=cp[j];if(f)for(int i=j;i<m;i++)cj[i]-=f*cp[i];}D d=cj[j];if(!(d>0))return false;d=1/sqrt(d);for(int i=j;i<m;i++)cj[i]*=d;}
    if(m>b)syrk(P+b,n,m-b,b,A+(size_t)(k+b)*n+k+b,n);}return true;}
static bool factoriza(D sig){simbolico();vector<vector<int>>el(sn.size());vector<int>de(N);for(size_t s=0;s<sn.size();s++)for(int v:sn[s].own)de[v]=s;for(int e=0;e<NT;e++){int m=T[10*e];for(int j=1;j<10;j++)if(pos[T[10*e+j]]<pos[m])m=T[10*e+j];el[de[m]].push_back(e);}
  vector<vector<D>>upd(sn.size());vector<int>loc(N,-1);D hecho=0,esc=E_;for(size_t s=0;s<sn.size();s++){Sn&n=sn[s];int nf=n.nf,nc=n.nc,nu=nf-nc;vector<D>F((size_t)nf*nf,0.);for(size_t i=0;i<n.fil.size();i++)loc[n.fil[i]]=3*i;
    D K[900];for(int e:el[s]){elemK(e,sig,K);const int*t=&T[10*e];for(int b=0;b<10;b++)for(int j=0;j<3;j++){int c=loc[t[b]]+j;if(fijo[3*t[b]+j])continue;for(int a=0;a<10;a++)for(int i=0;i<3;i++){int r=loc[t[a]]+i;if(r>=c&&!fijo[3*t[a]+i])F[(size_t)c*nf+r]+=K[(3*b+j)*30+3*a+i];}}}
    for(int v:n.own){int c=loc[v];const D*k=&Kad[6*v];D q[3][3]={{k[0],k[3],k[4]},{k[3],k[1],k[5]},{k[4],k[5],k[2]}};for(int j=0;j<3;j++)for(int i=j;i<3;i++)if(!fijo[3*v+i]&&!fijo[3*v+j])F[(size_t)(c+j)*nf+c+i]+=q[i][j]+(i==j?sig*Mad[v]:0);for(int j=0;j<3;j++)if(fijo[3*v+j])F[(size_t)(c+j)*nf+c+j]=esc;}
    for(int h:n.hij){Sn&c=sn[h];int m=c.nf-c.nc,o=c.own.size();vector<D>&Q=upd[h];vector<int>mp(m);for(int i=0;i<m;i++)mp[i]=loc[c.fil[o+i/3]]+i%3;for(int j=0;j<m;j++){D*d=&F[(size_t)mp[j]*nf],*q=&Q[(size_t)j*m];for(int i=j;i<m;i++)d[mp[i]]+=q[i];}vector<D>().swap(Q);}
    if(!chol(F.data(),nf,nc))return false;n.L.resize((size_t)nf*nc);memcpy(n.L.data(),F.data(),(size_t)nf*nc*sizeof(D));if(nu){upd[s].resize((size_t)nu*nu);for(int j=0;j<nu;j++)memcpy(&upd[s][(size_t)j*nu+j],&F[(size_t)(nc+j)*nf+nc+j],(nu-j)*sizeof(D));}
    D a=nf,b=nu;hecho+=(a*a*a-b*b*b)/3;prog(1,hecho/flops);}return true;}
/* resuelve con nr segundos miembros guardados por nodo: B[(3v+c)*nr+r] */
static void resuelve(D*B,int nr){vector<D>x;for(auto&n:sn){int nf=n.nf,nc=n.nc;x.resize((size_t)nf*nr);for(size_t i=0;i<n.fil.size();i++)memcpy(&x[3*i*nr],B+(size_t)3*n.fil[i]*nr,3*nr*sizeof(D));
    for(int j=0;j<nc;j++){const D*c=&n.L[(size_t)j*nf];D*xj=&x[(size_t)j*nr],d=1/c[j];for(int r=0;r<nr;r++)xj[r]*=d;for(int i=j+1;i<nf;i++){D f=c[i];D*xi=&x[(size_t)i*nr];for(int r=0;r<nr;r++)xi[r]-=f*xj[r];}}
    for(size_t i=0;i<n.fil.size();i++)memcpy(B+(size_t)3*n.fil[i]*nr,&x[3*i*nr],3*nr*sizeof(D));}
  for(int s=(int)sn.size()-1;s>=0;s--){Sn&n=sn[s];int nf=n.nf,nc=n.nc;x.resize((size_t)nf*nr);for(size_t i=0;i<n.fil.size();i++)memcpy(&x[3*i*nr],B+(size_t)3*n.fil[i]*nr,3*nr*sizeof(D));
    for(int j=nc-1;j>=0;j--){const D*c=&n.L[(size_t)j*nf];D*xj=&x[(size_t)j*nr];for(int i=j+1;i<nf;i++){D f=c[i];const D*xi=&x[(size_t)i*nr];for(int r=0;r<nr;r++)xj[r]-=f*xi[r];}D d=1/c[j];for(int r=0;r<nr;r++)xj[r]*=d;}
    for(size_t i=0;i<n.own.size();i++)memcpy(B+(size_t)3*n.own[i]*nr,&x[3*i*nr],3*nr*sizeof(D));}}
static void multM(const D*x,D*y,int nr){masa0();memset(y,0,(size_t)3*N*nr*sizeof(D));for(int e=0;e<NT;e++){D g[4][3],V=geo(e,g)*rho_;const int*t=&T[10*e];for(int a=0;a<10;a++){D*q=y+(size_t)3*t[a]*nr;for(int b=0;b<10;b++){D m=V*Me0[a][b];const D*p=x+(size_t)3*t[b]*nr;for(int i=0;i<3*nr;i++)q[i]+=m*p[i];}}}
  for(int v=0;v<N;v++)if(Mad[v])for(int i=0;i<3*nr;i++)y[(size_t)3*v*nr+i]+=Mad[v]*x[(size_t)3*v*nr+i];for(int d=0;d<3*N;d++)if(fijo[d])for(int r=0;r<nr;r++)y[(size_t)d*nr+r]=0;}
static void multK(const D*x,D*y){memset(y,0,3*N*sizeof(D));D K[900];for(int e=0;e<NT;e++){elemK(e,0,K);const int*t=&T[10*e];D u[30],f[30]={0};for(int a=0;a<10;a++)for(int i=0;i<3;i++)u[3*a+i]=x[3*t[a]+i];for(int c=0;c<30;c++)for(int r=0;r<30;r++)f[r]+=K[c*30+r]*u[c];for(int a=0;a<10;a++)for(int i=0;i<3;i++)y[3*t[a]+i]+=f[3*a+i];}}
static void jacobi(vector<D>&A,int n,vector<D>&V){V.assign(n*n,0);for(int i=0;i<n;i++)V[i*n+i]=1;for(int it=0;it<60;it++){D off=0,di=0;for(int i=0;i<n;i++)for(int j=0;j<n;j++)(i==j?di:off)+=A[i*n+j]*A[i*n+j];if(off<=1e-26*di)break;
    for(int p=0;p<n;p++)for(int q=p+1;q<n;q++){D a=A[p*n+q];if(fabs(a)<1e-300)continue;D th=(A[q*n+q]-A[p*n+p])/(2*a),t=(th>=0?1:-1)/(fabs(th)+sqrt(th*th+1)),c=1/sqrt(t*t+1),s=t*c;for(int k=0;k<n;k++){D x=A[k*n+p],y=A[k*n+q];A[k*n+p]=c*x-s*y;A[k*n+q]=s*x+c*y;}for(int k=0;k<n;k++){D x=A[p*n+k],y=A[q*n+k];A[p*n+k]=c*x-s*y;A[q*n+k]=s*x+c*y;}for(int k=0;k<n;k++){D x=V[k*n+p],y=V[k*n+q];V[k*n+p]=c*x-s*y;V[k*n+q]=s*x+c*y;}}}}
extern "C"{
EXP(tam) D tam(){simbolico();return nnzL*8;}
EXP(peso) void peso(D ax,D ay,D az){vector<D>a(3*N),y(3*N);for(int v=0;v<N;v++)a[3*v]=ax,a[3*v+1]=ay,a[3*v+2]=az;vector<uint8_t>f;f.assign(3*N,0);fijo.swap(f);multM(a.data(),y.data(),1);fijo.swap(f);for(int i=0;i<3*N;i++)Fv[i]+=y[i];}
/* 0 bien, 1 no definida positiva */
EXP(estatico) int estatico(){if(!factoriza(0))return 1;U=Fv;for(int i=0;i<3*N;i++)if(fijo[i])U[i]=0;resuelve(U.data(),1);
  // una pasada de refinamiento
  vector<D>r(3*N);auto res=[&](){multK(U.data(),r.data());for(int v=0;v<N;v++){const D*k=&Kad[6*v],*u=&U[3*v];r[3*v]+=k[0]*u[0]+k[3]*u[1]+k[4]*u[2];r[3*v+1]+=k[3]*u[0]+k[1]*u[1]+k[5]*u[2];r[3*v+2]+=k[4]*u[0]+k[5]*u[1]+k[2]*u[2];}};
  res();for(int i=0;i<3*N;i++)r[i]=fijo[i]?0:Fv[i]-r[i];resuelve(r.data(),1);for(int i=0;i<3*N;i++)U[i]+=r[i];prog(2,1);for(auto&n:sn)vector<D>().swap(n.L);return 0;}
/* fuerza interna K·u en cada nodo (para las reacciones): sale en Fv */
EXP(interna) void interna(){multK(U.data(),Fv.data());}
/* tensiones en los nodos, promediadas: xx yy zz xy yz zx */
EXP(tensiones) void tensiones(){D l,m;lame(l,m);vector<D>w(N,0);fill(Sg.begin(),Sg.end(),0);const D A=(1+GA*0)*0;(void)A;D p=(1-GB)/(GA-GB),q=-GB/(GA-GB);for(int e=0;e<NT;e++){D g[4][3],V=geo(e,g);const int*t=&T[10*e];D s[4][6];for(int k=0;k<4;k++){D L[4]={GB,GB,GB,GB};L[k]=GA;D B[10][3];dN(g,L,B);D h[3][3]={{0}};for(int a=0;a<10;a++)for(int i=0;i<3;i++)for(int j=0;j<3;j++)h[i][j]+=U[3*t[a]+i]*B[a][j];D tr=l*(h[0][0]+h[1][1]+h[2][2]);for(int i=0;i<3;i++)s[k][i]=tr+2*m*h[i][i];s[k][3]=m*(h[0][1]+h[1][0]);s[k][4]=m*(h[1][2]+h[2][1]);s[k][5]=m*(h[2][0]+h[0][2]);}
    D n[10][6];for(int i=0;i<4;i++)for(int c=0;c<6;c++){D x=0;for(int k=0;k<4;k++)x+=(k==i?p:q)*s[k][c];n[i][c]=x;}for(int j=0;j<6;j++)for(int c=0;c<6;c++)n[4+j][c]=(n[AR[j][0]][c]+n[AR[j][1]][c])/2;for(int a=0;a<10;a++){w[t[a]]+=V;for(int c=0;c<6;c++)Sg[6*t[a]+c]+=V*n[a][c];}}for(int v=0;v<N;v++)if(w[v]>0)for(int c=0;c<6;c++)Sg[6*v+c]/=w[v];}
/* ne modos; quedan en W2 (ω²) y Phi (3N por modo, normalizados a masa). Devuelve cuántos han convergido, -1 si falla */
EXP(modos) int modos(int ne,D sig){if(!factoriza(sig))return -1;const int b=6;int n3=3*N,mx=min(max(ne*2+30,60),max(b,(n3-(int)count(fijo.begin(),fijo.end(),1))/2));mx=max(b,mx/b*b);int tope=min(mx+60,240);vector<vector<D>>V,MV,S;// columnas sueltas
  vector<D>blk((size_t)n3*b),tmp((size_t)n3*b);uint32_t sem=12345;for(auto&x:blk){sem=sem*1664525u+1013904223u;x=(D)sem/4294967296.-.5;}for(int d=0;d<n3;d++)if(fijo[d])for(int r=0;r<b;r++)blk[(size_t)d*b+r]=0;
  multM(blk.data(),tmp.data(),b);resuelve(tmp.data(),b);blk=tmp;vector<D>H,Z;int k=0;W2.clear();Phi.clear();
  for(;;){// ortonormaliza el bloque respecto a M
    vector<vector<D>>q(b,vector<D>(n3));for(int r=0;r<b;r++)for(int d=0;d<n3;d++)q[r][d]=blk[(size_t)d*b+r];int nuevos=0;
    for(int r=0;r<b;r++){vector<D>mq(n3);D ini=0;bool ok=true;for(int ps=0;ps<3;ps++){for(size_t j=0;j<V.size();j++){D s=0;for(int d=0;d<n3;d++)s+=MV[j][d]*q[r][d];for(int d=0;d<n3;d++)q[r][d]-=s*V[j][d];}multM(q[r].data(),mq.data(),1);D s=0;for(int d=0;d<n3;d++)s+=q[r][d]*mq[d];if(ps==0)ini=s;if(!(s>0)){ok=false;break;}s=1/sqrt(s);for(int d=0;d<n3;d++)q[r][d]*=s,mq[d]*=s;(void)ini;}if(!ok)continue;V.push_back(q[r]);MV.push_back(mq);nuevos++;}
    if(!nuevos)break;int k0=k;k=V.size();vector<D>B((size_t)n3*b,0.);for(int j=k0;j<k;j++)for(int d=0;d<n3;d++)B[(size_t)d*b+j-k0]=MV[j][d];resuelve(B.data(),b);for(int j=k0;j<k;j++){vector<D>s(n3);for(int d=0;d<n3;d++)s[d]=B[(size_t)d*b+j-k0];S.push_back(s);}
    prog(2,min(.98,(D)k/mx));blk=B;
    if(k>=mx||k>=n3){H.assign(k*k,0);for(int i=0;i<k;i++)for(int j=0;j<=i;j++){D s=0;for(int d=0;d<n3;d++)s+=MV[i][d]*S[j][d];H[i*k+j]=H[j*k+i]=s;}vector<D>A=H;jacobi(A,k,Z);vector<int>o(k);iota(o.begin(),o.end(),0);sort(o.begin(),o.end(),[&](int p,int q){return A[p*k+p]>A[q*k+q];});int nn=min(ne,k),bien=0;W2.assign(nn,0);Phi.assign((size_t)nn*n3,0);
      for(int m=0;m<nn;m++){D th=A[o[m]*k+o[m]];W2[m]=1/th-sig;D*f=&Phi[(size_t)m*n3];vector<D>s(n3,0.),ms(n3);for(int j=0;j<k;j++){D z=Z[j*k+o[m]];for(int d=0;d<n3;d++)f[d]+=z*V[j][d],s[d]+=z*S[j][d];}for(int d=0;d<n3;d++)s[d]-=th*f[d];multM(s.data(),ms.data(),1);D e=0;for(int d=0;d<n3;d++)e+=s[d]*ms[d];if(sqrt(fabs(e))<1e-6*th)bien++;}
      if(bien==nn||k+b>tope){nm=nn;for(auto&n:sn)vector<D>().swap(n.L);prog(2,1);return bien;}mx=min(tope,k+18);}}
  return -1;}
EXP(mflops) D mflops(){return flops/1e6;}
}
