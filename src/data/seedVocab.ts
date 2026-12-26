import type { VocabCard } from '../types/toeic';

const todayStr = () => new Date().toISOString().slice(0, 10);

interface RawVocab {
  word: string;
  pos: string;
  meaningZh: string;
  exampleEn: string;
  exampleZh: string;
  category: string;
}

const RAW_VOCAB: RawVocab[] = [
  { word: 'meeting', pos: 'n.', meaningZh: '會議', exampleEn: 'The meeting starts at ten o’clock.', exampleZh: '會議在十點開始。', category: '辦公室' },
  { word: 'schedule', pos: 'n./v.', meaningZh: '行程表；安排', exampleEn: 'Please check your schedule for Friday.', exampleZh: '請確認你週五的行程表。', category: '辦公室' },
  { word: 'confirm', pos: 'v.', meaningZh: '確認', exampleEn: 'Could you confirm your flight number?', exampleZh: '你可以確認你的航班號碼嗎？', category: '旅遊' },
  { word: 'invoice', pos: 'n.', meaningZh: '發票；請款單', exampleEn: 'We sent the invoice yesterday.', exampleZh: '我們昨天寄出了請款單。', category: '採購與財務' },
  { word: 'deliver', pos: 'v.', meaningZh: '運送；交付', exampleEn: 'The package will be delivered tomorrow.', exampleZh: '包裹將於明天送達。', category: '物流' },
  { word: 'discount', pos: 'n./v.', meaningZh: '折扣；打折', exampleEn: 'Members get a ten percent discount.', exampleZh: '會員享有九折優惠。', category: '行銷與購物' },
  { word: 'available', pos: 'adj.', meaningZh: '有空的；可取得的', exampleEn: 'Are you available this afternoon?', exampleZh: '你今天下午有空嗎？', category: '辦公室' },
  { word: 'department', pos: 'n.', meaningZh: '部門', exampleEn: 'She works in the sales department.', exampleZh: '她在業務部門工作。', category: '公司組織' },
  { word: 'manager', pos: 'n.', meaningZh: '經理；主管', exampleEn: 'Please talk to the store manager.', exampleZh: '請跟店長聯絡。', category: '公司組織' },
  { word: 'deadline', pos: 'n.', meaningZh: '截止日期', exampleEn: 'The deadline for the report is Monday.', exampleZh: '報告的截止日期是週一。', category: '辦公室' },
  { word: 'prepare', pos: 'v.', meaningZh: '準備', exampleEn: 'I need to prepare the presentation slides.', exampleZh: '我需要準備簡報投影片。', category: '辦公室' },
  { word: 'attend', pos: 'v.', meaningZh: '出席；參加', exampleEn: 'All staff must attend the workshop.', exampleZh: '所有員工都必須參加工作坊。', category: '會議' },
  { word: 'receipt', pos: 'n.', meaningZh: '收據', exampleEn: 'Keep the receipt for a refund.', exampleZh: '請保留收據以便退款。', category: '採購與財務' },
  { word: 'refund', pos: 'n./v.', meaningZh: '退款', exampleEn: 'You can request a full refund within 14 days.', exampleZh: '您可以在 14 天內申請全額退款。', category: '客服' },
  { word: 'reservation', pos: 'n.', meaningZh: '預約；訂位', exampleEn: 'I have a reservation under Chen.', exampleZh: '我有以 Chen 這個姓氏訂位。', category: '旅遊' },
  { word: 'branch', pos: 'n.', meaningZh: '分行；分店', exampleEn: 'Our new branch opens next month.', exampleZh: '我們的新分店下個月開幕。', category: '公司組織' },
  { word: 'contract', pos: 'n.', meaningZh: '合約', exampleEn: 'Both sides signed the contract.', exampleZh: '雙方都簽署了合約。', category: '商務' },
  { word: 'document', pos: 'n.', meaningZh: '文件', exampleEn: 'Please attach the signed document.', exampleZh: '請附上已簽署的文件。', category: '辦公室' },
  { word: 'delay', pos: 'n./v.', meaningZh: '延誤；推遲', exampleEn: 'The train was delayed by twenty minutes.', exampleZh: '火車誤點了二十分鐘。', category: '旅遊' },
  { word: 'cancel', pos: 'v.', meaningZh: '取消', exampleEn: 'We had to cancel the outdoor event.', exampleZh: '我們不得不取消戶外活動。', category: '會議' },
  { word: 'postpone', pos: 'v.', meaningZh: '延期', exampleEn: 'Let’s postpone the call until Tuesday.', exampleZh: '我們把通話延到週二吧。', category: '會議' },
  { word: 'equipment', pos: 'n.', meaningZh: '設備（不可數）', exampleEn: 'The office bought new computer equipment.', exampleZh: '辦公室購買了新的電腦設備。', category: '辦公室' },
  { word: 'repair', pos: 'v./n.', meaningZh: '修理；維修', exampleEn: 'A technician will repair the printer soon.', exampleZh: '技術人員很快會修好印表機。', category: '辦公室' },
  { word: 'customer', pos: 'n.', meaningZh: '顧客', exampleEn: 'Customer satisfaction is our top priority.', exampleZh: '顧客滿意是我們的首要任務。', category: '客服' },
  { word: 'feedback', pos: 'n.', meaningZh: '回饋意見（不可數）', exampleEn: 'Thank you for your helpful feedback.', exampleZh: '謝謝你寶貴的回饋意見。', category: '客服' },
  { word: 'apply', pos: 'v.', meaningZh: '申請；應用', exampleEn: 'He plans to apply for the open position.', exampleZh: '他計畫申請這個職缺。', category: '人資' },
  { word: 'resume', pos: 'n.', meaningZh: '履歷表', exampleEn: 'Please send your resume by email.', exampleZh: '請透過電子郵件寄送你的履歷。', category: '人資' },
  { word: 'hire', pos: 'v.', meaningZh: '雇用', exampleEn: 'The company will hire five engineers.', exampleZh: '公司將雇用五位工程師。', category: '人資' },
  { word: 'salary', pos: 'n.', meaningZh: '薪水', exampleEn: 'They offered a competitive starting salary.', exampleZh: '他們提供了有競爭力的起薪。', category: '人資' },
  { word: 'approve', pos: 'v.', meaningZh: '批准；核准', exampleEn: 'The director approved our travel budget.', exampleZh: '總監核准了我們的差旅預算。', category: '商務' },
  { word: 'budget', pos: 'n.', meaningZh: '預算', exampleEn: 'We must stay within the monthly budget.', exampleZh: '我們必須控制在每月預算內。', category: '採購與財務' },
  { word: 'order', pos: 'n./v.', meaningZh: '訂單；訂購', exampleEn: 'Your online order has been shipped.', exampleZh: '您的線上訂單已經出貨。', category: '物流' },
  { word: 'ship', pos: 'v.', meaningZh: '寄送；出貨', exampleEn: 'We ship orders from our Taipei warehouse.', exampleZh: '我們從台北倉庫出貨。', category: '物流' },
  { word: 'warehouse', pos: 'n.', meaningZh: '倉庫', exampleEn: 'The items are stored in the main warehouse.', exampleZh: '商品存放在主倉庫裡。', category: '物流' },
  { word: 'supply', pos: 'n./v.', meaningZh: '供應；用品', exampleEn: 'Please order more office supplies.', exampleZh: '請多訂一些辦公用品。', category: '採購與財務' },
  { word: 'offer', pos: 'v./n.', meaningZh: '提供；優惠', exampleEn: 'The hotel offers free breakfast.', exampleZh: '這間飯店提供免費早餐。', category: '旅遊' },
  { word: 'remind', pos: 'v.', meaningZh: '提醒', exampleEn: 'This email is to remind you of the training.', exampleZh: '這封信是為了提醒您參加培訓。', category: '辦公室' },
  { word: 'notify', pos: 'v.', meaningZh: '通知', exampleEn: 'We will notify you when it arrives.', exampleZh: '東西抵達時我們會通知你。', category: '客服' },
  { word: 'update', pos: 'v./n.', meaningZh: '更新；最新消息', exampleEn: 'Please update the client contact list.', exampleZh: '請更新客戶聯絡名單。', category: '辦公室' },
  { word: 'register', pos: 'v.', meaningZh: '註冊；報名', exampleEn: 'Remember to register for the conference.', exampleZh: '記得報名參加這場研討會。', category: '會議' },
  { word: 'conference', pos: 'n.', meaningZh: '大型會議；研討會', exampleEn: 'She flew to Tokyo for a conference.', exampleZh: '她飛往東京參加研討會。', category: '會議' },
  { word: 'locate', pos: 'v.', meaningZh: '位於；找到', exampleEn: 'The cafe is located near the station.', exampleZh: '咖啡廳位於車站附近。', category: '旅遊' },
  { word: 'parking', pos: 'n.', meaningZh: '停車；停車場', exampleEn: 'Free parking is available behind the building.', exampleZh: '大樓後方提供免費停車。', category: '旅遊' },
  { word: 'expire', pos: 'v.', meaningZh: '到期；失效', exampleEn: 'This coupon expires at the end of May.', exampleZh: '這張優惠券五月底到期。', category: '行銷與購物' },
  { word: 'annual', pos: 'adj.', meaningZh: '每年的；年度的', exampleEn: 'Our annual picnic is held in October.', exampleZh: '我們的年度野餐在十月舉辦。', category: '商務' },
  { word: 'monthly', pos: 'adj./adv.', meaningZh: '每月的', exampleEn: 'Please submit your monthly sales report.', exampleZh: '請提交你的每月銷售報告。', category: '採購與財務' },
  { word: 'recommend', pos: 'v.', meaningZh: '推薦；建議', exampleEn: 'I highly recommend this local restaurant.', exampleZh: '我非常推薦這間當地餐廳。', category: '旅遊' },
  { word: 'efficient', pos: 'adj.', meaningZh: '有效率的', exampleEn: 'The new software makes billing more efficient.', exampleZh: '新軟體讓請款更有效率。', category: '商務' },
  { word: 'increase', pos: 'v./n.', meaningZh: '增加；成長', exampleEn: 'Online sales increased by twenty percent.', exampleZh: '線上銷售額成長了百分之二十。', category: '採購與財務' },
  { word: 'reduce', pos: 'v.', meaningZh: '減少；降低', exampleEn: 'We want to reduce electricity costs.', exampleZh: '我們希望降低電費成本。', category: '採購與財務' },
];

export function createSeedVocab(): VocabCard[] {
  const date = todayStr();
  return RAW_VOCAB.map((item, idx) => ({
    id: `seed-vocab-${idx + 1}`,
    ...item,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: date,
  }));
}
