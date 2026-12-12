# 投资定理：一个关于投资的形式化命题库

[在线使用](https://wanglu2016.github.io/investment-theorems/) · [离线网页](https://github.com/wanglu2016/investment-theorems/raw/refs/heads/main/docs/index.html) · [源码与验证程序](https://wanglu2016.github.io/investment-theorems/investment-theorems.zip) · [命题 JSON](data/book.json)

**这句话在什么条件下成立？拿掉哪个条件，就能构造反例？** 这两个问题是这个项目的起点。

解压后直接打开 index.html。代码仓库中则打开 docs/index.html。界面、实验、命题、验证快照和历史汇总都能离线使用。浏览器不会上传试算数据。下载菜单可导出全部命题，单条命题中可导出所选前提对应的 SMT-LIB 文件。

## 从这里开始

[命题库](https://wanglu2016.github.io/investment-theorems/#R01) · [自己出题](https://wanglu2016.github.io/investment-theorems/#lab-order) · [A 股实证](https://wanglu2016.github.io/investment-theorems/#hist-profit) · [验证记录](https://wanglu2016.github.io/investment-theorems/#check)

- R02「两只都涨，调仓也能多赚吗？」先去掉“两只每期都上涨”，结论仍成立。再去掉“第二期 B 跑赢 A”，可以同时构造成立例和反例。保留初始双持仓和两期严格相反的强弱顺序即可。
- C01「99.8% 的排序准确率，能买到最差五只吗？」依次读 C02、C03，再在排名实验里将错误对数从 25 降到 8。前五名的最低命中数会从 0 提高到 3。
- R07「五股组合的平均调仓效果是两股的几倍？」在相同股票池取遍等权子集，两期之间只恢复一次等权，无摩擦，五股组合的**平均差额**恒为两股组合的 1.6 倍。包括两者都为负或都为零的情形。打开 A 股实证观察符号怎样随年份改变。
- I04 与 I06，查看“利润先知”。即便先知道未来利润是否上升，跑赢同样本仍可能亏钱。缺失报表的影响可以用两次排序扫描定界，详见 [研究说明](research/oracle.md)。

## 证据怎样分层

| 类别 | 如何复核 | 范围 |
|---|---|---|
| 条件命题 | Z3 判定实数公式，逐条提供 SMT-LIB | 27 条，19 证成、2 证否、6 未决 |
| 去掉前提 | 对每条命题枚举全部前提子集 | 114 组，228 次正反判定，另有 205 个可行示例 |
| 自己出题 | 两期各自枚举 A、B 与零的 13 种弱序 | 169 种顺序类型，限两股、等权、无摩擦 |
| 模拟 | 固定种子、对照二项分布 | 指定的假设世界 |
| 实证 | 从固定版本的 A 股数据复算 | 有限样本，不外推未来 |

记固定模型和选定条件为 F，目标为 G。依次检查 F ∧ G 和 F ∧ ¬G 是否有解。只有前者有解时证成，只有后者有解时证否，两者都有解时未决，两者都无解时前提冲突。未决已经得到两种相反情形。求解器超时或返回 unknown 会使构建报错。极小前提组相对于本题的固定模型和可选条件，按集合包含关系取极小，可能不唯一。

网页使用已计算的快照。两个查询的 sat/unsat 可以分别通过脚本或导出的 .smt2 复查。结果依赖 Z3 的正确性。项目没有提供独立证明内核检验过的证明项。自然语言与公式是否一致仍需审读。R07 与 C01 至 C03 的组合计数由正文给出，再把推得的关系送入代数验证。I06 验证单步交换，迭代取极值的推理见研究说明。对这些命题还提供有限规模的穷举回归测试。

## 运行与扩充

建议 Python 3.10 或更高版本、Node.js 18 或更高版本、Z3 命令行或系统可发现的 libz3。无需联网或安装前端依赖即可浏览。仓库根目录运行以下命令。

```sh
python3 proof/verify.py
python3 tests/check.py
node tests/math.cjs
python3 tools/build.py
```

- 在 [proof/catalog.py](proof/catalog.py) 用 add 增加命题。填写变量、定义、固定条件、可选条件、结论、预期判定、可读推导、边界和关联编号。同步填写 targets 中的待判结论。计数类命题另需说明整数语义和可实现性。
- [proof/verify.py](proof/verify.py) 生成 data/book.json 和 proof/smt。对计数题优先产生可实现的整数示例。用位掩码编号前提组合，最低位对应第一项，最后一项结果保留所有条件。
- [tests/check.py](tests/check.py) 复核极小条件、关联编号、历史表和当前版本计数，再运行 [proof/check_examples.py](proof/check_examples.py) 核验每组实例与小规模穷举。增加新题后核对并更新版本计数，换章时同步修改 web/app.js 中的分组和实验映射。
- [web/math.js](web/math.js) 存放独立计算函数。web/app.js 管理检索、推演、实验与历史表。构建产物是 docs/index.html 与 docs/investment-theorems.zip，重新构建后请打开 docs 中的新版。
- 统计结果保存在 data/history.json 与 data/oracle.json。原始行情不在源码包内。使用 [A股疆域图固定快照](https://github.com/wanglu2016/agu-jiangyu/tree/669aa39e3fb2939f4d1f6f22e5ecca5651754472) 的根目录，脚本只读取 assets 下的文件。可以一次核验两份汇总，也可以分别查看重新计算的 JSON。

```sh
python3 tests/check.py /path/to/agu-jiangyu
python3 research/history.py /path/to/agu-jiangyu
python3 research/oracle.py /path/to/agu-jiangyu
```

## 实证口径

调仓的 11 个两年窗口从 2013 至 2023 年末分别开始。以年末含分红复权指数计算，按原库编码精度处理并列。严格反序数用树状数组计数。组合共享股票，年度窗口重叠，不能视作相互独立。主样本需要在调仓日仍符合条件，另设仅起点合格、终点仍在图两种对照。退出后沿用最后估值，实际调仓未必可成交。

行业份额以 2002 年 1 月为初始记录，在 30 个行业追踪至 2026 年 10 月。比较门槛为 3%，要求有后续 24 个月数据。月度市值占比与持有期收益含义不同。另一个实验固定 2021 年 7 月行情，仅改变水位分母中的全年 GDP，观察 A1 的阈值判断。它能检验信息时点依赖，无法估计收益偏差大小。

所有例子用于研究与反驳命题，不构成投资建议。
