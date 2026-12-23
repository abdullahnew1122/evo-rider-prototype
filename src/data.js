// Prototype data. Every number here is demo data, not a real fare or place lookup.

// Free map services (no API key). Used only for this prototype.
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'
export const OSRM = 'https://router.project-osrm.org/route/v1/driving/'
export const NOMINATIM = 'https://nominatim.openstreetmap.org/'

// World positions are pixels on the map image.
export const CURRENT = {
  id: 'current',
  name: 'شارع العليا العام',
  sub: 'بنمرّك من مكانك الحالي',
  pos: { lng: 46.6846, lat: 24.6981 },
}

export const MEETING = {
  id: 'gate',
  name: 'البوابة الرئيسية',
  sub: 'أقرب نقطة التقاء · 40 م',
  pos: { lng: 46.6839, lat: 24.6978 },
  distance: '40 م',
}

export const PLACES = [
  { id: 'airport', name: 'مطار الملك خالد الدولي', short: 'مطار الملك خالد', sub: 'صالة 5', pos: { lng: 46.6988, lat: 24.9576 }, km: 14.2, min: 28, base: 29, recent: true },
  { id: 'riyadhpark', name: 'رياض بارك', short: 'رياض بارك', sub: 'طريق الملك فهد', pos: { lng: 46.6288, lat: 24.756 }, km: 6.4, min: 14, base: 19, recent: true },
  { id: 'home', name: 'البيت', short: 'البيت', sub: 'حي الورود، شارع الضباب', pos: { lng: 46.69, lat: 24.7244 }, km: 4.1, min: 11, base: 16, saved: 'home' },
  { id: 'work', name: 'الدوام', short: 'الدوام', sub: 'برج المملكة، العليا', pos: { lng: 46.6743, lat: 24.7114 }, km: 5.3, min: 13, base: 18, saved: 'work' },
  { id: 'boulevard', name: 'بوليفارد رياض سيتي', short: 'البوليفارد', sub: 'حي حطين', pos: { lng: 46.603, lat: 24.769 }, km: 17.8, min: 31, base: 34 },
  { id: 'kingdom', name: 'برج المملكة', short: 'برج المملكة', sub: 'طريق الملك فهد، العليا', pos: { lng: 46.6743, lat: 24.7114 }, km: 5.3, min: 13, base: 18 },
  { id: 'ksu', name: 'جامعة الملك سعود', short: 'جامعة الملك سعود', sub: 'الدرعية', pos: { lng: 46.6271, lat: 24.7225 }, km: 12.5, min: 22, base: 26 },
  { id: 'nakheel', name: 'النخيل مول', short: 'النخيل مول', sub: 'طريق عثمان بن عفان', pos: { lng: 46.713, lat: 24.769 }, km: 9.6, min: 18, base: 22 },
  { id: 'granada', name: 'غرناطة مول', short: 'غرناطة مول', sub: 'طريق الدمام', pos: { lng: 46.727, lat: 24.7835 }, km: 15.1, min: 25, base: 30 },
  { id: 'kapark', name: 'حديقة الملك عبدالله', short: 'حديقة الملك عبدالله', sub: 'حي الملز', pos: { lng: 46.7378, lat: 24.6655 }, km: 8.2, min: 17, base: 21 },
  { id: 'albujairi', name: 'حي البجيري', short: 'البجيري', sub: 'الدرعية التاريخية', pos: { lng: 46.5745, lat: 24.733 }, km: 19.4, min: 33, base: 36 },
  { id: 'front', name: 'واجهة الرياض', short: 'واجهة الرياض', sub: 'طريق المطار', pos: { lng: 46.744, lat: 24.828 }, km: 11.0, min: 20, base: 24 },
  { id: 'hospital', name: 'مستشفى الملك فيصل التخصصي', short: 'مستشفى الملك فيصل', sub: 'طريق الملك فهد', pos: { lng: 46.6758, lat: 24.6713 }, km: 7.7, min: 16, base: 20 },
]

export const STREETS = [
  'شارع العليا العام', 'طريق الملك فهد', 'شارع التحلية', 'شارع الأمير محمد بن عبدالعزيز',
  'طريق العروبة', 'شارع الضباب', 'طريق الملك عبدالله', 'شارع موسى بن نصير', 'شارع الثلاثين',
  'طريق الأمير تركي', 'شارع الأمير سلطان', 'طريق التخصصي',
]
export const DISTRICTS = ['حي العليا', 'حي السليمانية', 'حي الورود', 'حي الملز', 'حي المروج', 'حي الصحافة', 'حي الرحمانية', 'حي المعذر']

// Offline fallback when the address service can't be reached.
export function addressAt(p) {
  const gx = Math.floor(p.lng * 400)
  const gy = Math.floor(p.lat * 400)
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
  { id: 'cash', name: 'كاش', sub: 'تدفع للكابتن آخر المشوار', card: false },
]

export const PROMOS = {
  EVO10: { label: 'EVO10', kind: 'percent', value: 10, desc: 'خصم 10% على المشوار' },
  WELCOME: { label: 'WELCOME', kind: 'amount', value: 5, desc: 'خصم 5 ر.س' },
}

export const CAPTAIN_PREFS = [
  { id: 'any', name: 'أي كابتن', sub: 'أسرع كابتن متاح' },
  { id: 'top', name: 'تقييم 4.8 وأعلى', sub: 'ممكن يطوّل الانتظار شوي' },
  { id: 'quiet', name: 'مشوار هادي', sub: 'الكابتن بيعرف إنك تحب الهدوء' },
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

// Where the captain starts when he accepts (about 1.5 km away).
export const CAPTAIN_START = { lng: 46.6772, lat: 24.7082 }

// Nearby captains shown while searching, as offsets in metres from pickup.
export const SEARCH_CARS = [
  { dx: -260, dy: 180, r: 30 }, { dx: 320, dy: 240, r: -60 }, { dx: 210, dy: -280, r: 120 },
  { dx: -330, dy: -190, r: 200 }, { dx: 420, dy: -40, r: 80 }, { dx: -80, dy: 420, r: 160 },
]

export const CANCEL_REASONS_SEARCH = ['تأخرتوا تلقون كابتن', 'غيّرت رأيي', 'الموقع أو الوجهة غلط', 'بطلب بخيار ثاني', 'سبب ثاني']
export const CANCEL_REASONS_TRIP = ['الكابتن تأخر', 'الكابتن طلب مني ألغي', 'غيّرت رأيي', 'الموقع أو الوجهة غلط', 'سبب ثاني']
export const REPORT_REASONS = ['الكابتن يسوق بطريقة خطرة', 'السيارة أو اللوحة مختلفة', 'الكابتن طلب مني ألغي', 'مشكلة في السعر', 'شي ثاني']

export const CONTACTS = [
  { id: 'mom', name: 'أمي', sub: 'جهة اتصال طوارئ' },
  { id: 'ahmed', name: 'أحمد', sub: 'آخر مشاركة: أمس' },
  { id: 'sara', name: 'سارة', sub: '+966 5• ••• ••45' },
]

export const QUICK_REPLIES = ['أنا عند البوابة الرئيسية', 'نازل الحين', 'تقدر تنتظرني دقيقتين؟']

// Cancel policy: free for the first 3 minutes after the captain accepts,
// then 10% of the ride fare.
export const CANCEL_FEE_PCT = 10
export const FREE_CANCEL_SEC = 180 // sim seconds after acceptance
export const cancelFee = (price) => Math.max(1, Math.round((price * CANCEL_FEE_PCT) / 10) / 10)
export const CANCEL_POLICY = 'الإلغاء مجاني خلال أول 3 دقايق من قبول الكابتن، وبعدها 10% من قيمة المشوار'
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
