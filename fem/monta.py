# Monta fem_malla.js y fem_nucleo.js. Antes:
#   npm pack float-tetwild-wasm@0.2.0 && mkdir ftw && tar xzf float-tetwild-wasm-0.2.0.tgz -C ftw
#   python3 -m ziglang c++ -target wasm32-wasi -mexec-model=reactor -O3 -msimd128 -ffast-math -fno-exceptions -fno-rtti fem.cpp -o fem.wasm -Wl,-z,stack-size=1048576 -s
import gzip,base64,re
g=open('ftw/package/dist/floattetwild.serial.mjs').read()
i=g.index('var invokerFnBody=`return function (');k='return new Function(args1,invokerFnBody)}';j=g.index(k,i)
g=g[:i]+"""return function(...cl){const invoker=cl[2],fn=cl[3],runD=cl[4],fromRet=cl[5],toThis=cl[6];let k=7;const to=[],dt=[];for(let i=0;i<argCount;i++)to.push(cl[k++]);if(!needsDestructorStack)for(let i=isClassMethodFunc?1:2;i<argTypes.length;i++)if(argTypes[i].destructorFunction!==null)dt.push([i===1?0:(isClassMethodFunc?1:0)+i-2,cl[k++]]);
return function(...a){const d=needsDestructorStack?[]:null,w=[];if(isClassMethodFunc)w.push(toThis(d,this));for(let i=0;i<argCount;i++)w.push(to[i](d,a[i]));const rv=invoker(fn,...w);if(needsDestructorStack)runD(d);else for(const[i,f]of dt)f(w[i]);if(returns)return fromRet(rv)}}}"""+g[j+len(k):]
a=g.index('var captures={toValue:Emval.toValue}');k='var invokerFunction=new Function(Object.keys(captures),functionBody)(...Object.values(captures));';b=g.index(k,a)
g=g[:a]+"""var invokerFunction=function(handle,methodName,destructorsRef,args){const v=argFromPtr.map((f,i)=>f(args+i*GenericWireTypeSize)),o=kind===3?null:Emval.toValue(handle);const r=kind===0?o(...v):kind===2?new o(...v):kind===3?v[v.length-1]:o[getStringOrSymbol(methodName)](...v);if(!retType.isVoid)return emval_returnValue(toReturnWire,destructorsRef,r)};"""+g[b+len(k):]
assert 'new Function' not in g
g=re.sub(r'const\{createRequire\}=await import\("node:module"\);var require=createRequire\(import\.meta\.url\)','',g)
g=g.replace('var ENVIRONMENT_IS_NODE=globalThis.process?.versions?.node&&globalThis.process?.type!="renderer"','var ENVIRONMENT_IS_NODE=false',1).replace('import.meta.url','""').replace('export default createFloatTetwildModule;','self.crearTetWild=createFloatTetwildModule;')
k=g.index('return new URL("floattetwild.serial.wasm"');e=g.index('.href',k)+5;g=g[:k]+'return "floattetwild.serial.wasm"'+g[e:]
assert 'import(' not in g and 'import.meta' not in g,re.findall(r'.{60}import[.(].{60}',g)
b64=lambda f:base64.b64encode(gzip.compress(open(f,'rb').read(),9)).decode()
P='../'
open(P+'fem_malla.js','w').write("""/* fTetWild (Fast Tetrahedral Meshing in the Wild), licencia MPL-2.0. Compilación float-tetwild-wasm 0.2.0, fuente: github.com/loumalouomega/fTetWild.
   Cambios sobre el cargador original: script clásico, sin partes de Node y sin «new Function»; el WASM va dentro, en gzip y base64. */
self.TETWILD_WASM='"""+b64('ftw/package/dist/floattetwild.serial.wasm')+"';\n"+g+"\n")
open(P+'fem_nucleo.js','w').write("/* Resolvedor propio (fem.cpp, en la carpeta fem) compilado a WebAssembly; va en gzip y base64 */\nself.FEM_WASM='"+b64('fem.wasm')+"';\n")
