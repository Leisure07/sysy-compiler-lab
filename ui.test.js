// 只验证事件处理和页面数据，不模拟浏览器布局。
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict")
const read=f=>fs.readFileSync(f,"utf8")
class Element {
  constructor(){this.classList={toggle(){}};this.children=[];this.style={}}
  append(el){this.children.push(el)}
  replaceChildren(...els){this.children=els}
}
const elements=Object.fromEntries([...read("index.html").matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Element()]))
const group=n=>Array.from({length:n},()=>new Element())
const stages=group(5),rows=group(49)
for(const row of rows)row.cells=group(5)
const groups={"nav button":group(3),"#tabs button":group(5),"#stages button":stages,section:group(3),"#results tbody tr":rows}
const document={getElementById:id=>elements[id],querySelectorAll:q=>groups[q]||[],createElement:()=>new Element()}
const ctx=vm.createContext({document,Option:class{constructor(text,value){this.value=value}},window:{scrollTo(){}}})
for(const file of ["compiler.js","cases.js","ui.js"])vm.runInContext(read(file),ctx,{filename:file})
assert.equal(elements.output.textContent,"13\n")
assert.match(elements.view.innerHTML,/编译流程/)
assert.equal(elements.prev.disabled,true)
elements.next.onclick()
assert.match(elements.view.innerHTML,/INT_CONST/)
elements.next.onclick()
assert.match(elements.view.innerHTML,/Binary/)
elements.next.onclick()
assert.match(elements.view.innerHTML,/call<\/b> tick/)
elements.next.onclick()
assert.equal(elements.next.disabled,true)
assert.match(elements.view.innerHTML,/addiw/)
assert.equal(elements.output.textContent,"17\n")
elements.input.value="-5";elements.input.oninput();elements.run.onclick()
assert.match(elements.view.innerHTML,/f\(-5\)/)
assert.equal(elements.output.textContent,"7\n")
elements.prev.onclick();elements.next.onclick()
assert.equal(elements.input.value,"-5")
stages[0].onclick()
for(const [i,pattern] of [/IDENT/,/Function/,/fib/,/call fib/].entries()){
 groups["#tabs button"][i].onclick()
 assert.match(elements.view.innerHTML.replace(/<[^>]+>/g,""),pattern)
}
elements.input.value="8";elements.input.oninput();elements.run.onclick()
assert.equal(elements.output.textContent,"21\n")
elements.src.value="int main(){break;}";elements.src.oninput();elements.run.onclick()
assert.match(elements.output.textContent,/type 13/)
const seen=new Set()
for(const stage of stages){
 stage.onclick()
 for(const option of elements.examples.children.flatMap(g=>g.children)){
   const i=option.value
   seen.add(i)
   elements.examples.value=i;elements.examples.onchange()
   const t=vm.runInContext("cases["+i+"]",ctx)
   if(t.error)assert.match(elements.output.textContent,new RegExp("type "+t.error+" at"))
   else assert.equal(elements.output.textContent,t.output)
 }
}
assert.equal(seen.size,49)
groups["nav button"][1].onclick()
elements.batch.onclick()
assert.match(elements.summary.textContent,/49 \/ 49/)
for(const row of rows){
 row.cells[0].children[0].onclick()
 assert.ok(elements.examples.children.flatMap(g=>g.children).some(o=>o.value===elements.examples.value))
}
console.log("UI logic OK",elements.summary.textContent)
