"use strict";
const SysY = (() => {
function fail(n,code,msg){
  throw Object.assign(new Error("Error type "+code+" at Line "+n.line+":"+n.col+" · "+msg),{code,line:n.line,col:n.col})
}
function number(s){
  if(!/^0x/i.test(s)) return +s
  let [m,e]=s.slice(2).split(/p/i), [a,b=""]=m.split(".")
  return parseInt(a+b,16)*2**((+e||0)-4*b.length)
}
function lex(source){
  const re=/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\/\*|[a-zA-Z_]\w*|0x(?:[\da-f]+\.?[\da-f]*|\.[\da-f]+)p[+-]?\d+|(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?|\d+e[+-]?\d+|0x[\da-f]+|0[0-7]*|[1-9]\d*|<=|>=|==|!=|&&|\|\||[+\-*/%=!<>(){}\[\],;]/iy
  let i=0,line=1,col=1,out=[]
  while(i<source.length){
    re.lastIndex=i
    const s=re.exec(source)?.[0], t={line,col,text:s}
    if(!s || s==="/*") fail(t,"A",s?"块注释未闭合":"非法字符 "+source[i])
    i+=s.length
    const parts=s.split("\n")
    line+=parts.length-1
    col=parts.length>1?parts.at(-1).length+1:col+s.length
    if(/^\s|^\/[/*]/.test(s)) continue
    if(/^[\d.]/.test(s)){
      if(/[\w.]/.test(source[i]||"")) fail(t,"A","非法数值")
      const float=/^0x/i.test(s)?/p/i.test(s):/[.e]/i.test(s)
      t.kind=float?"FLOAT_CONST":"INT_CONST"
      t.value=float?Math.fround(number(s)):/^0\d/.test(s)?parseInt(s,8):Number(s)
      if(!Number.isFinite(t.value)||(!float&&t.value>4294967295)) fail(t,"A","数值越界")
      if(!float)t.value|=0
    } else t.kind=/^(int|float|void|const|if|else|while|return|continue|break)$/.test(s)?s.toUpperCase():/^\w/.test(s)?"IDENT":"OP"
    out.push(t)
  }
  return [...out,{kind:"EOF",text:"<EOF>",line,col}]
}
function parse(tokens){
  let i=0
  const peek=()=>tokens[i],is=x=>peek().text===x,take=x=>is(x)&&tokens[i++]
  const need=x=>take(x)||fail(peek(),"B","需要 "+x+"，读到 "+peek().text)
  const id=()=>peek().kind==="IDENT"?tokens[i++]:fail(peek(),"B","需要标识符")
  const base=()=> (take("int")||need("float")).text
  const node=(kind,t,props={})=>({kind,line:t.line,col:t.col,...props})
  function list(item,end){
    let items=[]
    if(!take(end)){
      do {items.push(item())} while(take(","))
      need(end)
    }
    return items
  }
  const levels=["||","&&","== !=","< <= > >=","+ -","* / %"].map(x=>x.split(" "))
  function expr(min=4){
    let t=peek(),a
    if(take("(")){a=expr();need(")");a.grouped=true}
    else if(take("+")||take("-")||take("!"))a=node("Unary",t,{op:t.text,arg:expr(6)})
    else if(t.value!==undefined){i++;a=node("Number",t,{type:t.kind==="INT_CONST"?"int":"float",value:t.value})}
    else {
      let name=id().text
      if(take("("))a=node("Call",t,{name,args:list(()=>expr(),")")})
      else a=node("Ref",t,{name,indices:dims()})
    }
    for(;;){
      let op=peek(),p=levels.findIndex(l=>l.includes(op.text))
      if(p<min)return a
      i++;a=node("Binary",op,{op:op.text,left:a,right:expr(p+1)})
    }
  }
  function dims(){
    let d=[]
    while(take("[")){d.push(expr());need("]")}
    return d
  }
  function init(){
    const t=take("{")
    return t?node("List",t,{items:list(init,"}")}):expr()
  }
  function param(){
    let type=base(),t=id(),shape=[]
    if(take("[")){need("]");shape=[null,...dims()]}
    return node("Param",t,{name:t.text,type,shape})
  }
  function decl(top){
    let fixed=!!take("const"),type=top&&!fixed&&take("void")?"void":base(),t=id()
    if(top&&!fixed&&take("("))return [node("Function",t,{type,name:t.text,params:list(param,")"),body:block()})]
    if(type==="void")fail(t,"B","变量不能为 void")
    let defs=[]
    for(;;){
      let shape=dims(),value=(fixed?need("="):take("="))?init():null
      defs.push(node("Decl",t,{name:t.text,type,fixed,shape,value}))
      if(!take(","))break
      t=id()
    }
    need(";");return defs
  }
  function block(){
    let t=need("{"),items=[]
    while(!take("}")){
      if(is("const")||is("int")||is("float"))items.push(...decl(false))
      else items.push(stmt())
    }
    return node("Block",t,{items})
  }
  function stmt(){
    let t=peek(),s
    if(is("{"))return block()
    if(take("if")||take("while")){
      need("(");let test=expr(0);need(")")
      let body=stmt()
      return t.text==="while"?node("While",t,{test,body}):node("If",t,{test,body,alt:take("else")?stmt():null})
    }
    if(take("return"))s=node("Return",t,{value:is(";")?null:expr()})
    else if(take("break")||take("continue"))s=node(t.text,t)
    else {
      let arg=is(";")?null:expr()
      s=take("=")?node("Assign",t,{target:arg,value:expr()}):node("Expr",t,{arg})
    }
    need(";");return s
  }
  let items=[]
  while(peek().kind!=="EOF")items.push(...decl(true))
  if(!items.length)fail(peek(),"B","空编译单元")
  return node("Program",tokens[0],{items})
}

const size=d=>d.reduce((a,b)=>a*b,1)
const cast=(x,t)=>t==="int"?x|0:Math.fround(x)
function calc(op,x,y,type){
  switch(op){
    case "+":return x+y
    case "-":return x-y
    case "*":return type==="int"?Math.imul(x,y):x*y
    case "/":if(!y&&type==="int")throw Error("整数除零");return x/y
    case "%":if(!y)throw Error("整数取模除零");return x%y
    case "<":return +(x<y)
    case ">":return +(x>y)
    case "<=":return +(x<=y)
    case ">=":return +(x>=y)
    case "==":return +(x===y)
    case "!=":return +(x!==y)
    case "!":return +!x
    case "neg":return -x
    case "i2f":case "f2i":return x
    default:throw Error("未知运算 "+op)
  }
}
const library={
  getint:["int"],getch:["int"],getfloat:["float"],getarray:["int","int[]"],getfarray:["int","float[]"],
  putint:["void","int"],putch:["void","int"],putfloat:["void","float"],putarray:["void","int","int[]"],putfarray:["void","int","float[]"]
}
function generate(ast){
  const scopes=[new Map()],symbols=[],globals=[],functions=new Map(),loops=[]
  let code=globals,ret,serial=0
  const uid=p=>p+(++serial)
  const bind=(n,s)=>{
    if(scopes.at(-1).has(n.name))fail(n,s.params?4:2,"重复定义 "+n.name)
    scopes.at(-1).set(n.name,s)
    symbols.push({name:n.name,level:scopes.length-1,line:n.line,...s})
  }
  for(const [name,[type,...args]] of Object.entries(library)){
    scopes[0].set(name,{type,params:args.map(a=>({type:a.split("[")[0],dims:a.includes("[")?[null]:[]}))})
  }
  const lookup=n=>scopes.findLast(m=>m.has(n.name))?.get(n.name)
  const emit=(op,...args)=>code.push({op,args})
  function temp(type,op,...args){
    let v=uid("%")
    code.push({v,type,op,args})
    return v
  }
  function scalar(n,x,err=11){
    if(x.type==="void"||x.dims?.length)fail(n,err,"需要数值标量")
    return x
  }
  function convert(n,x,type,err=12){
    scalar(n,x,err)
    if(x.type===type)return x.v
    return typeof x.v==="number"?cast(x.v,type):temp(type,type==="int"?"f2i":"i2f",x.v)
  }
  function ref(n,constant=false){
    const s=lookup(n)
    if(!s)fail(n,1,"变量未声明 "+n.name)
    if(s.params)fail(n,6,"函数名不能作为变量 "+n.name)
    if(n.indices.length>s.dims.length)fail(n,8,"下标数量超过维数")
    if(constant&&!s.values)fail(n,13,"需要已定义的常量")
    let v=s.id,offset=0
    n.indices.forEach((arg,i)=>{
      const x=scalar(arg,expr(arg,constant),7)
      if(x.type!=="int")fail(arg,7,"下标必须为整数")
      const stride=size(s.dims.slice(i+1))
      if(constant){
        if(x.v<0||x.v>=s.dims[i])fail(arg,13,"常量下标越界")
        offset+=x.v*stride
      }else v=temp(s.type+"*","addr",v,x.v,stride,s.dims[i])
    })
    return {v:constant?(s.values.get(offset)??0):v,type:s.type,dims:s.dims.slice(n.indices.length),fixed:s.fixed}
  }
  function expr(n,c=false){
    switch(n.kind){
      case "Number":return {type:n.type,v:n.value}
      case "Ref":{
        let r=ref(n,c)
        if(!c&&!r.dims.length)r.v=temp(r.type,"load",r.v)
        return r
      }
      case "Call":{
        const f=lookup(n)
        if(!f)fail(n,3,"函数未定义 "+n.name)
        if(!f.params)fail(n,5,"变量不可调用 "+n.name)
        if(c)fail(n,13,"常量表达式不能调用函数")
        if(f.params.length!==n.args.length)fail(n,9,"实参数量错误 "+n.name)
        const args=n.args.map((a,i)=>{
          let x=expr(a),p=f.params[i]
          if(!p.dims.length)return convert(a,x,p.type,9)
          if(x.type!==p.type||x.dims?.length!==p.dims.length||p.dims.some((d,j)=>j&&d!==x.dims[j]))fail(a,9,"数组形参类型或维度不匹配")
          if(x.fixed&&["getarray","getfarray"].includes(n.name))fail(a,13,"不能写入常量数组")
          return x.v
        })
        if(f.type==="void"){emit("call",n.name,...args);return {type:"void"}}
        return {type:f.type,v:temp(f.type,"call",n.name,...args)}
      }
      case "Unary":{
        let x=scalar(n,expr(n.arg,c))
        if(n.op==="+")return x
        let type=n.op==="!"?"int":x.type,op=n.op==="-"?"neg":"!"
        return {type,v:c?cast(calc(op,x.v),type):temp(type,op,x.v)}
      }
      case "Binary":{
        let a=scalar(n,expr(n.left,c)),b=scalar(n,expr(n.right,c))
        let common=a.type==="float"||b.type==="float"?"float":"int"
        if(n.op==="%"&&common==="float")fail(n,11,"取模仅支持整数")
        let x=convert(n,a,common),y=convert(n,b,common)
        let type=/[<>=!]/.test(n.op)?"int":common
        if(c&&!y&&["/","%"].includes(n.op))fail(n,13,"常量表达式除零")
        return {type,v:c?cast(calc(n.op,x,y,type),type):temp(type,n.op,x,y)}
      }
    }
  }
  function shape(n){
    const d=n.shape.map(a=>{
      if(!a)return null
      let x=scalar(a,expr(a,true),13)
      if(x.type!=="int"||x.v<=0)fail(a,13,"维度须为正整数常量")
      return x.v
    })
    if(size(d.filter(Boolean))>536870911)fail(n,13,"数组过大")
    return d
  }
  function declare(n){
    const global=scopes.length===1,dims=shape(n),id=uid(global?"@":"$")+"_"+n.name
    let s={type:n.type,dims,id,fixed:n.fixed},values=new Map()
    bind(n,s)
    emit("alloc",id,n.type,size(dims),global||!!n.value?"zero":"undef")
    function init(a,depth,start){
      if(a.kind!=="List"){
        let v=convert(a,expr(a,global||n.fixed),n.type)
        values.set(start,v)
        emit("store",v,id,start)
        return
      }
      let pos=start,end=start+size(dims.slice(depth))
      for(const child of a.items){
        if(pos>=end)fail(child,13,"初始化元素过多")
        if(child.kind==="List"){
          let next=depth+1
          while(next<dims.length&&(pos-start)%size(dims.slice(next)))next++
          init(child,next,pos)
          pos+=size(dims.slice(next))
        }else{init(child,dims.length,pos);pos++}
      }
    }
    if(n.value){
      if(dims.length&&n.value.kind!=="List")fail(n,12,"数组需要列表初始化")
      init(n.value,0,0)
    }
    if(n.fixed)s.values=values
  }

  function cond(n,yes,no){
    if(n.op==="&&"||n.op==="||"){
      const mid=uid("L"),and=n.op==="&&"
      cond(n.left,and?mid:yes,and?no:mid)
      emit("label",mid);cond(n.right,yes,no)
    }else emit("br",scalar(n,expr(n)).v,yes,no)
  }
  function statement(n){
    switch(n.kind){
      case "Block":scopes.push(new Map());n.items.forEach(statement);scopes.pop();break
      case "Decl":declare(n);break
      case "Expr":if(n.arg)expr(n.arg);break
      case "Assign":{
        if(n.target?.kind!=="Ref"||n.target.grouped)fail(n,12,"非法赋值目标")
        let x=ref(n.target)
        if(x.fixed)fail(n,13,"不能修改常量")
        if(x.dims.length)fail(n,12,"不能对数组整体赋值")
        emit("store",convert(n,expr(n.value),x.type),x.v,0);break
      }
      case "Return":
        if((ret==="void")!==!n.value)fail(n,10,"返回值与函数声明不匹配")
        emit("ret",...(n.value?[convert(n,expr(n.value),ret,10)]:[]));break
      case "If":{
        let yes=uid("L"),no=uid("L"),end=uid("L")
        cond(n.test,yes,no);emit("label",yes);statement(n.body)
        emit("jmp",end);emit("label",no);if(n.alt)statement(n.alt)
        emit("label",end);break
      }
      case "While":{
        let head=uid("L"),body=uid("L"),end=uid("L")
        loops.push({break:end,continue:head})
        emit("label",head);cond(n.test,body,end);emit("label",body)
        statement(n.body);emit("jmp",head);emit("label",end);loops.pop();break
      }
      case "continue":case "break":
        if(!loops.length)fail(n,13,n.kind+" 只能用于循环")
        emit("jmp",loops.at(-1)[n.kind])
    }
  }
  for(const n of ast.items){
    if(n.kind==="Decl"){declare(n);continue}
    let params=n.params.map(p=>({type:p.type,dims:shape(p),id:uid("$")+"_"+p.name}))
    bind(n,{type:n.type,params})
    scopes.push(new Map())
    params.forEach((s,i)=>n.params[i]&&bind(n.params[i],s))
    code=[];ret=n.type
    n.body.items.forEach(statement)
    if(code.at(-1)?.op!=="ret"){
      if(ret==="void")emit("ret")
      else emit("trap","缺少返回值")
    }
    const labels=new Map()
    code.forEach(({op,args},i)=>{if(op==="label")labels.set(args[0],i)})
    for(const {op,args} of code){
      if(op==="br"||op==="jmp")for(const l of args.slice(op==="br"?1:0))if(!labels.has(l))throw Error("未定义标签 "+l)
    }
    functions.set(n.name,{params,code,labels,type:ret})
    scopes.pop();code=globals
  }
  const main=functions.get("main")
  if(!main||main.type!=="int"||main.params.length)fail(ast,13,"需要 int main()")
  return {globals,functions,symbols}
}
function format(ir){
  const lines=code=>code.map(({op,args,v,type})=>op==="label"?args[0]+":":"  "+(v?v+":"+type+" = ":"")+op+" "+args.map(x=>x??"?").join(", ")).join("\n")
  return ["global\n"+lines(ir.globals),...Array.from(ir.functions,([name,f])=>
    "function "+name+"("+f.params.map(p=>p.id+":"+p.type+p.dims.map(d=>"["+(d??"")+"]").join("")).join(", ")+") → "+f.type+"\n"+lines(f.code)+"\nend")].join("\n\n")
}
function hex(x){
  if(!Number.isFinite(x))return String(x)
  if(!x)return (Object.is(x,-0)?"-":"")+"0x0p+0"
  let e=Math.floor(Math.log2(Math.abs(x)))
  return (x<0?"-":"")+"0x"+(Math.abs(x)/2**e).toString(16)+"p"+(e>=0?"+":"")+e
}
function run(ir,input=""){
  let output="",steps=0,cursor=0,cells=0
  const global=new Map(),counts=new Map()
  function read(float){
    const re=float?/\s*[+-]?(?:0x[\da-f.]+p[+-]?\d+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy:/\s*[+-]?\d+/y
    re.lastIndex=cursor
    let m=re.exec(input)
    if(!m)throw Error("请输入有效的 "+(float?"float":"int")+" 数据")
    cursor=re.lastIndex
    let s=m[0].trim()
    return float?Math.fround((s.startsWith("-")?-1:1)*number(s.replace(/^[+-]/,""))):Number(s)|0
  }
  function index(p,i){
    if(i<0||p.offset+i>=p.data.length)throw Error("内存访问越界")
    return p.offset+i
  }
  function load(p,i){
    let v=p.data[index(p,i)]
    if(v===undefined)throw Error("读取未初始化的局部变量")
    return v
  }
  function io(name,a,b){
    switch(name){
      case "getint":return read(false)
      case "getfloat":return read(true)
      case "getch":return cursor<input.length?input.charCodeAt(cursor++):-1
      case "getarray":case "getfarray":{
        let n=read(false)
        for(let i=0;i<n;i++)a.data[index(a,i)]=read(name==="getfarray")
        return n
      }
      case "putarray":case "putfarray":
        output+=a+":"
        for(let i=0;i<a;i++){
          const v=load(b,i)
          output+=" "+(name==="putarray"?v:hex(v))
          if(output.length>100000)throw Error("输出过长")
        }
        output+="\n";break
      case "putint":output+=a;break
      case "putfloat":output+=hex(a);break
      case "putch":output+=String.fromCharCode(a&255)
    }
  }
  function execute(f,args,depth){
    if(depth>400)throw Error("超过递归深度限制")
    const env=depth?new Map():global
    f.params.forEach((p,i)=>env.set(p.id,p.dims.length?args[i]:{data:[args[i]],offset:0}))
    const val=x=>typeof x==="string"?(x.startsWith("@")?global:env).get(x):x
    for(let pc=0;pc<f.code.length;pc++){
      if(++steps>2000000||output.length>100000)throw Error("超过演示执行限制")
      const {op,args:a,v,type}=f.code[pc]
      let [x,y,z,w]=a,r
      switch(op){
        case "alloc":{
          if((cells+=z)>5000000)throw Error("超过演示内存限制")
          let data=new Array(z)
          if(w==="zero")data.fill(0)
          env.set(x,{data,offset:0});break
        }
        case "addr":{
          let p=val(x),i=val(y)
          if(i<0||(w!==null&&i>=w))throw Error("数组下标越界 "+i)
          r={data:p.data,offset:index(p,i*z)};break
        }
        case "store":{let p=val(y);p.data[index(p,z)]=val(x);break}
        case "load":r=load(val(x),0);break
        case "call":{
          let argv=a.slice(1).map(val)
          counts.set(x,(counts.get(x)||0)+1)
          r=ir.functions.has(x)?execute(ir.functions.get(x),argv,depth+1):io(x,...argv);break
        }
        case "label":break
        case "jmp":pc=f.labels.get(x);break
        case "br":pc=f.labels.get(val(x)?y:z);break
        case "ret":return val(x)
        case "trap":throw Error(x)
        default:r=cast(calc(op,val(x),val(y),type),type)
      }
      if(v)env.set(v,r)
    }
  }
  execute({code:ir.globals,params:[]},[],0)
  let exit=execute(ir.functions.get("main"),[],1)
  return {exit,output,steps,calls:Object.fromEntries(counts)}
}
function compile(src){
  const tokens=lex(src),ast=parse(tokens),ir=generate(ast)
  return {tokens,ast,ir,tac:format(ir)}
}
return {lex,parse,generate,format,run,compile}
})()
if(typeof module!=="undefined")module.exports=SysY
