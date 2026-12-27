const fs=require("node:fs"),S=require("./compiler")
const [file,mode="run",inputFile]=process.argv.slice(2)
try{
  if(!file)throw Error("node cli.js 文件.sy [tokens|ast|symbols|tac|run] [输入.in]")
  const tokens=S.lex(fs.readFileSync(file,"utf8"))
  if(mode==="tokens")console.log(JSON.stringify(tokens,null,2))
  else{
    const ast=S.parse(tokens)
    if(mode==="ast")console.log(JSON.stringify(ast,null,2))
    else{
      const ir=S.generate(ast)
      if(mode==="symbols")console.log(JSON.stringify(ir.symbols,null,2))
      else if(mode==="tac")console.log(S.format(ir))
      else if(mode==="run"){
        const result=S.run(ir,inputFile?fs.readFileSync(inputFile,"utf8"):"")
        process.stdout.write(result.output)
        process.exitCode=result.exit&255
      }else throw Error("未知模式 "+mode)
    }
  }
}catch(e){console.error(e.message);process.exitCode=1}
