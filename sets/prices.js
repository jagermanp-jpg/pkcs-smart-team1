// ราคาทั้งหมดของหน้านี้อยู่ในไฟล์นี้ แก้ที่นี่ที่เดียว (บาท)
// s = ราคาตามไซส์, p = ราคาเดียวทุกไซส์, tier = ราคาตามจำนวน, pack = ขายเป็นชุดละกี่ชิ้น, null = รอราคา
const X2 = (a, b) => ({ S: a, M: a, L: a, XL: a, '2XL': b });
const X3 = (a, b) => ({ ...X2(a, b), '3XL': b });
const OX = p => ({ M: p, L: p, XL: p, '2XL': p, '3XL': p, '4XL': p });
const BAG = 'กระเป๋าและของสั่งผลิต ขั้นต่ำ 100 ชิ้น ขอราคาพิเศษ';
const bg = (c, n, z) => ({ n: c + ' ' + n + ' ' + z, p: null });
const PRODUCTS = {
  tee: { n: 'เสื้อยืด', g: 'เสื้อยืด', v: [
    { n: 'คอตตอน 100%', im: 'k_tee', s: { S: 90, M: 95, L: 100, XL: 105, '2XL': 135, '3XL': 165 } },
    { n: 'ผ้าโพลี', im: 'k_cpt', s: { S: 90, M: 95, L: 100, XL: 105, '2XL': 135, '3XL': 165 } }] },
  over: { n: 'เสื้อยืดโอเวอร์ไซส์', g: 'เสื้อยืด', v: [{ n: 'โอเวอร์ไซส์', im: 'k_over', s: { M: 140, L: 150, XL: 160, '2XL': 180 } }] },
  baby: { n: 'เสื้อเบบี้ที', g: 'เสื้อยืด', v: [{ n: 'เบบี้ที', s: { S: 100, M: 110, L: 120, XL: 130 } }] },
  crop: { n: 'เสื้อครอป', g: 'เสื้อยืด', v: [{ n: 'ครอป', im: 'k_crop', s: { S: 90, M: 95, L: 100, XL: 105 } }] },
  kid: { n: 'เสื้อยืดเด็ก', g: 'เสื้อยืด', v: [{ n: 'เด็ก', s: { S: 80, M: 80, L: 80 } }] },
  long: { n: 'เสื้อยืดแขนยาว', g: 'เสื้อยืด', v: [{ n: 'แขนยาว', s: { S: 120, M: 130, L: 140, XL: 150, '2XL': 170 } }] },
  sweat: { n: 'สเวตเตอร์', g: 'เสื้อยืด', v: [{ n: 'สเวตเตอร์', s: { S: 150, M: 160, L: 170, XL: 180 } }] },
  polo: { n: 'โปโล TK Micro', g: 'โปโล', v: [{ n: 'TK Micro', im: 'k_polo', s: X2(190, 210) }] },
  cot: { n: 'โปโลคอตตอน', g: 'โปโล', v: [{ n: 'คอตตอน 100%', im: 'k_cota', s: X2(300, 320) }, { n: 'คอตตอนสแปนเด็กซ์', im: 'k_cotb', s: X2(330, 350) }] },
  ps013: { n: 'โปโล Poligan S Lite PS013/PS014', g: 'โปโล', d: 'ปกขลิบสี ชายมีกระเป๋า หญิงไม่มีกระเป๋า', v: [{ n: 'ชาย PS013', s: X3(210, 240) }, { n: 'หญิง PS014', s: X3(210, 240) }] },
  ps003: { n: 'โปโล Poligan S PS003/PS004', g: 'โปโล', d: 'ผ้าไมโครทอ 2 ชั้น ชายมีกระเป๋า หญิงไม่มีกระเป๋า', v: [{ n: 'ชาย PS003', s: { ...X3(218, 248), '4XL': 339, '5XL': 349, '6XL': 369 } }, { n: 'หญิง PS004', s: X3(218, 248) }] },
  ps019: { n: 'โปโลปกเชิ้ต Poligan S PS019', g: 'โปโล', d: 'ผ้า SuperFlow ใส่ได้ทั้งชายหญิง ไม่มีกระเป๋า', v: [{ n: 'PS019', s: { XS: 275, ...X3(275, 305), '4XL': 389, '5XL': null, '6XL': 429 } }] },
  ps023: { n: 'โปโลแขนยาว Poligan S PS023', g: 'โปโล', d: 'ใส่ได้ทั้งชายหญิง', v: [{ n: 'PS023', s: { XS: 265, ...X3(265, 295) } }] },
  pg007: { n: 'โปโล Poligan PG007/PG008', g: 'โปโล', d: 'ปกเรียบ ปลายแขนปล่อย', v: [{ n: 'ชาย PG007', s: X3(275, 305) }, { n: 'หญิง PG008', s: X3(275, 305) }] },
  cpoly: { n: 'โปโลสั่งตัด', g: 'โปโล', min: 60, inc: 'รวมปักอกซ้ายหรือขวา 1 จุดแล้ว', lead: [25, 30],
    extra: { n: 'แบบตัดต่อ เริ่มต้น +50', p: 50 },
    v: [{ n: 'ผ้า TK', p: 220 }, { n: 'ผ้า TC Micro', p: 250 }, { n: 'ผ้า CVC', p: 270 }, { n: 'ผ้า Lacoste', p: 300 }, { n: 'ผ้า Dry Tech', p: 350 }] },
  subt: { n: 'เสื้อพิมพ์ลายทั้งตัว คอกลม/คอวี', g: 'พิมพ์ลายทั้งตัว', full: 1, lead: [15, 20], extra: { n: 'แขนยาว +30', p: 30 },
    v: [{ n: 'คอกลม', tier: [[10, 250], [50, 220], [100, 200], [200, 180], [500, 150], [1000, 120]] }, { n: 'คอวี', tier: [[10, 250], [50, 220], [100, 200], [200, 180], [500, 150], [1000, 120]] }] },
  subp: { n: 'เสื้อพิมพ์ลายทั้งตัว คอปก', g: 'พิมพ์ลายทั้งตัว', full: 1, lead: [15, 20], extra: { n: 'แขนยาว +30', p: 30 },
    v: [{ n: 'คอปก', tier: [[10, 300], [50, 250], [100, 220], [200, 200], [500, 180], [1000, 160]] }] },
  apron: { n: 'ผ้ากันเปื้อนคอมทวิว', g: 'ครัวและบริการ', one: 1, lead: [15, 20], v: [{ n: 'เต็มตัว', im: 'k_apron', p: 180 }, { n: 'ครึ่งตัว', im: 'k_aprh', p: 150 }] },
  apronx: { n: 'ผ้ากันเปื้อนพรีเมียม', g: 'ครัวและบริการ', one: 1, lead: [15, 20], v: [{ n: 'แคนวาส เต็มตัว', im: 'k_apx', p: 350 }, { n: 'ยีนส์ เต็มตัว', im: 'k_apx', p: 450 }] },
  chef: { n: 'เสื้อเชฟ', g: 'ครัวและบริการ', d: 'มีสีขาวและดำ รูปเป็นแบบแขนสั้น', v: [{ n: 'แขนสั้น', im: 'g_chefw', s: X2(490, 510) }, { n: 'แขนยาว', im: 'g_chefw', s: X2(590, 610) }] },
  scrub: { n: 'ชุดสครับ', g: 'ครัวและบริการ', d: 'แจ้งไซส์ในช่องรายละเอียด', v: [{ n: 'เฉพาะเสื้อ', p: 250, im: 'g_scrubt' }, { n: 'ทั้งชุด', p: 390, im: 'g_scrub' }] },
  shirt: { n: 'เสื้อเชิ้ต Oxford', g: 'ครัวและบริการ', v: [{ n: 'คอปก แขนสั้น', s: OX(300) }, { n: 'คอปก แขนยาว', im: 'k_shl', s: OX(350) }, { n: 'คอจีน แขนสั้น', im: 'shirtm', s: OX(350) }, { n: 'คอจีน แขนยาว', im: 'k_shml', s: OX(400) }] },
  mech: { n: 'เสื้อช่างแขนสั้น', g: 'งานช่าง', lead: [15, 20], v: [{ n: 'สีพื้น', s: X2(250, 270) }, { n: 'ตัดต่อ', im: 'k_mechp', s: X2(280, 300) }, { n: 'ตัดต่อสะท้อนแสง', s: X2(350, 370) }] },
  refl: { n: 'เสื้อช่างแขนยาวสะท้อนแสง', g: 'งานช่าง', lead: [15, 20], v: [{ n: 'ตัดต่อสะท้อนแสง', im: 'k_refl', s: X2(450, 470) }] },
  work: { n: 'เสื้อคนงาน', g: 'งานช่าง', one: 1, pack: 12, d: 'ฟรีไซส์ ขายเป็นโหล', v: [{ n: 'ผ้า TK แขนสั้น', p: 750 }, { n: 'ผ้า TK แขนยาว', p: 850 }, { n: 'ผ้า IB แขนสั้น', im: 'k_ib', p: 850 }, { n: 'ผ้า IB แขนยาว', im: 'k_ib', p: 950 }] },
  jack: { n: 'แจ็กเก็ตสำเร็จรูป', g: 'งานช่าง', v: [{ n: 'แจ็กเก็ต', im: 'k_jack', s: { S: 450, M: 450, L: 450, XL: 450, '2XL': 470, '3XL': 480, '4XL': 490, '5XL': 500 } }] },
  cap: { n: 'หมวก', g: 'หมวก กระเป๋า ร่ม', one: 1, cap: 1, lead: [15, 20], v: [{ n: 'แก๊ป', im: 'k_cap', p: 100 }, { n: 'เบสบอล', im: 'k_cap', p: 100 }, { n: 'ฟองน้ำ', p: 100, im: 'g_capfoam' }, { n: 'ฮิปฮอป', im: 'k_hip', p: 100 }, { n: 'บัคเก็ต', im: 'k_buck', p: 120 }, { n: 'เดินป่า', p: 150, im: 'g_caphike' }, { n: 'เด็ก', im: 'k_kcap', p: 95 }] },
  tote: { n: 'กระเป๋าผ้าดิบ', g: 'หมวก กระเป๋า ร่ม', one: 1, lead: [15, 20], v: [{ n: '12×14 นิ้ว', p: 40, im: 'g_tote12' }, { n: '13×15 นิ้ว', p: 50, im: 'g_tote13' }, { n: '14×16 นิ้ว', p: 60, im: 'g_tote14' }] },
  umb: { n: 'ร่ม', g: 'หมวก กระเป๋า ร่ม', one: 1, lead: [15, 20], v: [{ n: 'ร่มพับ', im: 'k_umf', p: 150 }, { n: '22 นิ้ว', p: 150 }, { n: 'กอล์ฟ 30 นิ้ว เกรด B', im: 'k_umg', p: 300 }, { n: 'กอล์ฟ 30 นิ้ว เกรด A', im: 'k_umg', p: 390 }] },
  // กระเป๋าสั่งผลิต ใช้รหัสของร้านเอง
  bcanvas: { n: 'กระเป๋าผ้าแคนวาส', g: BAG, q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้หรือลายของคุณได้', v: [
    bg('CV-01', 'ทรงแบน หูยาว', '35×45 ก้น 12 ซม.'), { ...bg('CV-02', 'ทูโทน มีซิป', '53×38 ก้น 15 ซม.'), im: 'g_cv02' }, { ...bg('CV-03', 'หูเชือก ตาไก่โลหะ', '35×40 ก้น 6 ซม.'), im: 'brope' }, { ...bg('CV-04', 'มีช่องด้านนอก', '31×33 ก้น 12 ซม.'), im: 'g_cv04' }, { ...bg('CV-05', 'ชายหาด หูเชือก พิมพ์ลาย', '55×38 ก้น 15 ซม.'), im: 'brope' }] },
  bjute: { n: 'กระเป๋ากระสอบ', g: BAG, q: 1, min: 100, d: 'สั่งผลิตตามแบบ ขนาดปรับใกล้เคียงได้ พิมพ์โลโก้ได้', v: [{ n: 'ขนาดประมาณ A5', p: null }, { n: 'ขนาดประมาณ A4', p: null }, { n: 'ขนาดประมาณ A3', p: null }, { n: 'กำหนดขนาดเอง', p: null }] },
  bshop: { n: 'กระเป๋าช้อปปิ้ง', g: BAG, bag: 'shop', q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้ได้', v: [
    { ...bg('SH-01', 'สปันบอนด์ มีก้น', '32×38×25 ซม.'), im: 'bnon' }, { ...bg('SH-02', 'เคลือบ พิมพ์สีเต็มใบ', '50×37×20 ซม.'), im: 'g_sh02' }, { ...bg('SH-03', 'ไนลอนย่น พับเก็บได้', '34×42×10 ซม.'), im: 'g_sh03' }, { ...bg('SH-04', 'พับเก็บในซอง มีคลิป', '30×50 ซม. รวมหู'), im: 'g_sh04' }, { ...bg('SH-05', 'พับได้ เกี่ยวรถเข็น', '37×32×25 ซม.'), im: 'g_sh05' }, { ...bg('SH-06', 'สปันบอนด์ใส่รถเข็น', '32×38×25 ซม.'), im: 'bnon' }] },
  bpvc: { n: 'กระเป๋า PVC ใส', g: BAG, bag: 'pvc', q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้ได้', v: [
    { ...bg('PV-01', 'โฮโลแกรม', '40×35×13 ซม.'), im: 'g_pvholo' }, { ...bg('PV-02', 'โฮโลแกรม สายทอ', '40×30×10 ซม.'), im: 'g_pvholo' }, { ...bg('PV-03', 'ใสสี', '40×34×8 ซม.'), im: 'g_pvclear' }, { ...bg('PV-04', 'ใสสี ก้นกว้าง', '35×28×17 ซม.'), im: 'g_pvclear' }, { ...bg('PV-05', 'เคลือบตาข่าย มีสายสะพาย', '40×34×8 ซม.'), im: 'g_pv05' }] },
  bsport: { n: 'กระเป๋ากีฬาและชายหาด', g: BAG, bag: 'duffel', q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้ได้', v: [
    { ...bg('SP-01', 'ตาข่ายแห้งไว มีช่องกันน้ำ', '43×39.5×24 ซม.'), im: 'g_sp01' }, { ...bg('SP-02', 'ดัฟเฟิลใบใหญ่ มีสายสะพาย', '75×40×35 ซม.'), im: 'g_sp02' }, { ...bg('SP-03', 'ใส่ขวดน้ำ ติดแม่เหล็ก', '11.5×23 ซม.'), im: 'g_sp03' }] },
  bdraw: { n: 'เป้หูรูดและกระเป๋าสะพาย', g: BAG, bag: 'draw', q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้ได้', v: [
    { n: 'DR-01 เป้หูรูดผ้าร่ม (ร้านยืนยันขนาด)', p: null, im: 'g_dr01' }, { ...bg('DR-02', 'สะพายข้างใบเล็ก', '15×18 ซม.'), im: 'g_dr02' }] },
  bcool: { n: 'กระเป๋าเก็บความเย็น', g: BAG, bag: 'cool', q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้ได้', v: [
    { ...bg('CL-01', 'ใบเล็ก หูหิ้ว', '26×18×16 ซม.'), im: 'g_cl01' }, { ...bg('CL-02', 'ทรงสูงใส่เครื่องดื่ม มีสายสะพาย', '19×42×7 ซม.'), im: 'g_cl02' }] },
  bbread: { n: 'ถุงหูรูด', g: BAG, q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์โลโก้ได้', v: [{ ...bg('BR-01', 'ทรงสูง', '35×47 ซม.'), im: 'bcord' }, { ...bg('BR-02', 'ทรงกว้าง', '39×29 ซม.'), im: 'bcord' }] },
  btowel: { n: 'ผ้าชายหาด', g: BAG, q: 1, min: 100, d: 'สั่งผลิตตามแบบ พิมพ์ลายหรือโลโก้ของคุณได้', v: [{ n: 'TW-01 ไมโครไฟเบอร์ พิมพ์เต็มผืน 100×170 ซม.', p: null }, { n: 'กำหนดขนาดเอง', p: null }] },
  bkid: { n: 'เซ็ตผ้ากันเปื้อนเด็ก', g: BAG, bag: 'kidset', q: 1, min: 100, d: 'ผ้ากันเปื้อนและหมวกเชฟเด็ก พิมพ์โลโก้หรือลายของคุณได้', v: [{ n: 'KD-01 แจ้งขนาดในรายละเอียด', p: null, im: 'g_kd01' }] }
};
// งานโลโก้: col/block = ราคาต่อสีและค่าบล็อกต่อสี
const LOGOS = {
  e1: { n: 'ปัก อกซ้าย', c: 'ปัก หน้าหมวก', p: 50, lead: [7, 10] },
  e2: { n: 'ปัก ต้นคอ', p: 60, lead: [7, 10] },
  e3: { n: 'ปัก กลางหลัง', p: 100, lead: [7, 10] },
  d1: { n: 'DFT เล็ก 10 ซม.', c: 'DFT เล็ก 10 ซม.', p: 50, lead: [3, 5] },
  d2: { n: 'DFT A5', p: 80, lead: [3, 5] },
  d3: { n: 'DFT A4', p: 100, lead: [3, 5] },
  d4: { n: 'DFT A3', p: 150, lead: [3, 5] },
  s1: { n: 'สกรีน ไม่เกิน A4', col: 15, block: 300, lead: [7, 7] },
  s2: { n: 'สกรีน A3', col: 30, block: 500, lead: [7, 7] },
  u1: { n: 'พิมพ์ UV 8–10 ซม.', c: 'พิมพ์ UV หน้าหมวก', p: 100, min: 10 }
};
// สินค้าที่ให้เลือกในแต่ละธุรกิจ [สินค้า, แบบ] ลูกค้ากดเลือกเอง
// w: ของที่คนในทีมใส่, g: ของสำหรับลูกค้าหรือแขก (gl คือหัวข้อ)
const BUSINESSES = [
  { id: 'cafe', n: 'คาเฟ่', w: [['tee', 0], ['polo', 0], ['apron', 0], ['apronx', 0], ['cap', 0]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['bcanvas', 0], ['bbread', 0], ['bcool', 0]], gl: 'ของขายและของแจกลูกค้า' },
  { id: 'rest', n: 'ร้านอาหาร', w: [['polo', 0], ['tee', 0], ['apron', 0], ['apron', 1], ['chef', 0], ['cap', 0]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['bshop', 0], ['bcool', 0], ['bkid', 0]], gl: 'ของขายและของแจกลูกค้า' },
  { id: 'hotel', n: 'โรงแรม รีสอร์ต', w: [['polo', 0], ['ps019', 0], ['cot', 1], ['shirt', 0], ['shirt', 1], ['shirt', 2]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['umb', 3], ['cap', 4], ['bjute', 1], ['bsport', 0], ['btowel', 0], ['bcanvas', 4]], gl: 'ของใช้และของที่ระลึกสำหรับแขก' },
  { id: 'spa', n: 'Wellness Spa', w: [['shirt', 2], ['polo', 0], ['scrub', 1], ['apron', 0]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['bjute', 1], ['btowel', 0], ['bcanvas', 2]], gl: 'ของใช้และของที่ระลึกสำหรับลูกค้า' },
  { id: 'tour', n: 'ท่องเที่ยว ดำน้ำ เจ็ตสกี', w: [['tee', 1], ['long', 0], ['subp', 0], ['cap', 4], ['cap', 5]], wl: 'ชุดพนักงาน', g: [['tote', 2], ['bsport', 0], ['bpvc', 4], ['bdraw', 0], ['bcool', 1], ['btowel', 0]], gl: 'ของใช้และของที่ระลึกสำหรับลูกทัวร์' },
  { id: 'yacht', n: 'เรือยอชต์ นำเที่ยว', w: [['polo', 0], ['ps003', 0], ['ps023', 0], ['jack', 0], ['cap', 0]], wl: 'ชุดพนักงาน', g: [['tote', 2], ['btowel', 0], ['bcanvas', 4], ['bpvc', 0], ['bcool', 1]], gl: 'ของใช้และของที่ระลึกสำหรับแขก' },
  { id: 'clinic', n: 'คลินิก', w: [['scrub', 1], ['scrub', 0], ['polo', 0], ['shirt', 0]], wl: 'ชุดพนักงาน', g: [['tote', 0], ['bshop', 0], ['bdraw', 1]], gl: 'ของแจกคนไข้และลูกค้า' },
  { id: 'nail', n: 'ร้านทำเล็บ', w: [['apron', 1], ['apron', 0], ['baby', 0], ['tee', 0]], wl: 'ชุดพนักงาน', g: [['tote', 0], ['bpvc', 3], ['bdraw', 1]], gl: 'ของขายและของแจกลูกค้า' },
  { id: 'hair', n: 'ร้านเสริมสวย', w: [['tee', 0], ['polo', 0], ['apron', 0], ['apronx', 1]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['bshop', 0], ['bpvc', 2]], gl: 'ของขายและของแจกลูกค้า' },
  { id: 'wash', n: 'Car wash ล้างรถ', w: [['tee', 1], ['polo', 0], ['mech', 0], ['cap', 0]], wl: 'ชุดพนักงาน', g: [['tote', 0], ['umb', 0], ['bshop', 0], ['bcool', 0]], gl: 'ของแจกลูกค้า' },
  { id: 'build', n: 'ก่อสร้าง รับเหมา', w: [['tee', 1], ['work', 1], ['mech', 1], ['refl', 0], ['cap', 5]], wl: 'ชุดพนักงาน', g: [['tote', 2], ['umb', 2], ['bshop', 0], ['bcool', 1]], gl: 'ของแจกลูกค้า' },
  { id: 'guard', n: 'รักษาความปลอดภัย', w: [['polo', 0], ['mech', 0], ['tee', 0], ['jack', 0], ['cap', 0]], wl: 'ชุดเจ้าหน้าที่', g: [['bsport', 1], ['bdraw', 0]], gl: 'กระเป๋าสำหรับทีม' },
  { id: 'bank', n: 'ธนาคาร Exchange', w: [['polo', 0], ['ps019', 0], ['shirt', 0], ['shirt', 1], ['jack', 0]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['umb', 0], ['umb', 1], ['bjute', 1], ['bshop', 3]], gl: 'ของขวัญและของที่ระลึกลูกค้า' },
  { id: 'office', n: 'บริษัท ออฟฟิศ', w: [['polo', 0], ['ps003', 0], ['cot', 0], ['shirt', 1], ['jack', 0]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['umb', 0], ['bcanvas', 0], ['bcool', 0]], gl: 'ของขวัญและของที่ระลึก' },
  { id: 'school', n: 'โรงเรียน มหาวิทยาลัย', w: [['polo', 0], ['tee', 0], ['subt', 0], ['subp', 0], ['jack', 0], ['kid', 0]], wl: 'เสื้อนักเรียนและบุคลากร', g: [['tote', 1], ['cap', 0], ['bdraw', 0], ['bkid', 0]], gl: 'กระเป๋าและของที่ระลึก' },
  { id: 'sport', n: 'งานกีฬา งานวิ่ง', w: [['subt', 0], ['subt', 1], ['subp', 0], ['tee', 1]], wl: 'เสื้อกีฬา', g: [['tote', 0], ['cap', 0], ['bdraw', 0], ['bsport', 2], ['bsport', 1]], gl: 'ของแจกนักกีฬา' },
  { id: 'event', n: 'งานอีเวนต์', w: [['tee', 0], ['polo', 0], ['subp', 0], ['cap', 0]], wl: 'เสื้อและหมวกทีมงาน', g: [['tote', 1], ['umb', 0], ['bshop', 1], ['bcanvas', 0], ['bpvc', 0]], gl: 'ของแจกในงาน' },
  { id: 'wedding', n: 'งานแต่ง Wedding', w: [['tee', 0], ['shirt', 2]], wl: 'เสื้อสำหรับงาน', g: [['tote', 1], ['umb', 0], ['bjute', 0], ['bcanvas', 2], ['bdraw', 1]], gl: 'ของชำร่วย' },
  { id: 'brand', n: 'เจ้าของแบรนด์', w: [['tee', 0], ['over', 0], ['baby', 0], ['crop', 0], ['long', 0], ['sweat', 0]], wl: 'เสื้อสำหรับทำแบรนด์', g: [['tote', 2], ['cap', 0], ['cap', 3], ['cap', 4], ['bcanvas', 1], ['bpvc', 1], ['bshop', 2]], gl: 'กระเป๋าและหมวก' },
  { id: 'other', n: 'ธุรกิจอื่น ๆ', w: [['tee', 0], ['polo', 0], ['shirt', 0], ['apron', 0], ['jack', 0], ['cap', 0]], wl: 'ชุดพนักงาน', g: [['tote', 1], ['umb', 0], ['bcanvas', 0], ['bshop', 0], ['bcool', 0]], gl: 'ของแจกและของที่ระลึก' }
];
// แพ็กเกจ: งบก่อน VAT
const PACKS = [[3000, 'สตาร์เตอร์'], [5000, 'สตาร์เตอร์'], [10000, 'มาตรฐาน']];
const VAT = 0.07;                             // ราคาทั้งหมดยังไม่รวม VAT
const SPLIT = { S: 2, M: 3, L: 3, XL: 2 };   // สัดส่วนไซส์ตั้งต้นก่อนลูกค้าแก้

// ---- คำนวณ ----
function splitSizes(v, q) {
  const k = Object.keys(v.s).filter(x => SPLIT[x]), sum = k.reduce((a, x) => a + SPLIT[x], 0), out = {};
  let left = q;
  k.map(x => [x, q * SPLIT[x] / sum]).forEach(([x, e]) => { out[x] = Math.floor(e); left -= out[x]; });
  k.sort((a, b) => (q * SPLIT[b] / sum % 1) - (q * SPLIT[a] / sum % 1));
  for (let i = 0; left > 0; i++, left--) out[k[i % k.length]]++;
  return out;
}
function tierPrice(t, q) { let p = t[0][1]; for (const [m, x] of t) if (q >= m) p = x; return p; }
function calc(it) {
  const P = PRODUCTS[it.p], v = P.v[it.v], notes = [];
  const q = it.q | 0;
  if (!q) return { q: 0, n: 0, total: 0, notes, wait: false, lines: [] };
  let n = q;
  if (P.pack) { n = Math.ceil(q / P.pack) * P.pack; if (n > q) notes.push('ขายเป็นโหล คิดเป็น ' + n + ' ตัว'); }
  const min = P.min || (v.tier ? v.tier[0][0] : 1);
  if (n < min) { n = min; notes.push(P.q ? 'สั่งผลิตขั้นต่ำ ' + min + ' ชิ้น' : 'ขั้นต่ำ ' + min + ' ตัว จึงคิดราคาที่ ' + min + ' ตัว'); }
  let goods = 0, wait = false;
  if (v.s) for (const z in it.sz) { goods += (it.sz[z] | 0) * (v.s[z] || 0); if (it.sz[z] > 0 && v.s[z] === null) wait = true; }
  else if (v.tier) {
    goods = n * tierPrice(v.tier, n);
    const nx = v.tier.find(t => t[0] > n), add = it.x ? P.extra.p : 0;
    if (nx && nx[0] * (nx[1] + add) < goods + n * add) notes.push('เพิ่มเป็น ' + nx[0] + ' ตัว ราคารวมถูกลงกว่านี้');
  } else if (v.p === null) wait = true;
  else goods = P.pack ? n / P.pack * v.p : n * v.p;
  if (it.x && P.extra) goods += n * P.extra.p;
  const lines = [];
  let logo = 0;
  for (const l of it.l) {
    const L = LOGOS[l.k], c = l.c || 1; let a;
    if (L.col) { a = c * (L.col * n + L.block); lines.push(L.n + ' ' + c + ' สี (รวมค่าบล็อก ' + (c * L.block).toLocaleString('en') + ')'); }
    else { const m = Math.max(n, L.min || 0); a = L.p * m; lines.push(P.cap && L.c ? L.c : L.n); if (m > n) notes.push('พิมพ์ UV ขั้นต่ำ ' + m + ' ชิ้น'); }
    logo += a;
  }
  let lead = P.lead ? [...P.lead] : [0, 0], ask = false;
  for (const l of it.l) { const L = LOGOS[l.k].lead; if (L) lead = [Math.max(lead[0], L[0]), Math.max(lead[1], L[1])]; else ask = true; }
  if (lead[1] === 0) ask = true;
  return { q, n, goods, logo, total: goods + logo, wait, notes, lines, lead, ask };
}
function calcAll(items) {
  const r = items.map(calc), pcs = r.reduce((a, x) => a + x.n, 0);
  let lead = [0, 0];
  r.forEach(x => { if (x.n) lead = [Math.max(lead[0], x.lead[0]), Math.max(lead[1], x.lead[1])]; });
  if (r.reduce((a, x, i) => a + (PRODUCTS[items[i].p].q ? 0 : x.n), 0) > 100 && lead[1]) lead = [lead[0] + 3, lead[1] + 5];
  return { r, pcs, lead, ask: r.some(x => x.n && x.ask), logo: r.reduce((a, x) => a + (x.logo || 0), 0), total: r.reduce((a, x) => a + x.total, 0), wait: r.some(x => x.n && x.wait) };
}
function makeItem(p, v, q, l, m) {
  const it = { p, v, q, l: l.map(k => ({ k, c: 1 })), x: false, m: m || 0, own: false };
  if (PRODUCTS[p].v[v].s) it.sz = splitSizes(PRODUCTS[p].v[v], q);
  return it;
}
// โลโก้เล็ก 1 จุดที่ใส่ให้ตอนเลือก "ใส่โลโก้"
const small = p => ['tee', 'over', 'baby', 'crop', 'kid', 'long', 'sweat', 'tote', 'umb'].includes(p) ? 'd1' : 'e1';
// จำนวนมากที่สุดที่ซื้อได้ในงบ ถ้าขั้นต่ำยังเกินงบ ได้ 0
function fit(p, v, l, money) {
  const P = PRODUCTS[p], V = P.v[v], step = P.pack || 1, min = Math.max(P.pack || 1, P.min || 0, V.tier ? V.tier[0][0] : 1);
  const cost = n => calc(makeItem(p, v, n, l)).total;
  if (P.q || cost(min) > money) return 0;
  let a = min, b = min;
  while (b < 20000 && cost(b) <= money) { a = b; b += Math.max(step, Math.floor(b / step) * step); }
  while (b - a > step) { const m = a + Math.floor((b - a) / 2 / step) * step; if (m === a) break; if (cost(m) <= money) a = m; else b = m; }
  return a;
}
if (typeof module !== 'undefined') module.exports = { PRODUCTS, LOGOS, BUSINESSES, calc, calcAll, makeItem, fit, small, PACKS, splitSizes };
