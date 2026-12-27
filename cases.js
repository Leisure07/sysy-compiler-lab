const cases = [
  {
    "name": "factorial",
    "src": "int fact(int n){if(n<=1)return 1;return n*fact(n-1);} int main(){putint(fact(5));putch(10);return 0;}\n",
    "input": "",
    "output": "120\n",
    "exit": 0
  },
  {
    "name": "sum_array",
    "src": "int main(){int a[5]={1,2,3,4,5};int i=0,s=0;while(i<5){s=s+a[i];i=i+1;}putint(s);putch(10);return 0;}\n",
    "input": "",
    "output": "15\n",
    "exit": 0
  },
  {
    "name": "max_min",
    "src": "int main(){int a[5]={1,2,3,4,5};int i=1,m=1,n=1;while(i<5){if(a[i]>m)m=a[i];if(a[i]<n)n=a[i];i=i+1;}putint(m);putch(32);putint(n);putch(10);return 0;}\n",
    "input": "",
    "output": "5 1\n",
    "exit": 0
  },
  {
    "name": "getint_demo",
    "src": "int fact(int n){if(n<=1)return 1;return n*fact(n-1);} int main(){putint(fact(getint()));putch(10);return 0;}\n",
    "input": "6\n",
    "output": "720\n",
    "exit": 0
  },
  {
    "name": "float_array",
    "src": "float sum(float a[][3],int n){int i=0,j;float s=0;while(i<n){j=0;while(j<3){s=s+a[i][j];j=j+1;}i=i+1;}return s;} int main(){float a[2][3]={{1.5},{2.5,3}};float x=sum(a,2);putfloat(x);putch(10);return 0;}\n",
    "input": "",
    "output": "0x1.cp+2\n",
    "exit": 0
  },
  {
    "name": "short_circuit",
    "src": "int count; int tick(){count=count+1;return 1;} int main(){count=0;if(0 && tick())count=99;if(1 || tick()){}putint(count);putch(10);return 0;}\n",
    "input": "",
    "output": "0\n",
    "exit": 0
  },
  {
    "name": "global_zero",
    "src": "int x; int y; int main(){y=x+1;putint(y);putch(10);return 0;}\n",
    "input": "",
    "output": "1\n",
    "exit": 0
  },
  {
    "name": "conversion",
    "src": "int main(){float f=3;int i=1.75;putfloat(f+2);putch(32);putint(i);putch(10);return 0;}\n",
    "input": "",
    "output": "0x1.4p+2 1\n",
    "exit": 0
  },
  {
    "name": "io_numbers",
    "src": "int main(){float a[3];int n=getfarray(a);putfarray(n,a);return 0;}\n",
    "input": "3 1e2 0x1.8p+1 -2.5\n",
    "output": "3: 0x1.9p+6 0x1.8p+1 -0x1.4p+1\n",
    "exit": 0
  },
  {
    "name": "const_break",
    "src": "const int N=5;int main(){int i=0,s=0;while(i<N){i=i+1;if(i==2)continue;if(i==5)break;s=s+i;}putint(s);putch(10);return 0;}\n",
    "input": "",
    "output": "8\n",
    "exit": 0
  },
  {
    "name": "arithmetic",
    "input": "",
    "output": "19",
    "exit": 0,
    "src": "const int scale = 010;\nint main() {\n    putint(scale * 2 + 0x3);\n    return 0;\n}"
  },
  {
    "name": "branch",
    "input": "-8\n",
    "output": "8",
    "exit": 0,
    "src": "int main() {\n    int x = getint();\n    if (x < 0) putint(-x);\n    else putint(x);\n    return 0;\n}"
  },
  {
    "name": "odd_sum",
    "input": "",
    "output": "9",
    "exit": 0,
    "src": "int main() {\n    int i = 0, s = 0;\n    while (1) {\n        i = i + 1;\n        if (i > 6) break;\n        if (i % 2 == 0) continue;\n        s = s + i;\n    }\n    putint(s);\n    return 0;\n}"
  },
  {
    "name": "fib",
    "input": "7\n",
    "output": "13\n",
    "exit": 0,
    "src": "int fib(int n) {\n    if (n <= 1) return n;\n    return fib(n - 1) + fib(n - 2);\n}\n\nint main() {\n    int n = getint();\n    putint(fib(n));\n    putch(10);\n    return 0;\n}"
  },
  {
    "name": "matrix",
    "input": "",
    "output": "5",
    "exit": 0,
    "src": "float diag(float a[][2]) {\n    return a[0][0] + a[1][1];\n}\nint main() {\n    float a[2][2] = {{2}, {0, 3.75}};\n    int result = diag(a);\n    putint(result);\n    return 0;\n}"
  },
  {
    "name": "scope",
    "input": "",
    "output": "31",
    "exit": 0,
    "src": "int x = 1;\nint main() {\n    { int x = 3; putint(x); }\n    putint(x);\n    return 0;\n}"
  },
  {
    "name": "array_io",
    "input": "3 5 8 9\n",
    "output": "3: 5 8 9\n",
    "exit": 0,
    "src": "int main() {\n    int a[4];\n    int n = getarray(a);\n    putarray(n, a);\n    return 0;\n}"
  },
  {
    "name": "rv_0",
    "input": "0\n",
    "output": "12\n",
    "exit": 0,
    "src": "int f(int x) {\n    int y = x + 0;\n    int z = 3 * 4;\n    return y + z;\n}\nint main() {\n    int x = getint();\n    putint(f(x));\n    putch(10);\n    return 0;\n}\n"
  },
  {
    "name": "rv_5",
    "input": "5\n",
    "output": "17\n",
    "exit": 0,
    "src": "int f(int x) {\n    int y = x + 0;\n    int z = 3 * 4;\n    return y + z;\n}\nint main() {\n    int x = getint();\n    putint(f(x));\n    putch(10);\n    return 0;\n}\n"
  },
  {
    "name": "rv_-5",
    "input": "-5\n",
    "output": "7\n",
    "exit": 0,
    "src": "int f(int x) {\n    int y = x + 0;\n    int z = 3 * 4;\n    return y + z;\n}\nint main() {\n    int x = getint();\n    putint(f(x));\n    putch(10);\n    return 0;\n}\n"
  },
  {
    "name": "rv_100",
    "input": "100\n",
    "output": "112\n",
    "exit": 0,
    "src": "int f(int x) {\n    int y = x + 0;\n    int z = 3 * 4;\n    return y + z;\n}\nint main() {\n    int x = getint();\n    putint(f(x));\n    putch(10);\n    return 0;\n}\n"
  },
  {
    "name": "E1",
    "error": 1,
    "src": "int main() {\n    x=1;\n    return 0;\n}"
  },
  {
    "name": "E2",
    "error": 2,
    "src": "int main() {\n    int x,x;\n    return 0;\n}"
  },
  {
    "name": "E3",
    "error": 3,
    "src": "int main() {\n    absent();\n    return 0;\n}"
  },
  {
    "name": "E4",
    "error": 4,
    "src": "int f(){return 0;} int f(){return 1;} int main(){return 0;}"
  },
  {
    "name": "E5",
    "error": 5,
    "src": "int main() {\n    int x; x();\n    return 0;\n}"
  },
  {
    "name": "E6",
    "error": 6,
    "src": "int main() {\n    putint(putch);\n    return 0;\n}"
  },
  {
    "name": "E7",
    "error": 7,
    "src": "int main() {\n    int a[2]; a[1.5]=0;\n    return 0;\n}"
  },
  {
    "name": "E8",
    "error": 8,
    "src": "int main() {\n    int x; x[0]=1;\n    return 0;\n}"
  },
  {
    "name": "E9",
    "error": 9,
    "src": "int main() {\n    putint();\n    return 0;\n}"
  },
  {
    "name": "E10",
    "error": 10,
    "src": "void f(){return 1;} int main(){return 0;}"
  },
  {
    "name": "E11",
    "error": 11,
    "src": "int main() {\n    int x=putch(65)+1;\n    return 0;\n}"
  },
  {
    "name": "E12",
    "error": 12,
    "src": "int main() {\n    int a[2]; a=1;\n    return 0;\n}"
  },
  {
    "name": "E13",
    "error": 13,
    "src": "int main() {\n    const int x=1; x=2;\n    return 0;\n}"
  },
  {
    "name": "negative_34",
    "src": "int main(){\n    @\n    return 0;\n}",
    "error": "A"
  },
  {
    "name": "negative_35",
    "src": "int main(){\n    /*\n    return 0;\n}",
    "error": "A"
  },
  {
    "name": "negative_36",
    "src": "int main(){\n    09;\n    return 0;\n}",
    "error": "A"
  },
  {
    "name": "negative_37",
    "src": "int main(){\n    1e+;\n    return 0;\n}",
    "error": "A"
  },
  {
    "name": "negative_38",
    "src": "int main(){\n    4294967296;\n    return 0;\n}",
    "error": "A"
  },
  {
    "name": "negative_39",
    "src": "int main(){\n    int x=;\n    return 0;\n}",
    "error": "B"
  },
  {
    "name": "negative_40",
    "src": "int main(){\n    int a[2;\n    return 0;\n}",
    "error": "B"
  },
  {
    "name": "negative_41",
    "src": "int main(){\n    int x\n    return 0;\n}",
    "error": "B"
  },
  {
    "name": "negative_42",
    "src": "int main(){\n    int x=1<2;\n    return 0;\n}",
    "error": "B"
  },
  {
    "name": "negative_43",
    "src": "int main(){\n    break;\n    return 0;\n}",
    "error": 13
  },
  {
    "name": "negative_44",
    "src": "int main(){\n    continue;\n    return 0;\n}",
    "error": 13
  },
  {
    "name": "negative_45",
    "src": "int main(){\n    int a[0];\n    return 0;\n}",
    "error": 13
  },
  {
    "name": "negative_46",
    "src": "int main(){\n    int n=3;int a[n];\n    return 0;\n}",
    "error": 13
  },
  {
    "name": "negative_47",
    "src": "int main(){\n    int a[1]={1,2};\n    return 0;\n}",
    "error": 13
  },
  {
    "name": "negative_48",
    "src": "int main(){\n    int a[2];getfarray(a);\n    return 0;\n}",
    "error": 9
  }
]
