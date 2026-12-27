const S=require("./compiler"),fs=require("node:fs"),cp=require("node:child_process"),path=require("node:path")
const root=fs.globSync("*/学生配套")[0], read=p=>fs.readFileSync(root+"/"+p,"utf8").replace(/\r\n/g,"\n")
const tests=JSON.parse(read("cases.json")).map(({name,exit})=>{
  const get=ext=>read("testbench/testcases/student/"+name+"."+ext)
  return {name,src:get("sy"),input:get("in"),output:get("out"),exit}
})
const custom=[
["arithmetic","", "19",0, "const int scale = 010;\nint main() {\n    putint(scale * 2 + 0x3);\n    return 0;\n}"],
["branch","-8\n","8",0,"int main() {\n    int x = getint();\n    if (x < 0) putint(-x);\n    else putint(x);\n    return 0;\n}"],
["odd_sum","","9",0,"int main() {\n    int i = 0, s = 0;\n    while (1) {\n        i = i + 1;\n        if (i > 6) break;\n        if (i % 2 == 0) continue;\n        s = s + i;\n    }\n    putint(s);\n    return 0;\n}"],
["fib","7\n","13\n",0,"int fib(int n) {\n    if (n <= 1) return n;\n    return fib(n - 1) + fib(n - 2);\n}\n\nint main() {\n    int n = getint();\n    putint(fib(n));\n    putch(10);\n    return 0;\n}"],
["matrix","","5",0,"float diag(float a[][2]) {\n    return a[0][0] + a[1][1];\n}\nint main() {\n    float a[2][2] = {{2}, {0, 3.75}};\n    int result = diag(a);\n    putint(result);\n    return 0;\n}"],
["scope","","31",0,"int x = 1;\nint main() {\n    { int x = 3; putint(x); }\n    putint(x);\n    return 0;\n}"],
["array_io","3 5 8 9\n","3: 5 8 9\n",0,"int main() {\n    int a[4];\n    int n = getarray(a);\n    putarray(n, a);\n    return 0;\n}"]
]
for(const [name,input,output,exit,src] of custom)tests.push({name,input,output,exit,src})
for(const x of [0,5,-5,100])tests.push({name:"rv_"+x,input:x+"\n",output:x+12+"\n",exit:0,src:read("共同分析45/source.sy")})
const errors=[
 "x=1;","int x,x;","absent();","int f(){return 0;} int f(){return 1;} int main(){return 0;}",
 "int x; x();","putint(putch);","int a[2]; a[1.5]=0;","int x; x[0]=1;","putint();",
 "void f(){return 1;} int main(){return 0;}","int x=putch(65)+1;","int a[2]; a=1;","const int x=1; x=2;"
]
for(const [i,s] of errors.entries())tests.push({name:"E"+(i+1),error:i+1,src:s.includes("main")?s:"int main() {\n    "+s+"\n    return 0;\n}"})
for(const [error,s] of [["A","@"],["A","/*"],["A","09;"],["A","1e+;"],["A","4294967296;"],["B","int x=;"],["B","int a[2;"],["B","int x"],["B","int x=1<2;"],[13,"break;"],[13,"continue;"],[13,"int a[0];"],[13,"int n=3;int a[n];"],[13,"int a[1]={1,2};"],[9,"int a[2];getfarray(a);"]])
 tests.push({name:"negative_"+tests.length,src:"int main(){\n    "+s+"\n    return 0;\n}",error})
fs.writeFileSync("cases.js","const cases = "+JSON.stringify(tests,null,2)+"\n")
const records=[]
function check(name,expected,actual,extra={}){
  const pass=JSON.stringify(expected)===JSON.stringify(actual)
  records.push({name,expected,actual,pass,...extra})
  if(!pass){console.error(name,expected,actual);process.exitCode=1}
}
for(const t of tests){
  try{
    const {ir}=S.compile(t.src),r=S.run(ir,t.input)
    check(t.name,t.error??[t.output,t.exit],[r.output,r.exit],{input:t.input,steps:r.steps,calls:r.calls})
    if(t.name==="short_circuit")check("tick",0,r.calls.tick??0)
  }catch(e){check(t.name,t.error??"成功",e.code??e.message,{message:e.message})}
}
const lexCases=["int main(){return 0;}","const int N=10;int a[N];","if(x>0)y=1;else y=-1;","while(i<100)i=i+1;",tests[0].src,"float p=3.14;float q=1e2;float r=0x1.8p+1;","int x[10];x[0]=1;x[9]=100;"]
lexCases.forEach((s,i)=>{
 const ts=S.lex(s).slice(0,-1)
 check("lex"+(i+1),s.replace(/\s/g,""),ts.map(t=>t.text).join(""),{tokens:ts})
})
check("numbers",[3.140000104904175,100,3],S.lex(lexCases[5]).filter(t=>t.value!=null).map(t=>t.value))
check("location",[3,2],((t)=>[t.line,t.col])(S.lex("//a\n/*b*/\n x")[0]))
for(const [name,s,exit] of [["minimal","return 0;",0],["assign","int a,b;a=1;b=2;return a+b;",3],["else","int x=1,y;if(x>0)y=1;else y=2;return y;",1],["while","int i=0;while(i<10)i=i+1;return i;",10],["nested","if(1)if(0)return 1;else return 2;return 3;",2],["priority","return 8-3-1+2*3;",10],["array","float a[2][3]={{1.5},{2.5}};return a[1][0];",2]]){
 const {ir,ast}=S.compile("int main(){"+s+"}")
 check(name,exit,S.run(ir).exit,{ast})
}
let gcc
if(process.argv.includes("--gcc")){
 const dir=fs.mkdtempSync(path.join(require("os").tmpdir(),"sy-check-"))
 const exec=(cmd,args,input="")=>{
   let r=cp.spawnSync(cmd,args,{cwd:dir,input,encoding:"utf8",timeout:15000,windowsHide:true})
   if(r.error||r.status)throw r.error||Error(r.stderr+" "+r.status)
   return r.stdout.replace(/\r\n/g,"\n")
 }
 gcc=exec("gcc",["--version"]).split("\n")[0]
 for(const p of ["sylib.h","sylib-mini.c"])fs.writeFileSync(path.join(dir,p),read(p))
 for(const t of tests.filter(t=>!t.error)){
   fs.writeFileSync(path.join(dir,"example.c"),t.src)
   exec("gcc",["-std=c11","-include","sylib.h","example.c","sylib-mini.c","-o","test.exe"])
   const raw=exec(path.join(dir,"test.exe"),[],t.input)
   const normalized=raw.replace(/(0x[\da-f]+\.[\da-f]*?)0+(?=p)/gi,"$1").replace(/\.p/g,"p")
   check("gcc/"+t.name,[t.output,t.exit],[normalized,0],{raw,exact:raw===t.output})
 }
}
fs.writeFileSync("results.json",JSON.stringify({node:process.version,gcc,records},null,2))
console.log(records.filter(x=>x.pass).length+"/"+records.length,gcc||"IR only")
