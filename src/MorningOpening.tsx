import React from 'react';
import {resolvedLanguage,tr,appLocale} from './i18n.ts';
const text={
 English:['Make space for a good meal.','If this takes longer, check your connection and try refreshing.'],
 中文:['留一点时间，好好吃饭。','如果等待时间较长，请检查网络后尝试刷新。'],
 繁體中文:['留一點時間，好好吃飯。','如果等候時間較長，請檢查網絡後嘗試重新整理。'],
 日本語:['おいしい食事の時間を大切に。','時間がかかる場合は、接続を確認して再読み込みしてください。'],
 한국어:['좋은 한 끼를 위한 여유를 만들어 보세요.','시간이 오래 걸리면 인터넷 연결을 확인하고 새로고침해 보세요.'],
 'Tiếng Việt':['Dành chút thời gian cho một bữa ăn ngon.','Nếu chờ lâu, hãy kiểm tra kết nối rồi thử tải lại.'],
} as const;
/** Identical to the lightweight initial HTML shell, without imposing a minimum
 * wait. It only exists when the actual account/kitchen boundary is opening. */
export function MorningOpening({language='Auto'}:{language?:string}){
 const words=text[resolvedLanguage(language)];
 return <main className="morning-opening" lang={appLocale(language)}><div className="morning-opening-inner"><span className="morning-opening-art" aria-hidden="true"/><p className="morning-opening-wordmark">SpoonHop</p><p className="morning-opening-line">{words[0]}</p><p className="morning-opening-status" role="status">{tr(language,'Opening your kitchen…')}</p><p className="morning-opening-help">{words[1]}</p></div></main>;
}
