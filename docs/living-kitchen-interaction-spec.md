# The Living Kitchen · 九界面交互规格（12月28日前准备稿）
版本基线：开发分支 7b51d204b1440d139d994ac6d0a41f2ae084137f（只读核对）。三组九个手机视觉参考由产品所有者确定。本文件是操作与状态规范，不是已经运行的 UI；不授权修改运行代码、发布或合并。现行 v13 和公开演示站保持原样。

## 1. 共通交互与验证口径
- 五主导航 Today / Fridge / Cook / Plan / Kitchen，后四为共享任务界面；开面板不清空先前搜索、定位日期、选中批次或草稿，返回恢复原滚动。拇指可达主按钮，底部安全区/键盘，44×44px 目标；不依赖 hover 或颜色，屏幕阅读器、键盘、触屏与 Reduced Motion 等价。语言、国家、货币分开。
- 以下点击数为设计目标（进入规定起点后，不计拍照动作耗时、键盘逐字、系统权限提示或用户可选高级字段；从别页转换另计一次导航）。每个必要确认列入。不是现在已经实现的行为或实测次数。支付、库存、丢弃、账号、冲突、导入不得为了减少点击而取消必要确认。
- 以 `State.batches/logs/meals/shopping/favorites/settings/products` 为唯一业务状态；`Batch.id` 是实际购买批次，不用名称替代主键。现有 `src/main.tsx` 的 QuickBatch/openQuick/openBatch/applyBatch/recordQuick/planQuick/commitWithUndo、`src/model.ts` 的 addBatch/deduct/estimatedCost、现有领域操作（purchaseGroceries、updateBatch、finishMeal、putMeal、reconcileShopping）、`src/useKitchen.ts` 和 `src/offlineVault.ts` 是复用目标。先核验并列缺口，不假设目标操作已经全部实现。所有写入使用已有验证和原子逻辑、请求版本检查、幂等身份；显示与真正写入反馈分离。

## 2. 九界面操作表
| 界面 | 优先动作（起点 → 最少目标操作） | 详情/后续状态 |
|---|---|---|
| Today | 点击冰箱/炉灶/餐食 → 1；扫描入口 → 1；购物清单 → 1；点击临期食材 → 1 打开详情 | 日光随当地时间，不写状态；今日已排餐与可用库存实时派生，未匹配则真实提示，不显示固定“Tomato & egg”。点推荐进入同一 Cook；返回当天视图。 |
| Fridge | 进入后开门 → 1（默认恢复用户上次选择时可直接看）；切 Fridge/Freezer/Pantry → 1；点食品 → 1；切列表 → 1；搜索 → 1+输入；添加 → 1+录入方式 | 食品只来自对应储存区真实 qty>0 批次；无图片使用有名称和数量的紧凑可点项，不绘制错误食品；同食物多个批次合并展示时点开批次选择，操作仍按 id；关闭门只影响视图，无库存写入。 |
| Cook | 点击候选直接查看 → 1；主推荐 Start cooking → 1；选择 15分钟/库存/全球菜系快捷需求 → 1，打开菜谱 → 1；收藏 → 1；搜索 → 1+输入 | 推荐真实匹配、数量、临期、偏好；显示缺少项和替代前提，不可用食材不默认为可用；方便餐食保留包装商品身份，用户未确认准备说明时转手动而不编时间。打开计划菜谱继承份数和餐次。 |
| Plan | 选择日/周 → 1；点击空餐位 → 1，选菜 → 1，确认 → 1；快捷换餐 → 1，选菜 → 1，确认 → 1；点份数/日期 → 1，选值 → 1，确认 → 1；购物 → 1 | 单周选择器，默认当地今天；餐食改变后通过 putMeal/reconcileShopping 自动生成需求差量，保留手动购物项；修改已完成餐计划需明确提示保留历史。取消未来餐位 → 2（打开/取消，可撤销）。 |
| Kitchen | 点护照 → 1（查看实际国家/料理记录）；点烹饪记忆 → 1；消费/购物/浪费/收藏/账号/备份入口均 → 1；导出 → 1+系统下载；导入 → 1+文件+预览确认 | 仅完成烹饪产生护照/真实记忆，未知成本标记、不同原始币种分开。编辑偏好不会更改历史。备份与账号隐私从同一设置入口按需展开；删除/覆盖必须独立确认。 |
| Shopping List | To buy/Bought → 1；勾选购物任务 → 1（未写实际消费）；购买入库 → 1，继承名称/规格/单位并确认 → 1；部分采购则调整数量 → +1~2；Scan receipt → 1；Add item → 1+确认 | 计划采购与手动项分别保留；采购实际付款及新批次只在确认入库时一起发生，采购余量自动调整；勾选是否代表“已买未入库”须明确，不能重复新增采购。已知小计按原始币种及已知价格，另显示未知项数。 |
| Scan & Review | 从 Today/Fridge 进入 Scan → 1；选择 barcode/photo/receipt/manual → 1；拍/选文件/输入 → 1；识别后检查确认 → 1（若多行错项按需逐行修正）；手动快速入库 名称/数量/储存+确认 | 统一可编辑草稿：名称、数量/单位、储存为最少必填；实际价格可跳过，日期类型可未知；继承用户地区币种但小票原始币种须确认。扫码可先从账号已确认商品缓存读，外部无结果允许手动；多食品图片提供确认建议，不直接入库；票据支持旋转、拼段、粘贴、多语言与金额不符/重复提醒。保存后显示成功、回冷藏/清单、可安全撤销。换方式不丢已确认草稿但清除无关未确认旧照片。 |
| Food Details | 从食物进入 → 1；一键 Use one/已知 200mL → 1（可撤销）；+/- 校正 → 1 每次或在数量改变后一次确认；Mark opened → 1；Move → 1，选存储区 → 1；日期/details → 1；Restock → 1；Discard → 1，数量/原因确认 → 1 | 区分食用/烹饪/丢弃/纠正；单位与实际批次数量校验，已知包装换算才允许；改剩余量不改历史实付总额；开封日期不等同安全有效期；移动存储只影响位置及实际确认记录。若按键连续点，禁用重复提交而非增加无谓弹窗。 |
| Cooking Mode | Start → 1，步骤 next/previous → 各1；计时 start/pause/resume → 各1，可选 +1min；read aloud → 1；Finish → 1，检查实际用量（和可选剩菜）后 Confirm → 1 | 一次一主步骤，计时来自确认资料、暂停/恢复保留，必要高风险提示不能隐藏；不用语音也能完成，权限拒绝/不支持退回按钮。完成才一次性扣实际可用批次、记录成本和烹饪历史、关联 mealId/cookId、重新计算采购；防重复回调。失败不扣，返回到检查。 |

## 3. 全局状态矩阵与恢复路径
| 状态 | 可见设计/行为 | 数据及验收 |
|---|---|---|
| 正常 | 有事实依据的真实食品和菜，动作就近，状态文字简短 | 一次确认产生一次实际领域写入；新状态同时刷新其他视图。 |
| 空库存/空计划/空记忆 | 真实空场景或空餐位；Add Grocery / Plan meal / Cook first meal | 不显示固定有货食品、虚构推荐、护照、虚假节省；导航和列表可用。 |
| 初次加载/识别中/正在同步 | 轻量可读状态，保留尺寸；识别有进度与退出，不能锁整 App | 不在加载态生成示例数据作为真数据；服务端响应未确认不能标“已同步”；用户草稿保留。 |
| 识别失败/权限拒绝/无匹配 | 一句话说明有何问题，Retry/Upload/Manual | 无未确认入库；重拍不泄漏上次相片；离线可本地 OCR/已缓存模型，未缓存提示手动；确认后才保存。 |
| 价格未知/币种混合 | Price unknown/Unavailable + 可跳过；已知小计与未知项计数；历史/参考分区 | 价格 null 不等于 0；参考价格不写购买金额；原始币种国别日期规格不改。 |
| 离线 | 顶部/操作结果提示离线；已解锁的加密离线厨房继续运行；识别/价格失败有替代 | 只有初始化/缓存可用且授权解锁时可继续；不泄露未解锁私有数据；待同步真实提示、重试与版本核对；重连禁止静默覆盖。 |
| 同步冲突 | 保留本地草稿，显示本机/云端版本与最后同步可知时间；“查看并解决”，允许备份 | 暂停提交，读取最新身份及版本再由用户选择保留方式；不直接以旧全快照覆写。不同账号绝不共享；不能确认恢复时留给用户重试。 |
| 保存失败/撤销 | “未保存、重试”与“已保存、撤销”区分；普通可逆动作提供短提示，历史查看保留 | 仅对可安全回滚的最近操作撤销；已有后续修改或云端版本冲突时禁止盲目逆转，说明原因；用领域操作和版本校验。确认丢弃/删除/覆盖，保留真实历史。 |
| 食品日期 | Use by / Best before / Freshness check / Unknown 使用文字和图标；到期提示 | 不从照片判断安全，超过 Use-by 排除正常推荐。估算检查日期永不冒充包装有效期。 |

## 4. 关键业务验收脚本（待设计审批后实施验收）
1. 0库存→手工鸡蛋→Fridge 和 Today 同屏更新→食用一个→剩余与历史正确→撤销→前状态准确。
2. 同 SKU 多批次/规格→读 barcode→确认两包→可确认包装件/净重→存 freezer→Quick Meal 读取实际准备指引→选择数量→只扣指定商品/真实批次；未知重量拒绝转换。
3. 同小票重复、不同商店或时间的相似票据、折扣/称重、不明价格、多币种→每条确认→只记录实际购入；重复提醒、总额不符；无错记。
4. 一周多个 meal→换餐/份数→采购差额→手动商品仍在→部分采购→入库→购物余量、计划均一致。
5. Cook 单步+计时+手动替代→实际用量/剩菜→Finish 重触→成本、库存、计划、历史及护照一次性更新；未知成本不可变成零。
6. Offline 已授权→重开并解锁→手工编辑→断网失败/重连→冲突不覆盖→导出备份并恢复测试账号；A/B账号隔离。 
7. 320/360/390/430 竖屏、键盘安全区、WebKit/Chromium、实体 iPhone/Android/平板、PWA 再开；实际国内手机网及家庭宽带、账号/缓存/更新全链，分别标测试范围，不用设计稿替代。
本设计对所有需要新增或优化的真实操作只作目标规格；发现代码缺口列待确认事项，须待 owner 同意后实现，不在此阶段改代码。

## V16 second-phase changes
- Today: independently composited reviewed dish illustration using exactly the active recipe's ID; link to actual recipe, no fake availability. Empty/unknown dishes remain text-only.
- Fridge: same product/specification/unit/storage groups, sum recorded quantities while retaining individual batches. Choose exact batch for date, use, move, open or waste. List mode remains available.
- Cook: four scene selectors (quick meals, what I have, use soon, world), advanced filtering remains expandable. Quick packaged meals still use confirmed stock and preparation instructions.
- Plan: calendar + illustrated meal rows, direct recipe/swap actions; Shopping List lives in a task subview under Plan and Today shortcut, with separate back action.
- Kitchen: stamp art references the actual cooked recipe if approved, empty passport does not imply exploration; memories, spending, favorites remain linked.
- Shopping List: distinct to-buy/bought views; plan items fulfill through confirmed purchase, manual checkbox is not a payment; unknown prices and original currencies remain distinct.
- Scan & Review: compact hero, quantity/unit, explicit storage choice and optional paid price; package/label/price provenance under disclosure; unknown product stays editable.
- Food Details: actual one-unit use when appropriate, amount input for other units, opening, restock and explicit corrections; no estimated expiry.
- Cooking Mode: one prominent real instruction, matched reviewed process art only, manual timer with pause/resume/add minute and optional speech. Actual use confirmation retains original stock guards.
- All flows use the existing state/Worker/D1 model; no new dependencies or primary navigation. Shell preloads scenes and versioned static bundle; optional art caches on demand with bounded retention.
