"use strict"
const $=id=>document.getElementById(id)
const src=$("src"),input=$("input"),select=$("examples")
const esc=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
const names=["递归 · 阶乘","数组求和","最大值与最小值","输入与阶乘","浮点数组","短路求值","全局补零","隐式转换","浮点输入输出","常量与循环","算术与进制","条件分支","奇数求和","递归 · 斐波那契","二维数组","块作用域","数组读写"]
const title=(t,i)=>names[i]|| (t.name.startsWith("rv_")?"目标分析 · "+t.input.trim():t.name+" · 诊断 "+t.error)
const lessons=[
 {tab:4,ids:[13,10,11,12,14,15,16],hint:"从源码到输出 · 默认输入 7，改成 8 后重新运行，比较返回值、标准输出和递归次数。"},
 {tab:0,ids:[10,8,9,0],hint:"观察 Token · 找到 010 和 0x3 的值与位置，将 010 改成 09，观察 A 类诊断。"},
 {tab:1,ids:[10,11,12,0,14],hint:"展开语法树 · 查看加法下的乘法节点，再删除分号重新编译，观察 B 类诊断。"},
 {tab:3,ids:[5,15,14,7,4,1,2,3,6,8,9,16,0,13],hint:"检查语义 · 短路示例中把 0 && 改为 1 &&，比较 tick 调用次数。切换到块作用域可查看同名符号。"},
 {tab:4,ids:[18,17,19,20],hint:"跟踪函数 f · 改变输入，比较优化前后的中间值，再对照 RV64 栈帧与指令。"}
]
function owner(t,i){
 if(t.error)return t.error==="A"?1:t.error==="B"?2:3
 if([0,11,12].includes(i))return 2
 if([8,10].includes(i))return 1
 if([14,15,16].includes(i))return 3
 return lessons.findIndex(l=>l.ids.includes(i))
}
cases.forEach((t,i)=>{if(t.error)lessons[owner(t,i)].ids.push(i)})
const drafts=new Map()
let record,tab,stage=-1
function openStage(next,chosen){
 if(stage>=0)drafts.set(stage,{i:+select.value,src:src.value,input:input.value,tab})
 stage=next
 const lesson=lessons[stage],draft=chosen===undefined?drafts.get(stage):null
 switchTab("#stages button",stage)
 $("hint").textContent=lesson.hint
 $("prev").disabled=stage===0
 $("next").disabled=stage===lessons.length-1
 $("focusTab").hidden=lesson.tab!==4
 $("focusTab").textContent=stage===0?"接口概览":"优化分析"
 tab=draft?.tab??lesson.tab
 switchTab("#tabs button",tab)
 select.replaceChildren()
 for(const bad of [false,true]){
   const ids=lesson.ids.filter(i=>!!cases[i].error===bad)
   if(!ids.length)continue
   const group=document.createElement("optgroup")
   group.label=bad?"错误诊断":"演示程序"
   for(const i of ids)group.append(new Option(title(cases[i],i),i))
   select.append(group)
 }
 loadCase(chosen??draft?.i??lesson.ids[0],draft)
}
document.querySelectorAll("#stages button").forEach((el,i)=>el.onclick=()=>openStage(i))
$("prev").onclick=()=>openStage(Math.max(0,stage-1))
$("next").onclick=()=>openStage(Math.min(lessons.length-1,stage+1))
function switchTab(selector,i){
 document.querySelectorAll(selector).forEach((el,j)=>el.classList.toggle("active",i===j))
}
function page(i){
 switchTab("nav button",i)
 document.querySelectorAll("section").forEach((el,j)=>el.hidden=i!==j)
}
document.querySelectorAll("nav button").forEach((el,i)=>el.onclick=()=>page(i))
document.querySelectorAll("#tabs button").forEach((el,i)=>el.onclick=()=>{
 tab=i;switchTab("#tabs button",i);render()
})
function table(head,rows){
 return "<thead><tr>"+head.map(x=>"<th>"+x+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+row.map(x=>"<td>"+esc(x)+"</td>").join("")+"</tr>").join("")+"</tbody>"
}
function tree(n,depth=0,key=""){
 const children=Object.entries(n).flatMap(([k,x])=>Array.isArray(x)?x.map(v=>[k,v]):x&&typeof x==="object"?[[k,x]]:[])
 const label=[n.kind,n.fixed?"const":"",n.type,n.name,n.op,n.kind==="Number"?n.value:""].filter(x=>x!==undefined&&x!=="").join(" ")
 return "<details "+(depth<4?"open":"")+"><summary><small>"+key+" </small><strong>"+esc(label)+"</strong> <small> L"+n.line+"</small></summary>"+children.map(([k,x])=>x?tree(x,depth+1,k):"[]").join("")+"</details>"
}
function focusView(){
 const {tokens,ast,symbols,tac,result,input,source}=record
 if(stage===0){
   return '<div class="overview"><h3>编译流程</h3><table>'+table(["阶段","当前程序的产物"],[
    ["4.2 词法分析",tokens.length+" 个 Token（含 EOF）"],
    ["4.3 语法分析",ast.items.length+" 项顶层声明"],
    ["4.4 语义检查",symbols.length+" 个符号"],
    ["4.4 中间代码",tac.split("\n").length+" 行 TAC"]
   ])+'</table><h3>输入与输出</h3><pre>'+esc("stdin   "+JSON.stringify(input)+"\nstdout  "+JSON.stringify(result.output)+"\nmain    "+result.exit)+'</pre><p>程序从 int main() 开始执行。putint 写入标准输出，return 给出函数返回值。</p></div>'
 }
 if(source!==cases[+select.value].src)return "源码已修改。教材分析只适用于原始函数 f，请重置示例或切换到中间代码查看当前程序。"
 const x=Number(input.trim().match(/^[+-]?\d+/)?.[0])|0
 return '<div class="overview"><h3>f('+x+') · 优化前后对照</h3><table>'+table(["原始 TAC","值","优化后"],[
  ["t1 = x + 0",x,"直接使用 x"],["t2 = 3 × 4",12,"折叠为 12"],["t3 = t1 + t2",(x+12)|0,"x + 12"]
 ])+'</table><h3>RV64 · 叶函数</h3><pre>addiw a0, a0, 12\nret</pre><p>参数和返回值都在 a0。原函数将 sp 下移 16 字节，依次保存 x、y、z，返回前恢复 sp。优化后省去这个栈帧，指令从 14 行减至 2 行。</p><small>教材汇编为人工跟踪。下方结果来自本项目的 TAC 解释器。</small></div>'
}
function render(){
 const {tokens,ast,symbols,tac,error}=record
 const v=$("view")
 v.scrollTop=0
 v.textContent=error||"修改后请重新编译"
 if(tab===4){
   $("meta").textContent=stage===0?"4.1 · 规范与阶段接口":"4.5 · 教材示例与目标代码"
   if(record.result)v.innerHTML=focusView()
   return
 }
 $("meta").textContent=["Token · 词法单元","AST · 抽象语法树","Symbols · 声明信息","TAC · 带类型三地址码"][tab]
 if(![tokens,ast,symbols,tac][tab])return
 if(tab===0)v.innerHTML="<table>"+table(["行 : 列","类别","原文","值"],tokens.map(t=>[t.line+" : "+t.col,t.kind,t.text,t.value??"—"]))+"</table>"
 if(tab===1)v.innerHTML=tree(ast)
 if(tab===2){
   const type=s=>s.type+s.dims.map(d=>"["+(d??"")+"]").join("")
   v.innerHTML="<table>"+table(["名称","类型","层级","位置 / 编号"],symbols.map(s=>[s.name,s.params?"("+s.params.map(type).join(", ")+") → "+s.type:(s.fixed?"const ":"")+type(s),s.level,s.id||"L"+s.line]))+"</table>"
 }
 if(tab===3)v.innerHTML="<pre>"+esc(tac).replace(/\b(function|global|end|ret|call|jmp|br|load|store|addr|alloc|label|trap|i2f|f2i)\b/g,"<b>$1</b>").replace(/(%\d+|L\d+)/g,"<em>$1</em>")+"</pre>"
 const count=document.createElement("span")
 count.textContent=[tokens.length+" 个单元",ast?.items.length+" 项顶层声明",symbols?.length+" 个符号",tac?.split("\n").length+" 行"][tab]
 $("meta").append(count)
}
function highlight(){
 $("lines").textContent=src.value.split("\n").map((_,i)=>i+1).join("\n")
 const re=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\b(?:int|void|float|const|if|else|while|return|continue|break)\b|\b[A-Za-z_]\w*(?=\s*\()|\b\d[\w.]*/g
 $("highlight").innerHTML=esc(src.value).replace(re,m=>'<span class="'+(m.startsWith("/")?"comment":/^\d/.test(m)?"num":/^(int|void|float|const|if|else|while|return|continue|break)$/.test(m)?"kw":"fn")+'">'+m+"</span>")+"\n"
 $("position").textContent=src.value.split("\n").length+" 行  ·  UTF-8"
 sync()
}
function sync(){
 $("lines").scrollTop=$("highlight").scrollTop=src.scrollTop
 $("highlight").scrollLeft=src.scrollLeft
}
function showResult(label,output,stats="",bad=false){
 $("badge").textContent=label;$("badge").className=bad?"bad":""
 $("output").textContent=output;$("stats").textContent=stats
}
function dirty(){
 record={};render();showResult("待运行","按 Ctrl + Enter 编译当前程序")
 $("save").disabled=true
}
function run(){
 const r=record={source:src.value,input:input.value}
 try{
   r.tokens=SysY.lex(src.value)
   r.ast=SysY.parse(r.tokens)
   const ir=SysY.generate(r.ast)
   r.symbols=ir.symbols;r.tac=SysY.format(ir)
   const result=r.result=SysY.run(ir,input.value)
   const calls=Array.from(ir.functions.keys()).filter(x=>x!=="main").map(x=>x+" × "+(result.calls[x]||0))
   showResult("✓ 运行成功",result.output||"（无标准输出）",[...calls,"执行 "+result.steps+" 步","返回值 "+result.exit].join("　·　"))
 }catch(e){
   r.error=e.message
   showResult(e.code==="A"?"词法错误":e.code==="B"?"语法错误":e.code?"语义错误":r.tac?"运行失败":"编译失败",e.message,"",true)
 }
 $("save").disabled=false;render()
}
// 公开样例大多压成一行，仅在编辑区为这些无注释程序添加换行。
function pretty(s){
 let depth=0,out=""
 const split=s.replace(/=\s*\{[^;]*;|\)\s*\{|[;}]/g,m=>m+"\n")
 for(const part of split.split("\n")){
   const line=part.trim()
   if(!line)continue
   if(line.endsWith("}"))depth--
   out+="    ".repeat(depth)+line+"\n"
   if(line.endsWith("{"))depth++
 }
 return out.trimEnd()
}
function loadCase(i,draft){
 select.value=i
 const t=cases[i]
 src.value=draft?.src??(i<10?pretty(t.src):t.src);input.value=draft?.input??t.input??""
 $("filename").textContent=t.name+".sy"
 src.scrollTop=src.scrollLeft=0
 highlight();run()
}
select.onchange=$("reset").onclick=()=>{
 tab=stage===3&&+select.value===15?2:lessons[stage].tab
 switchTab("#tabs button",tab)
 loadCase(+select.value)
}
src.onscroll=sync
src.oninput=()=>{highlight();dirty()}
input.oninput=dirty
src.onkeydown=e=>{
 if(e.key==="Tab"){e.preventDefault();src.setRangeText("    ",src.selectionStart,src.selectionEnd,"end");src.oninput()}
}
document.onkeydown=e=>{if(e.ctrlKey&&e.key==="Enter"&&!document.querySelector("section").hidden){e.preventDefault();run()}}
$("run").onclick=run
$("save").onclick=()=>{
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:"application/json"}))
 a.download=cases[select.value].name+".json";a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$("batch").onclick=()=>{
 let pass=0
 const rows=cases.map((t,i)=>{
   const expected=t.error?"诊断 "+t.error:JSON.stringify(t.output)+" / "+t.exit
   let actual
   try{
     let r=SysY.run(SysY.compile(t.src).ir,t.input)
     actual=JSON.stringify(r.output)+" / "+r.exit
   }catch(e){actual=e.code?"诊断 "+e.code:e.message}
   if(expected===actual)pass++
   return {i,stage:owner(t,i),cells:[title(t,i),"4."+(owner(t,i)+1),expected,actual,expected===actual?"✓ 通过":"失败"]}
 }).sort((a,b)=>a.stage-b.stage)
 $("results").innerHTML=table(["程序","分组","预期输出 / 返回值","实际结果","状态"],rows.map(r=>r.cells))
 document.querySelectorAll("#results tbody tr").forEach((row,i)=>{
   const b=document.createElement("button")
   const test=rows[i]
   b.textContent=test.cells[0];b.onclick=()=>{page(0);openStage(test.stage,test.i);window.scrollTo(0,0)}
   row.cells[0].replaceChildren(b)
   row.cells[4].style.color=test.cells[4]==="失败"?"#bf3232":"#06796b"
 })
 $("summary").textContent=pass+" / "+cases.length+" 通过　·　10 组公开程序，7 组自编程序，4 组共同分析，28 组错误诊断"
}
openStage(0)
