# 项目 4 · SysY2022 编译实验

## 现场演示

直接双击 **SysY实验室.html**，用新版 Edge 或 Chrome 打开。单文件可拷走演示，无需联网、启动服务或安装依赖。开发时打开 index.html，保留同目录的 JS 和 CSS。切换程序或重置会覆盖编辑内容，导出结果可先保存源码、输入和当前阶段结果。

点击顶部编号直接切换，或用「下一组」顺序演示。跨组切换保留各组当前草稿，刷新页面后恢复默认。

1. **4.1 规范与接口**。默认计算斐波那契数。输入 7 时输出 13，fib 调用 41 次。改为 8，按 Ctrl + Enter，输出 21。观察接口概览里的输入、输出与返回值。
2. **4.2 词法分析**。在 Token 表定位 010 与 0x3，查看数值 8 和 3。把 010 改成 09，观察 A 类错误。
3. **4.3 语法分析**。展开算术表达式的 Binary 节点，比较乘法与加法的层级。删除分号演示 B 类错误。
4. **4.4 语义与中间代码**。默认短路程序输出 0，tick 调用 0 次。把第一个条件的 0 改为 1 后重新运行，tick 调用 1 次，输出 99。切换「块作用域」看符号表，或用「二维数组」观察 addr、load 和 f2i。
5. **4.5 目标代码与优化**。默认输入 5，观察 5、12、17 三个中间值与 RV64 化简结果。改成 -5 后输出 7。

最后打开「测试中心」，点击「全部测试」。结果按 4.1 至 4.5 排列，点击程序名可跳回对应组。多组共用的程序在测试中心只统计一次。

### 复现与构建

在本文件所在目录执行。使用 Node.js 22.18.0，GCC 16.2.0 为可选对照工具。没有 npm 依赖。verify.js 会从原配套目录重建 cases.js 和 results.json，省略 --gcc 时只记录本项目检查。

```powershell
node verify.js --gcc
node ui.test.js
node build.js
$sample = Get-ChildItem -Recurse -Filter getint_demo.sy | Select-Object -First 1
node cli.js $sample.FullName tokens
node cli.js $sample.FullName ast
node cli.js $sample.FullName symbols
node cli.js $sample.FullName tac
node cli.js $sample.FullName run ($sample.FullName -replace '\.sy$','.in')
```

命令行前三个模式输出 JSON，tac 输出可读文本，run 只向标准输出写程序输出，进程状态取 main 返回值低 8 位。编译或执行失败向标准错误输出诊断，状态为 1。run 省略输入文件时使用空输入。

## 1　规范、计划与接口（4.1）

依据 v2.5 任务书、实验指南和配套运行库。采用手写 JavaScript 扫描器、递归下降解析器、带类型的三地址码与独立执行循环。按 2、2、2、5、3 学时安排规范、词法、语法、语义与 IR、共同分析。建议按词法、语法、语义、测试集成分工，交叉复核 4.5。实际姓名、日期、分工及提交记录由小组据实填写。

|覆盖项|实现和验证方法|正例或反例|
|---|---|---|
|F01 接口|compiler.js 导出 lex → parse → generate → format / run，compile 组合前四项|cli.js、下列七例|
|F02 扫描|位置、注释、八进制、十六进制、浮点数|lex1–7、numbers、location、A|
|F03 文法|表达式优先级、最近 else、声明、函数和块|priority、nested、B|
|F04 类型与作用域|常量表达式、转换、遮蔽|scope、conversion、E1、E2、E13|
|F05 分支|循环栈、短路副作用|odd_sum、short_circuit、循环外跳转|
|F06 调用|递归、参数和返回类型|factorial、fib、E3–6、E9–10|
|F07 数组|维数、下标、行优先访问|matrix、E7–8、E12|
|F08 初始化|全局零值、部分补零|global_zero、float_array、初始化超量|
|F09 整合|标签检查、执行与诊断|io_numbers、E11、results.json|
|F10 目标分析|人工跟踪与四组对照|rv_0、rv_5、rv_-5、rv_100|

### 自编程序与预期结果

#### arithmetic

输入 `""`，预期 stdout 为 `"19"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
const int scale = 010;
int main() {
    putint(scale * 2 + 0x3);
    return 0;
}
```

#### branch

输入 `"-8\n"`，预期 stdout 为 `"8"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
int main() {
    int x = getint();
    if (x < 0) putint(-x);
    else putint(x);
    return 0;
}
```

#### odd_sum

输入 `""`，预期 stdout 为 `"9"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
int main() {
    int i = 0, s = 0;
    while (1) {
        i = i + 1;
        if (i > 6) break;
        if (i % 2 == 0) continue;
        s = s + i;
    }
    putint(s);
    return 0;
}
```

#### fib

输入 `"7\n"`，预期 stdout 为 `"13\n"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

int main() {
    int n = getint();
    putint(fib(n));
    putch(10);
    return 0;
}
```

#### matrix

输入 `""`，预期 stdout 为 `"5"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
float diag(float a[][2]) {
    return a[0][0] + a[1][1];
}
int main() {
    float a[2][2] = {{2}, {0, 3.75}};
    int result = diag(a);
    putint(result);
    return 0;
}
```

#### scope

输入 `""`，预期 stdout 为 `"31"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
int x = 1;
int main() {
    { int x = 3; putint(x); }
    putint(x);
    return 0;
}
```

#### array_io

输入 `"3 5 8 9\n"`，预期 stdout 为 `"3: 5 8 9\n"`，退出码 0。解释执行与 GCC 参考执行均通过。

```c
int main() {
    int a[4];
    int n = getarray(a);
    putarray(n, a);
    return 0;
}
```

## 2　词法分析（4.2）

lex 用粘连正则从当前位置扫描。先处理空白和两类注释，关键字与完整标识符匹配，双字符运算符优先。浮点支持十进制 e/E 和十六进制 p/P，整数支持十、八、十六进制。Token 含 kind、text、line、col，数值另含 value，行列从 1 开始。未闭合块注释、非法字符或畸形数字触发 A，停止当前编译。results.json 的 lex1–7 保留完整词法记录，分别检查最小程序、常量数组、条件、循环、递归、浮点、数组访问。

## 3　语法分析（4.3）

parse 从顶层声明和函数开始，读取类型和名称后用左括号区分函数定义。块中可交替出现声明与语句。stmt 递归解析分支，else 由最近的未配对 if 消费。表达式以优先级爬升处理左结合，右操作数提高一级，前缀运算递归向右结合。下列为实现摘要，完整规则见 compiler.js。

```text
Program  ::= (Decl | Function)+
Function ::= (int | float | void) ID '(' [Param {',' Param}] ')' Block
Decl     ::= [const] (int | float) Def {',' Def} ';'
Def      ::= ID {'[' Exp ']'} ['=' Init]       // const 必须初始化
Init     ::= Exp | '{' [Init {',' Init}] '}'
Block    ::= '{' {Decl | Stmt} '}'
Stmt     ::= LVal '=' Exp ';' | [Exp] ';' | Block | if '(' Cond ')' Stmt [else Stmt]
           | while '(' Cond ')' Stmt | break ';' | continue ';' | return [Exp] ';'
Cond     ::= LAnd {'||' LAnd}
LAnd     ::= Eq {'&&' Eq}
Eq       ::= Rel {('==' | '!=') Rel}
Rel      ::= Exp {('<' | '>' | '<=' | '>=') Exp}
Exp      ::= Mul {('+' | '-') Mul}
Mul      ::= Unary {('*' | '/' | '%') Unary}
Unary    ::= ('+' | '-' | '!') Unary | '(' Exp ')' | Number | LVal | ID '(' [Exp {',' Exp}] ')'
```

Program.items 保存顶层节点，语句块含 items，Binary 有 left、op、right，Ref 保留所有下标。赋值左侧在生成阶段进一步检查。普通 Exp 不接受关系与逻辑二元运算。缺括号、分号或表达式时抛出 B 并定位首个无法匹配的 Token。

## 4　语义与三地址码（4.4）

1. 以 Map 栈表示作用域，当前层判重，由内向外查找。函数先登记签名再处理函数体，支持自递归，调用须已有声明。参数与函数最外层局部变量共享作用域，内层块可遮蔽。const 需要编译期值且不可直接改写。
2. int 按 32 位有符号数计算，float 用 Math.fround 舍入。混合算术提升到 float，赋值、传参和返回按目标类型转换。常数直接转换，动态值用 i2f 或 f2i，后者向零截断。余数要求整数。
3. generate 将类型检查和发射合并，出错不返回可执行 IR。global 在 main 前执行一次。@ 表示全局位置，$ 表示参数或局部位置，% 表示临时值，L 表示标签。alloc 分配，load 取值，store 写值，addr 基于起点、下标、元素步长和当前维上界取地址。br 根据非零跳转，jmp 无条件转移。函数内校验跳转标签，call 创建独立帧，ret 返回。run 执行指令对象，format 仅供阅读。
4. 数组形参第一维留空，后续维度参与检查。二维 float a[2][3] 的 a[i][j] 元素偏移为 3i+j，字节偏移为 4(3i+j)。全局和有初始化列表的对象先清零，再按行写入显式值。未初始化局部对象读取时报告运行错误。
5. && 左真才进入右侧，|| 左假才进入右侧。while 的 continue 回条件入口，break 去出口，嵌套循环取栈顶。

### 课程诊断映射

|类别|含义|
|---|---|
|1、2|变量未声明、重复声明|
|3、4|函数未定义、重复定义|
|5、6|调用变量、将函数名作为变量|
|7、8|非整数下标、下标超出声明维数|
|9、10|实参个数或类型错误、返回值不匹配|
|11、12|非法运算操作数、非法赋值或数组与标量混用|
|13|修改常量、循环外跳转、非法维度、初始化超量等|

### 动态证据与边界

- factorial 中 fact 调用 5 次，逐层返回 1、2、6、24、120。float_array 中两行分别为 [1.5,0,0]、[2.5,3,0]，输出 0x1.cp+2。short_circuit 两个右侧均跳过，调用记录没有 tick，输出 0。
- node verify.js --gcc 在本机通过 87 项检查。49 组工作台样例加 17 项专项检查，再加 21 组 GCC 参考。GCC 以 C11 和配套 sylib-mini.c 编译，返回非零即中止。首次对照 84/87，发现 MinGW 的 %a 在 float_array、conversion、io_numbers 多输出尾随零。仅在 GCC 对照中去掉十六进制尾数末端多余的零，保留 raw 与 exact。解释器对公开期望输出逐字符比较。
- ui.test.js 用模拟 DOM 检查交互逻辑，未验证实际浏览器排版。前端执行限制为 200 万步、累计分配 500 万个单元、调用深度 400，输出约 10 万字符。错误按首个问题报告，非 void 函数运行到末尾才触发缺返回值。未穷尽浮点舍入、溢出、未定义行为或全部外部测试。库覆盖配套十个函数，未实现 putf、计时和扩展语法。

## 5　目标代码和优化共同分析（4.5）

对照原目录「学生配套/共同分析45」中的源码、两份 TAC 和两份 RV64 汇编。输入 5 时，a0 带入 x=5，t1=x+0=5 对应 y，t2=3×4=12 对应 z，t3=t1+t2=17 由 a0 返回。TAC 临时名与物理寄存器名独立。

```text
高地址  旧 sp = 新 sp + 16
        12(sp)   4 字节填充
         8(sp)   z = 12
         4(sp)   y = 5
低地址   0(sp)   x = 5  ← 新 sp
```

入口 addi sp,sp,-16，保持 16 字节对齐。sw 保存 a0，lw 取到 t0，addiw 加零后写 y。两个 li 装入 3、4，mulw 得 12 并写 z。lw 取回 y、z 到 t0、t1，addw 写 a0，sp 加 16 恢复。ra 保存调用者返回地址，叶函数没有嵌套调用覆盖 ra，只用调用者保存寄存器，因此不用压栈保存 ra。

整数 x+0 可消去恒等运算，保留 x 的求值。3×4 的两个常量无副作用，结果可由 32 位整数表示，可按目标整数语义折叠。不能随意改变有符号溢出语义，浮点负零加正零可能改变符号，tick()×0 也不能直接丢弃调用。化简后 TAC 只做加 12 和返回。材料中的汇编由 14 条指令行缩至 addiw a0,a0,12 和 ret，减少三次存储、三次加载、栈调整和乘法等开销，未测量实际耗时。

若 t0=7、t1=2，addi t1,t0,0 执行后 t1=7，直接删除会保留 2。只有明确数据流和寄存器宽度后才能消除复制，addiw 还带有低 32 位符号扩展语义。

|输入|0|5|-5|100|
|---|---:|---:|---:|---:|
|预期、C 参考与本项目 IR 实测|12|17|7|112|

C 对照验证参考行为，解释执行检查本项目 IR，人工跟踪说明教材示例的数据流。汇编语法检查只能确认汇编器接受指令，目标机执行还需链接和运行环境。本次未做汇编器检查或 RV64 实机运行，未选做自行实现目标后端和优化。
