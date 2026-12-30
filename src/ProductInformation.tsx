import {NutritionSources} from './NutritionPanel.tsx';
import {ChevronRight,BookOpen,Info,ShieldCheck,Leaf} from 'lucide-react';
import {chinese} from './i18n.ts';
import {BUILD_ID,BUILD_LABEL} from './buildInfo.ts';
import {useHandheldCapture} from './DeviceCapture.tsx';

const topics=[
 ['privacy','Privacy Policy','隐私政策','Your kitchen belongs to you. SpoonHop keeps the food, quantities, purchases, meal plans and cooking records you choose to enter. Receipt images and photo recognition are processed on your device; the confirmed records, rather than the original photos, are saved. If you choose an online product lookup, the barcode is sent to Open Food Facts. The public browser-only kitchen has no cloud account; the private kitchen can sync through its signed-in account. Manage your records and backups in Settings. This policy is a product overview, not a certification.','你的厨房由你管理。SpoonHop 保存你选择录入的食品、数量、采购、餐单和烹饪记录。小票和照片识别在设备上处理，保存的是确认后的记录，而非原始照片。主动在线查询商品时，条码会发送至 Open Food Facts。公开厨房只保存在浏览器；私人厨房可通过登录账号同步。在设置中管理记录与备份。本说明不是合规认证。'],
 ['security','Security','安全','Private kitchen access is tied to your signed-in account. Sync checks account identity and record revisions; conflicts pause for review. Optional trusted-device offline records require unlocking with a passphrase. Keep backups and passphrases private. These are implemented safeguards, not an independent security certification.','私人厨房的访问与登录账号绑定。同步会核对账号身份和记录版本；发生冲突时暂停等待核对。可选的受信任设备离线记录需用口令解锁。请妥善保管备份和口令。这些是已实现的保护措施，不代表独立安全认证。'],
 ['data','My Data & Data Management','我的数据与管理','Your inventory, meal plans, purchases and cooking history are your kitchen records. Export a backup or restore a supported backup through Backup & sync. A local copy, downloaded backup and the cloud record are different. Account recovery and deletion depend on the authenticated service.','库存、餐单、采购和烹饪历史是你的厨房记录。通过备份与同步导出或恢复支持的备份。本地副本、下载的备份和云端记录是不同的数据。账号恢复与删除取决于认证服务。'],
 ['permissions','Privacy & Permissions','隐私与权限','Use a phone or tablet camera only when you choose to capture food, a barcode or a receipt. On a computer, enter items, type barcodes or upload existing images and receipt text instead. Camera denial never prevents manual entry. Control access in your browser or device settings.','手机和平板可在主动选择时拍摄食品、条码或小票。电脑优先手动录入食品、输入条码、上传已有图片或粘贴小票文字。拒绝相机权限也能手动录入。可在浏览器或设备设置管理权限。'],
 ['backup','Backup & Sync','备份与同步','Check whether your kitchen is saved locally or synced to the cloud before switching devices. Export a backup when needed. If changes conflict, review them before replacing records. Browser-only kitchens do not automatically sync.','换设备前请确认厨房是保存在本地还是已同步到云端。需要时导出备份。若修改冲突，请先核对再替换记录。仅浏览器厨房不会自动同步。'],
 ['offline','Offline Access','离线访问','Once the app has been loaded and authorised records are available, you can use core inventory, meal planning and shopping tools offline. Signing in, syncing, online lookups and models not yet cached need internet access.','应用完成初始化且授权记录可用后，可离线管理库存、餐单和购物。登录、同步、在线查询和未缓存的识别模型仍需网络。'],
 ['sources','Data Sources','数据来源','Your confirmed grocery records and package labels come first. The Australian grocery catalogue uses generic food names and aliases, not retailer stock lists. Bundled recipes and local matching use your actual ingredients. Optional Open Food Facts and Open Prices provide limited product and price observations; they are not a live Coles or Woolworths price feed. Review OCR and recognition suggestions before saving.','以你确认的采购记录和包装标签为准。澳洲食品目录使用通用食品名称及别名，并非超市实时商品清单。内置菜谱和本地匹配依据实际库存。可选的 Open Food Facts 与 Open Prices 提供有限的商品及价格观察记录，并非 Coles 或 Woolworths 实时报价。保存前核对识别结果。'],
 ['safety','Food Safety','食品安全与过敏原','Use-by, best-before and your own check date mean different things. Follow the actual package instructions and Australian food safety advice. SpoonHop cannot determine whether food is safe to eat, or whether a recipe is free of allergens or cross-contact. Always check labels and storage yourself.','食用期限、最佳食用日期和自定义检查日期含义不同。请以实际包装说明和澳洲食品安全指引为准。SpoonHop 无法判断食品是否安全、菜谱是否无过敏原或交叉接触风险。请自行核对标签与储存条件。'],
 ['price','Price Transparency','价格透明度','A paid price is your confirmed purchase amount. A historical price is a past purchase, not today’s supermarket price. A reference or estimate is labelled separately. Unknown prices remain unknown, not $0. New purchases use AUD; older records keep their original currencies and amounts.','实付价格是你确认的采购金额。历史价格是过去的采购，并非今日超市售价。参考价或估算价单独标注。未知价格保持未知，不等于 $0。新采购使用澳元，历史记录保留原币种与金额。'],
 ['regions','Australian Market','澳洲市场','SpoonHop is made for Australian households. Record purchases in AUD, choose your Australian city, and use English or Simplified Chinese. International cuisines remain available. Store names and grocery aliases reflect Australian shopping; online lookup coverage varies.','SpoonHop 专注澳大利亚家庭厨房。以澳元记录新采购，选择澳洲城市，使用英文或简体中文。继续保留各国菜系。商店名称与食品别名贴合澳洲采购习惯，在线查询覆盖不一。'],
 ['terms','Terms of Use','使用条款','SpoonHop is a household kitchen organiser, not a retailer, medical service or professional financial adviser. Check the actual products, labels, prices and ingredients before acting. These usage notes are a draft for formal review and do not claim legal compliance.','SpoonHop 是家庭厨房管理工具，并非零售商、医疗服务或专业财务顾问。使用前请核对真实商品、标签、价格和配料。本使用说明为待正式审阅草案，不代表法律合规认证。'],
 ['help','Help & User Guide','帮助与使用指南','From grocery shopping to tonight’s meal, here is how to use your kitchen.','从买菜到今晚做饭，下面是你的厨房使用方法。'],
 ['credits','Illustration & Content Credits','插画与内容鸣谢','Food illustrations are generic visual guides, not photos of specific packaged products. The app reuses its reviewed illustrations. Product data, OCR and recognition dependencies have their own source credits and licences.','食品插画为通用视觉参考，不代表特定包装商品照片。应用复用已审核插画。商品数据、文字与图像识别组件有各自的来源和许可。'],
 ['about','About SpoonHop','关于 SpoonHop','A little kitchen, thoughtfully managed. SpoonHop — The Living Kitchen is designed for Australian households: buy groceries, know what you already have, plan meals, cook, and keep track of what you spend and waste. The phone is your shopping and cooking companion; the computer is your kitchen planning workspace; the iPad works between the two.','让日常厨房更有条理。SpoonHop — The Living Kitchen 专注澳洲家庭：采购、了解库存、安排餐食、烹饪，并记录实际消费与浪费。手机是采购和烹饪助手，电脑是厨房管理工作区，iPad兼顾两种场景。'],
 ['version','Version & Build Information','版本与构建信息','This is the build running on your device. A newer published version may not yet be installed.','这是你设备当前运行的版本；新发布的版本可能尚未安装。'],
] as const;
export type InfoTopic=typeof topics[number][0] | 'index';
type ArticleTopic=Exclude<InfoTopic,'index'>;
export const infoTitle=(topic:InfoTopic,lang:string)=>topic==='index'?(chinese(lang)?'厨房手册与产品信息':'Kitchen guide & product information'):(chinese(lang)?topics.find(t=>t[0]===topic)![2]:topics.find(t=>t[0]===topic)![1]);

const groups:[string,string,ArticleTopic[]][]=[
 ['Account, privacy & security','账号、隐私与数据安全',['privacy','security','data','permissions','backup','offline']],
 ['Food & data transparency','食品与数据透明度',['sources','safety','price','regions']],
 ['Help & product','帮助与产品信息',['help','about','terms','credits','version']],
];
export function ProductFooter({language,onOpen}:{language:string;onOpen:(t:InfoTopic)=>void}){
 const handheld=useHandheldCapture(),zh=chinese(language);
 if(handheld)return null;
 return <footer className="product-footer" aria-label={zh?'产品信息':'Product information'}>
  <div className="footer-signature"><strong>SpoonHop</strong><small>{zh?'为澳洲家庭厨房而设计':'Made for Australian kitchens'}</small></div>
  <div className="product-footer-links"><button onClick={()=>onOpen('help')}><BookOpen size={17}/>{infoTitle('help',language)}</button><button onClick={()=>onOpen('index')}><Info size={17}/>{zh?'产品与数据':'Product & data'}</button></div>
 </footer>;
}
export function SettingsInformation({language,onOpen,index=false}:{language:string;onOpen:(t:InfoTopic)=>void;index?:boolean}){
 const zh=chinese(language),icons=[ShieldCheck,Leaf,BookOpen];
 return <section className={'settings-information'+(index?' information-index':'')} aria-label={zh?'产品信息':'Product information'}>{groups.map(([en,cn,ids],i)=>{
  const Icon=icons[i];return <details key={en}><summary><Icon size={18}/>{zh?cn:en}</summary>{ids.map(id=><button type="button" key={id} onClick={()=>onOpen(id)}>{infoTitle(id,language)}<ChevronRight size={16}/></button>)}</details>
 })}</section>;
}
const guide=[
 ['Bring groceries home','采购入库','Today → Add groceries. On a phone or iPad, scan a barcode or receipt; on a computer, choose foods, enter quantities, upload a receipt image or paste the receipt text. Check the results and save to Fridge, Freezer or Pantry.','在 Today 添加食品。手机或 iPad 可扫描条码或小票；电脑可选食品、录入数量、上传小票图片或粘贴电子小票文字。核对后存入冷藏、冷冻或储藏柜。'],
 ['See what you have','查看库存','Open Fridge and choose a storage area. Select a food to use, move or edit it. Search or switch to the list when your kitchen is full.','进入 Fridge，选择储藏区域。点击食品即可食用、移动或修改。食品较多时可搜索或切换列表。'],
 ['Cook tonight','今晚做什么','Open Cook, choose a cuisine or meal idea, and check the ingredients and servings. Add it to your meal plan or record the food you actually used.','打开 Cook，选择菜系或餐食，查看食材与份数。添加到餐单，或记录实际用量。'],
 ['Plan the week & shop','安排餐单与购物','Pick a day and meal in Plan. On a large screen use the weekly calendar; on a phone, select a day. The shopping list shows outstanding needs. Confirm purchases to update the kitchen.','在 Plan 选择日期和餐食。大屏使用周历，手机可切换每日餐单。购物清单展示待购买食材，确认采购后更新厨房。'],
 ['Keep a kitchen journal','厨房手账','Open Kitchen to see cooking memories, recorded spending, food use and waste. Check Settings for backup, privacy and product information.','打开 Kitchen 查看烹饪记忆、已记录消费、食材使用和浪费。在设置中找到备份、隐私与产品信息。'],
] as const;
export function InformationContent({topic,language,onBack,onBackup,onOpen,fromFooter=false}:{topic:InfoTopic;language:string;onBack:()=>void;onBackup:()=>void;onOpen:(t:InfoTopic)=>void;fromFooter?:boolean}){
 const zh=chinese(language),item=topics.find(t=>t[0]===topic);
 return <div className="product-information-content">
 {topic!=='index'&&['privacy','security','data','permissions','backup','offline','sources','price','regions'].includes(topic)&&<p className="note">{zh?'当前公开站点的记录仅保存在此浏览器。云端账号、同步及外部商品和价格查询均已关闭；请勿录入私人资料。':'This public site stores records only in this browser. Cloud accounts, sync and external product or price lookups are disabled; do not enter private information.'}</p>}
 {topic==='index'?<><p>{zh?'厨房之外的信息都在这里，日常操作不受影响。':'Everything about your kitchen, its data and how to use it, in one place.'}</p><SettingsInformation language={language} onOpen={onOpen} index/></>:<><p>{zh?item?.[4]:item?.[3]}</p>
 {topic==='help'&&<div className="kitchen-guide">{guide.map(([en,cn,copy,copyZh],i)=><details key={en} open={i===0||undefined}><summary><span className="guide-step">{i+1}</span>{zh?cn:en}</summary><p>{zh?copyZh:copy}</p></details>)}</div>}
 {topic==='version'&&<p><b>{BUILD_LABEL}</b><br/><code>{BUILD_ID}</code></p>}
 {['data','backup','offline'].includes(topic)&&<button className="secondary" onClick={onBackup}>{zh?'打开备份与同步':'Open Backup & sync'}</button>}
 {topic==='credits'&&<a href="./photo-credits.html" target="_blank" rel="noreferrer">{zh?'查看素材来源':'Reference credits'}</a>}
 {topic==='safety'&&<p><a href="https://www.foodstandards.gov.au/consumer/labelling/dates" target="_blank" rel="noreferrer">{zh?'澳新食品标准局：日期标签':'FSANZ: use-by & best-before dates'}</a> · <a href="https://www.foodstandards.gov.au/consumer/prevention-of-foodborne-illness/food-safety-basics" target="_blank" rel="noreferrer">{zh?'食品安全基础':'Food safety basics'}</a></p>}
 {topic==='sources'&&<NutritionSources language={language}/>}{topic==='sources'&&<p><a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Food Facts</a> · <a href="https://prices.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Prices</a></p>}</>}
 <button className="textbtn" onClick={onBack}>{fromFooter?(topic==='index'?(zh?'关闭':'Close information'):(zh?'返回产品信息':'Back to product information')):(zh?'返回设置':'Back to Settings')}</button></div>
}
