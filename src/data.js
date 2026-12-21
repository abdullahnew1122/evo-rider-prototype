// Prototype data. Every number here is demo data, not a real fare or place lookup.

export const MAP = { w: 672, h: 1456, zoom: 1.15, src: '/img/map.jpg' }

// World positions are pixels on the map image.
export const CURRENT = {
  id: 'current',
  name: 'شارع العليا العام',
  sub: 'الالتقاط من موقعك الحالي',
  pos: { x: 330, y: 440 },
}

export const MEETING = {
  id: 'gate',
  name: 'البوابة الرئيسية',
  sub: 'أقرب نقطة التقاء · 40 م',
  pos: { x: 306, y: 462 },
  distance: '40 م',
}

export const PLACES = [
  { id: 'airport', name: 'مطار الملك خالد الدولي', short: 'مطار الملك خالد', sub: 'صالة 5', pos: { x: 110, y: 360 }, km: 14.2, min: 28, base: 29, recent: true },
  { id: 'riyadhpark', name: 'رياض بارك', short: 'رياض بارك', sub: 'طريق الملك فهد', pos: { x: 560, y: 520 }, km: 6.4, min: 14, base: 19, recent: true },
  { id: 'home', name: 'البيت', short: 'البيت', sub: 'حي الورود، شارع الضباب', pos: { x: 520, y: 372 }, km: 4.1, min: 11, base: 16, saved: 'home' },
  { id: 'work', name: 'الشغل', short: 'الشغل', sub: 'برج المملكة، العليا', pos: { x: 160, y: 520 }, km: 5.3, min: 13, base: 18, saved: 'work' },
  { id: 'boulevard', name: 'بوليفارد رياض سيتي', short: 'البوليفارد', sub: 'حي حطين', pos: { x: 30, y: 470 }, km: 17.8, min: 31, base: 34 },
  { id: 'kingdom', name: 'برج المملكة', short: 'برج المملكة', sub: 'طريق الملك فهد، العليا', pos: { x: 160, y: 520 }, km: 5.3, min: 13, base: 18 },
  { id: 'ksu', name: 'جامعة الملك سعود', short: 'جامعة الملك سعود', sub: 'الدرعية', pos: { x: 40, y: 400 }, km: 12.5, min: 22, base: 26 },
  { id: 'nakheel', name: 'النخيل مول', short: 'النخيل مول', sub: 'طريق عثمان بن عفان', pos: { x: 600, y: 410 }, km: 9.6, min: 18, base: 22 },
  { id: 'granada', name: 'غرناطة مول', short: 'غرناطة مول', sub: 'طريق الدمام', pos: { x: 640, y: 500 }, km: 15.1, min: 25, base: 30 },
  { id: 'kapark', name: 'حديقة الملك عبدالله', short: 'حديقة الملك عبدالله', sub: 'حي الملز', pos: { x: 470, y: 540 }, km: 8.2, min: 17, base: 21 },
  { id: 'albujairi', name: 'حي البجيري', short: 'البجيري', sub: 'الدرعية التاريخية', pos: { x: 20, y: 380 }, km: 19.4, min: 33, base: 36 },
  { id: 'front', name: 'واجهة الرياض', short: 'واجهة الرياض', sub: 'طريق المطار', pos: { x: 230, y: 360 }, km: 11.0, min: 20, base: 24 },
  { id: 'hospital', name: 'مستشفى الملك فيصل التخصصي', short: 'مستشفى الملك فيصل', sub: 'طريق الملك فهد', pos: { x: 420, y: 530 }, km: 7.7, min: 16, base: 20 },
]

export const STREETS = [
  'شارع العليا العام', 'طريق الملك فهد', 'شارع التحلية', 'شارع الأمير محمد بن عبدالعزيز',
  'طريق العروبة', 'شارع الضباب', 'طريق الملك عبدالله', 'شارع موسى بن نصير', 'شارع الثلاثين',
  'طريق الأمير تركي', 'شارع الأمير سلطان', 'طريق التخصصي',
]
export const DISTRICTS = ['حي العليا', 'حي السليمانية', 'حي الورود', 'حي الملز', 'حي المروج', 'حي الصحافة', 'حي الرحمانية', 'حي المعذر']

export function addressAt(p) {
  const gx = Math.floor(p.x / 70)
  const gy = Math.floor(p.y / 60)
  const street = STREETS[Math.abs(gx * 7 + gy * 3) % STREETS.length]
  const district = DISTRICTS[Math.abs(gx * 2 + gy * 5) % DISTRICTS.length]
  return { name: street, sub: district }
}

export const RIDE_TYPES = [
  { id: 'regular', name: 'عادية', img: '/img/car-regular.png', eta: 3, seats: 4, factor: 1 },
  { id: 'saver', name: 'توفير', img: '/img/car-saver.png', eta: 6, seats: 4, factor: 0.83 },
  { id: 'family', name: 'عائلية', img: '/img/car-family.png', eta: 5, seats: 6, factor: 1.41 },
  { id: 'vip', name: 'VIP', img: '/img/car-vip.png', eta: 8, seats: 4, factor: 2.34 },
]

export const PAYMENTS = [
  { id: 'apple', name: 'Apple Pay', sub: 'البطاقة الافتراضية', card: true },
  { id: 'visa', name: 'فيزا •••• 4242', sub: 'تنتهي 08/28', card: true },
  { id: 'mada', name: 'مدى •••• 7781', sub: 'تنتهي 02/27', card: true },
  { id: 'cash', name: 'كاش', sub: 'تدفع للكابتن في الآخر', card: false },
]

export const PROMOS = {
  EVO10: { label: 'EVO10', kind: 'percent', value: 10, desc: 'خصم 10% على الرحلة' },
  WELCOME: { label: 'WELCOME', kind: 'amount', value: 5, desc: 'خصم 5 ر.س' },
}

export const CAPTAIN_PREFS = [
  { id: 'any', name: 'أي كابتن', sub: 'أسرع كابتن متاح' },
  { id: 'top', name: 'تقييم 4.8 وأعلى', sub: 'ممكن يزوّد وقت الانتظار شوية' },
  { id: 'quiet', name: 'رحلة هادية', sub: 'الكابتن هيعرف إنك تفضّل الهدوء' },
]

export const CAPTAIN = {
  name: 'محمد العتيبي',
  rating: 4.9,
  trips: '2,340',
  avatar: '/img/captain.jpg',
  car: 'تويوتا كامري',
  color: 'أبيض',
  plateLetters: 'ح ر س',
  plateNumber: '1234',
  code: '4729',
}

// Captain route to the meeting point (world coords), cubic bezier.
export const CAPTAIN_START = { x: 545, y: 250 }

export const SEARCH_CARS = [
  { x: 250, y: 380, r: 30 }, { x: 420, y: 400, r: -60 }, { x: 380, y: 530, r: 120 },
  { x: 230, y: 520, r: 200 }, { x: 460, y: 470, r: 80 },
]

export const CANCEL_REASONS_SEARCH = ['اتأخر العثور على كابتن', 'غيرت رأيي', 'الموقع أو الوجهة غلط', 'هطلبه بخيار تاني', 'أخرى']
export const CANCEL_REASONS_TRIP = ['الكابتن اتأخر', 'الكابتن طلب مني ألغي', 'غيرت رأيي', 'الموقع أو الوجهة غلط', 'أخرى']
export const REPORT_REASONS = ['الكابتن بيسوق بشكل خطر', 'العربية أو اللوحة مختلفة', 'الكابتن طلب مني ألغي', 'مشكلة في السعر', 'حاجة تانية']

export const CONTACTS = [
  { id: 'mom', name: 'ماما', sub: 'جهة اتصال طوارئ' },
  { id: 'ahmed', name: 'أحمد', sub: 'آخر مشاركة: امبارح' },
  { id: 'sara', name: 'سارة', sub: '+966 5• ••• ••45' },
]

export const QUICK_REPLIES = ['أنا عند البوابة الرئيسية', 'نازل حالًا', 'ممكن تستناني دقيقتين؟']

export const CANCEL_FEE = 10
export const FREE_CANCEL_SEC = 120 // sim seconds after acceptance
export const FREE_WAIT_SEC = 180 // sim seconds after arrival
export const WAIT_FEE_PER_MIN = 0.5
export const PRICE_LOCK_SEC = 299
export const DEBT = 12

export const fmtPrice = (n) => {
  const v = Math.round(n * 10) / 10
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ر.س`
}

export const fmtClock = (totalSec) => {
  const s = Math.max(0, Math.floor(totalSec))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export const fmtTime = (simSec) => {
  // sim clock starts at 9:41 PM
  const t = 21 * 3600 + 41 * 60 + simSec
  const h = Math.floor(t / 3600) % 24
  const m = Math.floor((t % 3600) / 60)
  const h12 = h % 12 || 12
  return `${h12}:${String(m).padStart(2, '0')}`
}
