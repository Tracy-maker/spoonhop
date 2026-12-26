# The Living Kitchen · 动态厨房场景架构与12月28日实施计划
状态：设计准备（尚未修改运行代码）。当前统一分支基线 7b51d204（文档-only）。参考是九个确定的手机高保真界面；真实测试另见准备验收报告。保留 React + TypeScript + Vite PWA + 现有 Cloudflare Worker / D1、local OCR/vision、已授权加密 IDB 的架构，**不引入 Three.js / React Native / 新付费 SDK**。2.5D DOM + CSS transform 轻结构足以表达空间、门、光线和实物交互。

## 1. 分层结构与数据流（拟议）
```
现有 State (account scope / revision / batch id / actual events)
    └─ 只读 View Selector（地区语言→文字；storage/category/processing→分区；qty/date→标签）
       └─ scene viewport / fixed logical canvas / deterministic slots
          ├─ z0 无库存场景底图 (kitchen / empty cold / empty frozen / empty pantry)
          ├─ z1 独立装饰与真实业务热点（冰箱、料理台、餐桌、购物篮）
          ├─ z2 independent FoodSprite (asset registry ID / batch ID / label / hit target)
          ├─ z3 transparent aligned doors / foreground / optional light tint (no stock data)
          └─ z4 accessible DOM item controls / quick sheet / feedback
              -> existing validated domain operation -> State -> cross-view updates
              -> existing cloud CAS / authorized encrypted offline persistence
```
既有 `src/LivingKitchen.tsx` 有 device-local daypart 和可选背景；`src/InteractiveFridge.tsx` 已显示实际库存、每行两个，但库存增多时场景高度随行数拉伸，待审批后改为稳定视窗；`src/FoodIllustration.tsx` 已延迟加载及失败隐藏；`src/visualAssets.ts` 按 ingredients/dishes/scenes/processes 审核后读取 WebP，目前为空。以现有组件为基础改造表现层，不重复写数据或重建业务。 
- `SceneDefinition`（纯配置）: id, master aspect, src candidates, safeCrop, layers, slots normalized {id,x,y,w,h,z,capacity}, objectHotspots {id,rect,action,labelKey}, door alignment. 不保存用户食品到背景。只为四个基础场景准备数据配置；额外场景按审核。
- `VisibleFood`（运行时 selector 派生）: batchId, displayName, storage, category, processing, qty, unit, label/date/open state, actual eligibility, optional reviewedAssetId, slotId. ID 只取实际批次；未知画作文字，不能错配其他单品、不能假库存。以实际 food category/processing 选择合适资产，不仅靠食品名称。别名仅美术映射，绝不用于推断库存可互换。
- `InteractionIntent`（视图事件）= open/close (仅视图), viewDetails(batchId), quantityCorrection, consume, discard, markOpened, moveStorage, restock, openPlan/Cook/Shopping/Scan. 具体事务交给现有领域函数；batchId、qty/unit、store 等校验。相同用户同一版本数据只来自 useKitchen；sheet 和图形/列表共享一份状态。
- `SceneState`（纯 UI）: open, zone, sceneDaypart, viewMode, activeBatchId, slotPage, search/filter, motionPreference, selectedReturnTarget。无需改数据库：打开/关门/排序/位置只影响视图；真实移动只更新 storage，经 recorder 后重绘。缓存这些 UI 偏好不包含主厨房/私人数据。图形访问未知/离线/同步冲突可继续现有高效列表。

## 2. 空间分配与大量库存
- 固定 3:4 logical canvas，归一化棚位坐标，与空底图/门同画布配准；不靠任意 object-fit:cover 裁切导致标签漂移。每层两或三个 slot；首屏最多六个批次组，剩余分组/滚动/分页/查看全部，不能把所有库存塞进一张图。优先可用/临期、真实时间和稳定 batch id；使用稳定排序避免更改一个数量导致所有物品漂移。对同名多批次显示组数量时仅合并视觉、点击选择真实批次，不合并不同规格/单位/日期/价格的数据。超过 use-by 的食品仍可见用于处理、禁止正常食用推荐。
- 食物母图统一 1:1 768×768（可由1024母图降采样），透明且实际形体比例，底部中心锚(0.5,0.92)。独立标签清晰标真实数量/单位与状态；不同类别和加工状态不能假设位置/容器；牛奶纸盒、饮料瓶、不同包装可复用同类别通用图但实际名称/规格来自记录。
- 320px 下依然每个主触控目标≥44px，文字/图标可直接操作；铺不开时改为两列或少量 slot + 列表，不硬缩或覆盖。固定区域边框与内边距，底部面板留出 safe area，键盘弹起不遮确认。缩放/平板/电脑为增量可用，不用 desktop 缩小。
- 空库存使用空 shelf sprite 与 Add Grocery；未生成合适 art 时紧凑文本项、无大空白/破图；加载失败显示有效导航、搜索和列表。支持慢网及锁定/未初始化离线；切换到 List 不需要重新拉取业务数据。

## 3. 动画、光照与交互反馈
- 局部 CSS 2D door transform-origin hinge、opacity 等 160–240ms，门切换过程不拦实际点击或导航，aria-expanded/controls。冰箱背景真实空，门层透明，没有“固定里面有食品”的完整截图。前景光影与独立食品 art 一致，门打开仅视图变化；不能遮住文本焦点。
- 本地时间驱动温暖 daylight/tint：清晨、白天、黄昏、夜晚；现有 daylight 定时和 visibilitychange，非安全/保鲜判断。无需实时地理定位或天气 API。Use-by 与其他生命周期是真实业务日期字段。
- 入库/移动/开封/食用后通过已成功提交状态驱动过渡，库存数量即刻更新；实际保存失败显示未保存、冲突暂停，不假成功。撤销入口对应安全最近事务，已有变动不盲目覆盖。
- 计时器、步骤切换使用实际菜谱/确认包装时间，完成行为幂等。减少动画时静态即时反馈，所有流程用可见文字和键盘/辅助功能等价操作。

## 4. 资产规格、性能、缓存
详细清单见 [visual-assets-pending.json](visual-assets-pending.json)。208 逻辑项：132食材/类别，50菜，12场景（含3门），14过程；现有205项未丢，新增门层3项，识别别名若最终同图则206候选美术作品。零项 approved。严禁自动把待审核文件登记为已完成。
- 首屏真实美术目标≤700KiB（非基准测试结果）；关键离线背景/常用图包≤5MiB；每场景780w≤200KiB、1170w≤320KiB，门层780w≤120KiB/1170w≤180KiB；食物256/384/512w ≤40/60/70KiB；菜/过程480/780/1200w ≤100/180/250KiB。保留色泽、细节与真透明，若预算不合适实测后调整而非降低质感。所有交付 WebP，alpha 只能真透明非棋盘像素；渠道审批后可保留生成母图。
- 首屏主图 eager、其他视窗内 lazy，明确宽高防 CLS；同 asset ID 跨页共享且版本/内容 hash 缓存；同域打包，按需下载与缓存（已有 `/art/` SW cache-first）；不预下载全部208项，不缓存用户照片、小票、私人 API 响应；更换 SW 先验证新的启动包，再安全失效旧版缓存；无图、离线、本地数据库仍可用。不新增外部 CDN 字体或图片，也不凭设计稿写静态显示假数据。
- 先模型/场景切分之后视觉质量验收：逐张看真实食物、自然光影、真实餐具有比例、清晰材质、真实透明边缘、色彩一致，无水印/错误菜/假品牌/无意义图；用实际 0、1、6、40、400 批次模拟，测试焦点、触控、数量变化、移动、已用尽、撤销、失败回退、减少动画，记录实测重绘和资源指标。
- 视觉来源必须合法原创审核。公开素材与用户照片/票据分开处理。不会录入真实私人数据作为运行示例。未知图片保留紧凑名称和单位。

## 5. 12月28日及之后执行顺序（额度/用户确认门槛）
**当前只允许文档、只读审计和隔离测试；不生成图片、不改 runtime 或上线。**
1. 额度恢复后先做素材：W01 4张空基础场景（厨房、冷藏、冷冻、储藏柜）→ W02 3个对应透明门层 → W03 18个常用食物 → W04 25个家庭/包装/剩余高优先食物 → W05 10道特色菜 → W06 148个其余内容（其余食物、类别、菜、过程及场景）。顺序是优先级而非当天保证全部生成。第一批需按九参考核验，并补齐空/识别失败/未知价/离线/冲突/Loading 视觉状态；如果免费额度未恢复停止，不降低品质或支付。
2. 让用户确认素材风格及完整交互/异常状态、明确批准实现。P0业务审查发现的问题须单列并经确认后修复，不借UI重构作未授权架构变更。
3. 一条原开发分支：先搭 scene/asset registry/空场景及列表兼容/可访问性，再接实际 Fridge 数据与一键快捷操作；Today 场景/真实推荐及 Scan & Review 统一面板共用领域操作。禁止虚构照片库存。最先实现能演示的买→库存→用食/撤销闭环。
4. Cook/Cooking Mode → Plan 与 Shopping → Kitchen/Passport；以同一套真实业务规则、原有数据和账号；不改框架/数据库，必要修复单独透明提交。素材不足入口仍可用。
5. 首先手机预览及真实操作录像/截图，然后平板与桌面，完整回归（包含安全、离线、免费配额、模型失败、国内网络边界）。用户验收后另行批准合并/发布；独立账户/入口试验需要单独决策，实际国内未验证不宣称通过。
