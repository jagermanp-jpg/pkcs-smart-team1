// Fast Track ของหน้าเว็บบรีฟ: รับบรีฟ เก็บลงตาราง briefs และส่งใบสรุปเข้ากลุ่ม LINE
// แยกจากระบบจอร้าน ไม่รับ webhook จาก LINE เอง ใช้แค่ "อ่าน" ตารางข้อความเข้าของจอร้าน เพื่อหาว่าใครส่งบรีฟเข้ามา
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
const safeEqual = (a, b) => { const h = x => createHash('sha256').update(String(x)).digest(); return timingSafeEqual(h(a), h(b)); };

const BUCKET = 'briefs';
const TEAM = 'https://pkcs-brief-2027.vercel.app/team.html';
export const ORIGINS = ['https://pkcs-brief-2027.vercel.app', 'https://brief.phuketcolourscreen.co'];
const HOLIDAYS = [{ from: '2026-12-26', to: '2027-01-03', th: 'หยุดปีใหม่', en: 'New Year holiday' }];
const DAY = 86400000;
export const STATUS = { new: 'ยังไม่มีคนรับ', accepted: 'รับเรื่องแล้ว', incomplete: 'ข้อมูลไม่ครบ', quote: 'ส่งต่อทำใบเสนอราคา' };
const KIND = { new: 'ลูกค้าใหม่', again: 'ลูกค้าเดิมสั่งเพิ่ม', help: 'ขอคำแนะนำ', track: 'ติดตามออเดอร์' };
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const codeOf = b => 'PK-' + String(b.no).padStart(4, '0');
const thDay = d => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : 'ยังไม่ระบุ');

export function createBriefDb(env, fetchImpl = fetch) {
  const url = String(env.SUPABASE_URL).replace(/\/+$/, ''), key = env.SUPABASE_SERVICE_KEY;
  const headers = { apikey: key, ...(key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + key }) };
  async function call(path, { method = 'GET', body, prefer, type } = {}) {
    const res = await fetchImpl(url + path, {
      method, signal: AbortSignal.timeout(8000),
      headers: { ...headers, 'Content-Type': type || 'application/json', ...(prefer ? { Prefer: prefer } : {}), ...(type ? { 'x-upsert': 'true' } : {}) },
      body: body === undefined ? undefined : type ? body : JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`Supabase ${method} ${path.split('?')[0]} -> ${res.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : null;
  }
  const T = '/rest/v1/briefs', q = encodeURIComponent, rep = 'return=representation';
  return {
    async latest(k) { return (await call(`${T}?key=eq.${q(k)}&select=*&order=no.desc&limit=1`))[0] || null; },
    async get(no) { return (await call(`${T}?no=eq.${no}&select=*`))[0] || null; },
    async insert(r) { return (await call(T, { method: 'POST', body: r, prefer: rep }))[0]; },
    async update(no, r) { return (await call(`${T}?no=eq.${no}`, { method: 'PATCH', body: r, prefer: rep }))[0] || null; },
    // จองสิทธิ์ส่งเข้ากลุ่ม คืน true เฉพาะคนแรก
    async claim(no, at) { return (await call(`${T}?no=eq.${no}&notified_at=is.null`, { method: 'PATCH', body: { notified_at: at }, prefer: rep })).length > 0; },
    async unsent() { return call(`${T}?confirmed_at=not.is.null&notified_at=is.null&select=*&order=no.asc&limit=10`); },
    async recent(sinceIso) { return call(`${T}?created_at=gte.${q(sinceIso)}&select=*&order=no.desc&limit=300`); },
    async countSince(sinceIso, ip) { return (await call(`${T}?created_at=gte.${q(sinceIso)}${ip ? '&ip_hash=eq.' + ip : ''}&select=no&limit=400`)).length; },
    async inbound(sinceIso, untilIso) { return call(`/rest/v1/inbound_messages?ts=gte.${q(sinceIso)}&ts=lte.${q(untilIso)}&type=eq.text&user_id=like.U*&message_id=not.like.j:*&select=user_id,ts,quote_request&order=ts.asc&limit=200`); },
    async lineName(id) { return (await call(`/rest/v1/line_users?user_id=eq.${q(id)}&select=display_name`))[0]?.display_name || ''; },
    async unnamed() { return call(`${T}?line_user_id=not.is.null&line_name=is.null&select=*&order=no.desc&limit=10`); },
    async setting(k) { return (await call(`/rest/v1/brief_settings?k=eq.${q(k)}&select=v`))[0]?.v || ''; },
    async setSetting(k, v) { await call('/rest/v1/brief_settings?on_conflict=k', { method: 'POST', body: { k, v, updated_at: new Date().toISOString() }, prefer: 'resolution=merge-duplicates,return=minimal' }); },
    async upload(path, buf, type) { await call(`/storage/v1/object/${BUCKET}/${path}`, { method: 'POST', body: buf, type }); },
    async sign(paths, seconds) {
      if (!paths.length) return {};
      const rows = await call(`/storage/v1/object/sign/${BUCKET}`, { method: 'POST', body: { expiresIn: seconds, paths } });
      return Object.fromEntries(rows.filter(r => r.signedURL).map(r => [r.path, url + '/storage/v1' + r.signedURL]));
    }
  };
}

const MAGIC = { 'image/jpeg': b => b[0] === 0xff && b[1] === 0xd8, 'image/png': b => b[0] === 0x89 && b[1] === 0x50, 'image/webp': b => b.toString('latin1', 8, 12) === 'WEBP' };
function picture(data, max) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof data === 'string' ? data : '');
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  return buf.length > 100 && buf.length <= max && MAGIC[m[1]](buf) ? { buf, type: m[1], ext: m[1].slice(6).replace('jpeg', 'jpg') } : null;
}

// ข้อมูลออกเอกสาร เก็บแยกช่องไว้ ให้ส่งต่อไปสร้างผู้ติดต่อ/ใบเสนอราคาใน PEAK ได้ภายหลัง
export function taxOf(t) {
  if (t?.type === 'cash') return { type: 'cash' };
  if (t?.type !== 'tax') return null;
  const id = str(t.id, 13), branch = str(t.branch, 5);
  return { type: 'tax', name: str(t.name, 150), id: /^\d{13}$/.test(id) ? id : '', branch: /^\d{5}$/.test(branch) ? branch : '', address: str(t.address, 300), email: str(t.email, 100) };
}
export async function submit(db, body, ip, env, fetchImpl = fetch, now = Date.now(), later = null) {
  const bad = { status: 400, body: { error: 'bad_request' } };
  const key = str(body?.key, 60), ref = str(body?.ref, 4).toUpperCase(), text = str(body?.text, 6000), name = str(body?.name, 80);
  if (!/^[\w-]{20,60}$/.test(key) || !/^[A-Z0-9]{4}$/.test(ref) || !text || !name || !KIND[body.kind]) return bad;
  const image = picture(body.image, 2.5 * 1024 * 1024);
  if (!image || image.type !== 'image/jpeg') return bad;
  const ip_hash = createHash('sha256').update('brief:' + (ip || '')).digest('hex').slice(0, 24);
  const hour = new Date(now - 3600000).toISOString();
  if (await db.countSince(hour, ip_hash) >= 6 || await db.countSince(hour) >= 40 || await db.countSince(new Date(now - DAY).toISOString()) >= 150) return { status: 429, body: { error: 'too_many' } };
  const date = str(body.date, 10);
  const row = {
    key, ref, kind: body.kind, name, org: str(body.org, 100), phone: str(body.phone, 30),
    need_date: /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date) ? date : null,
    rush: body.rush === true, missing: (Array.isArray(body.missing) ? body.missing : []).slice(0, 12).map(x => str(x, 40)).filter(Boolean), tax: taxOf(body.tax), body: text, ip_hash
  };
  const prev = await db.latest(key);
  // ส่งครั้งก่อนไม่สำเร็จกลางทาง = ใช้ใบเดิม / ส่งสำเร็จแล้วและแก้ใหม่ = ออกใบใหม่ที่อ้างถึงใบเดิม
  const saved = prev && !prev.confirmed_at ? await db.update(prev.no, row) : await db.insert({ ...row, replaces: prev ? prev.no : null });
  const dir = `${saved.no}-${createHash('sha256').update(key).digest('hex').slice(0, 24)}`;
  const files = [], stamp = now.toString(36);
  const jobs = [db.upload(`${dir}/summary-${stamp}.jpg`, image.buf, image.type)];
  for (const [i, f] of (Array.isArray(body.files) ? body.files : []).slice(0, 4).entries()) {
    const p = picture(f?.data, 1.5 * 1024 * 1024);
    if (!p) continue;
    const path = `${dir}/${i}-${stamp}.${p.ext}`;
    files.push({ label: f.label === 'logo' ? 'โลโก้' : 'รูปอ้างอิง', path });
    jobs.push(db.upload(path, p.buf, p.type));
  }
  await Promise.all(jobs);
  const b = await db.update(saved.no, { image_path: `${dir}/summary-${stamp}.jpg`, files, status: 'new', confirmed_at: new Date(now).toISOString() });
  // ตอบหน้าเว็บก่อน แล้วค่อยรอชื่อ LINE เบื้องหลัง (ลูกค้าต้องได้หน้าเว็บตอบกลับก่อน จึงจะเปิด LINE ไปกดส่งได้)
  if (later) later(watch(db, b, env, fetchImpl).catch(e => console.error('watch', e.message)));
  else try { await notify(db, b, env, fetchImpl, now); } catch (e) { console.error('notify', e.message); } // เก็บข้อมูลแล้ว จะส่งซ้ำรอบถัดไป
  return { status: 200, body: { code: codeOf(saved), ref } };
}

const lineToken = env => env.LINE_CHANNEL_TOKEN;
async function line(env, fetchImpl, path, body) {
  const res = await fetchImpl('https://api.line.me/v2/bot/' + path, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(6000),
    headers: { Authorization: 'Bearer ' + lineToken(env), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error('LINE ' + path.split('/').slice(0, 2).join('/') + ' ' + res.status + ' ' + (await res.text()).slice(0, 300));
  return res.json().catch(() => ({}));
}
// ชื่อและรูปโปรไฟล์ LINE ปัจจุบันของลูกค้า
async function profile(db, env, fetchImpl, id) {
  let p = {};
  try { p = await line(env, fetchImpl, 'profile/' + id); } catch (e) { console.error('profile', e.message); }
  const name = str(p.displayName, 100) || str(await db.lineName(id), 100);
  return { id, name, pic: /^https:\/\//.test(p.pictureUrl || '') ? p.pictureUrl : '' };
}
// จอร้านเก็บแค่ว่าใครทักมาเมื่อไร ไม่เก็บเนื้อหา จึงจับคู่จากเวลา: ข้อความแรกหลังกดส่งในเว็บ
// บรีฟทุกแบบยกเว้น "ติดตามงาน" มีคำว่าขอใบเสนอราคาเสมอ ใช้กรองข้อความของคนอื่นออก
export async function findLine(db, b, now) {
  const t = Date.parse(b.confirmed_at), rows = (await db.inbound(new Date(t).toISOString(), new Date(now).toISOString())).filter(m => b.kind === 'track' || m.quote_request);
  const ids = [...new Set(rows.map(m => m.user_id))];
  if (!ids.length) return null;
  const prev = b.replaces ? (await db.get(b.replaces))?.line_user_id : '';
  if (prev && ids.includes(prev)) return { ids: [prev], sure: true };
  return { ids: ids.slice(0, 3), sure: ids.length === 1 && b.kind !== 'track' && Date.parse(rows[0].ts) - t <= 90000 };
}
async function identify(db, b, env, fetchImpl, now) {
  const hit = await findLine(db, b, now);
  if (!hit) return null;
  const people = (await Promise.all(hit.ids.map(id => profile(db, env, fetchImpl, id)))).filter(p => p.name);
  if (!people.length) return null;
  if (people.length === 1) await db.update(b.no, { line_user_id: people[0].id, line_name: (hit.sure ? '' : 'น่าจะเป็น ') + people[0].name });
  return { people, sure: hit.sure && people.length === 1 };
}
const pause = ms => new Promise(r => setTimeout(r, ms));
// รอไม่เกิน 45 วินาทีแล้วส่งเข้ากลุ่มแน่นอน ถ้าชื่อมาทีหลัง (ไม่เกิน 5 นาทีครึ่ง) ส่งตามไปอีกข้อความ
export async function watch(db, b, env, fetchImpl = fetch, wait = pause, clock = Date.now) {
  const t0 = clock(), look = async () => { try { return await identify(db, b, env, fetchImpl, clock()); } catch (e) { console.error('identify', e.message); return null; } };
  let who = null;
  while (!who && clock() - t0 < 45000) { await wait(4000); who = await look(); }
  if (who?.sure) try { await confirm(db, b, who.people[0].id, env, fetchImpl, clock()); who.told = true; } catch (e) { console.error('confirm', e.message); }
  try { await notify(db, b, env, fetchImpl, clock(), who); } catch (e) { console.error('notify', e.message); await wait(5000); await notify(db, b, env, fetchImpl, clock(), who); }
  if (who) return;
  while (!who && clock() - t0 < 330000) { await wait(10000); who = await look(); }
  const group = who && await db.setting('group_id');
  if (group) await line(env, fetchImpl, 'message/push', { to: group, messages: [{ type: 'flex', altText: `${codeOf(b)} ชื่อ LINE: ${who.people.map(p => p.name).join(' / ')}`.slice(0, 390), contents: { type: 'bubble', size: 'kilo', body: { type: 'box', layout: 'vertical', spacing: 'md', contents: [{ type: 'text', text: `${codeOf(b)} ส่งข้อความใน LINE แล้ว`, size: 'sm', weight: 'bold', color: '#11183A', wrap: true }, ...faces(who)] } } }] });
}
// วันเริ่มงาน = วันทำการถัดไป (คิดเหมือนหน้าเว็บ)
const isoDay = t => new Date(t).toISOString().slice(0, 10);
export function startDay(hol, now) {
  const th = new Date(now + 7 * 3600000), today = isoDay(th), min = th.getUTCHours() * 60 + th.getUTCMinutes();
  const shut = d => new Date(d).getUTCDay() === 0 || hol.some(x => x.from <= d && d <= x.to);
  const after = d => { let t = Date.parse(d); for (let i = 0; i < 120; i++) { t += DAY; if (!shut(isoDay(t))) break; } return isoDay(t); };
  const start = !shut(today) && min < 510 ? today : after(today);
  return { start, hold: hol.some(x => x.from <= start && x.to >= today) ? after(start) : '' };
}
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const long = (d, en) => { const t = new Date(d), w = t.getUTCDay(); return en ? `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][w]} ${t.getUTCDate()} ${MEN[t.getUTCMonth()]}` : `วัน${['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'][w]}ที่ ${t.getUTCDate()} ${MON[t.getUTCMonth()]}`; };
// ข้อความยืนยันที่ลูกค้าได้รับในแชท
export function confirmText(b, hol, now) {
  const { start, hold } = startDay(hol, now), en = /\(Customer prefers English\)/.test(b.body || ''), day = long(start, en);
  const m = /^ประเมินเวลา: (ทันตามคิวปกติ · |มีโอกาสทัน ต้องยืนยันคิว · |ไม่ทันคิวปกติ ขอเช็กงานเร่ง · )?เสร็จประมาณ ([\d–.\sก-๙]{3,40}) \(/m.exec(b.body || '');
  const v = m ? (m[1] || '')[0] || '-' : '', w = m && en ? MON.reduce((x, t, i) => x.replaceAll(t, MEN[i]), m[2]) : m?.[2];
  const o = en ? [`Thank you, we have your brief ${codeOf(b)} 🙏`, ''] : [`ได้รับบรีฟ ${codeOf(b)} แล้วค่ะ ขอบคุณค่ะ 🙏`, ''];
  if (v === 'ท') o.push(en ? `✓ We can make your date. Ready around ${w}, once you confirm the design.` : `✓ งานนี้ทันตามคิวปกติค่ะ เสร็จประมาณ ${w} (หลังยืนยันแบบ) รอเราได้เลย`);
  if (v === 'ม') o.push(en ? `🟡 Your date is close (ready around ${w}). Our staff will check the queue and confirm on ${day}.` : `🟡 งานนี้มีโอกาสทันค่ะ เสร็จประมาณ ${w} เจ้าหน้าที่จะเช็กคิวและยืนยันใน${day}`);
  if (v === 'ไ') o.push(en ? `🔴 On the normal schedule this would be ready around ${w}. We’ve marked it as a rush request. Our staff will check the queue and answer you on ${day}.` : `🔴 คิวปกติเสร็จประมาณ ${w} เรารับเป็นคำขอเร่งไว้แล้วค่ะ เจ้าหน้าที่จะเช็กคิวและตอบใน${day}`);
  if (v === '-') o.push(en ? `Ready around ${w}, once you confirm the design.` : `งานนี้เสร็จประมาณ ${w} (หลังยืนยันแบบ)`);
  if (hold) o.push(en ? `🔒 Your place in the queue is held until ${long(hold, en)}. No deposit yet.` : `🔒 เราเก็บคิวให้ถึง${long(hold)} ยังไม่ต้องมัดจำค่ะ`);
  o.push('', en ? `Our team starts on your design and quote on ${day}. If you haven’t received them that day, please message us here.` : `ทีมงานจะเริ่มทำแบบและใบเสนอราคาให้ใน${day}\nหากวันนั้นยังไม่ได้รับแบบและใบเสนอราคายืนยัน รบกวนแจ้งในแชทนี้ได้เลยค่ะ`);
  return o.join('\n');
}
async function confirm(db, b, to, env, fetchImpl, now) {
  await line(env, fetchImpl, 'message/push', { to, messages: [{ type: 'text', text: confirmText(b, await holidays(db), now) }] });
}
const faces = who => who.people.map(p => ({
  type: 'box', layout: 'horizontal', spacing: 'md', alignItems: 'center', backgroundColor: '#EAF7EE', cornerRadius: 'md', paddingAll: '10px',
  contents: [
    ...(p.pic ? [{ type: 'box', layout: 'vertical', width: '48px', height: '48px', cornerRadius: '24px', contents: [{ type: 'image', url: p.pic, size: 'full', aspectRatio: '1:1', aspectMode: 'cover' }] }] : []),
    { type: 'box', layout: 'vertical', flex: 1, contents: [{ type: 'text', text: who.sure ? 'ชื่อ LINE ที่ทักมา' : 'ชื่อ LINE (น่าจะเป็น)', size: 'xs', color: '#13693D' }, { type: 'text', text: p.name, size: 'lg', weight: 'bold', color: '#11183A', wrap: true }] }
  ]
}));

// ลิงก์ทีม: ใครมีลิงก์เปิดได้ จึงลงลายเซ็นและหมดอายุใน 30 วัน (อยู่หลัง # จึงไม่ติดไปใน log ของเว็บ)
const sig = (env, exp) => createHmac('sha256', 'brief-team:' + env.SUPABASE_SERVICE_KEY).update(String(exp)).digest('hex').slice(0, 40);
export const teamUrl = (env, now, no) => { const e = now + 30 * DAY; return `${TEAM}#t=${e}.${sig(env, e)}${no ? '&b=' + no : ''}`; };
export const teamOk = (env, t, now) => { const m = /^(\d{13})\.([a-f0-9]{40})$/.exec(t || ''); return !!m && Number(m[1]) > now && safeEqual(m[2], sig(env, m[1])); };

function tagOf(b) {
  if (b.rush) return { t: '🔴 งานด่วน', c: '#B3261E' };
  if (b.kind === 'track') return { t: '🔵 ติดตามออเดอร์', c: '#1F4E9E' };
  if ((b.missing || []).length || !b.image_path) return { t: '🟡 ข้อมูลไม่ครบ', c: '#8A6200' };
  return { t: '🟢 พร้อมเสนอราคา', c: '#13693D' };
}
function card(b, env, now, who) {
  const tag = tagOf(b), row = (k, v) => ({ type: 'box', layout: 'baseline', spacing: 'sm', contents: [{ type: 'text', text: k, size: 'sm', color: '#6B7280', flex: 3 }, { type: 'text', text: String(v).slice(0, 300), size: 'sm', color: '#11183A', wrap: true, flex: 7 }] });
  const rows = [row('ลูกค้า', [b.name || '-', b.org].filter(Boolean).join(' · ')), row('ประเภท', KIND[b.kind] || '-')];
  if (b.phone) rows.push(row('โทร', b.phone));
  if (b.kind !== 'track') rows.push(row('ต้องการรับ', thDay(b.need_date)));
  const eta = /^ประเมินเวลา: (.+)$/m.exec(b.body || '');
  if (eta) rows.push(row('ประเมินเวลา', eta[1]));
  if (b.tax) rows.push(row('เอกสาร', b.tax.type === 'cash' ? 'เงินสด ไม่ต้องการใบกำกับภาษี' : `ใบกำกับภาษี · ${b.tax.name || 'ยังไม่ใส่ชื่อ'}`));
  if ((b.missing || []).length) rows.push(row('ยังขาด', b.missing.join(', ')));
  if (b.replaces) rows.push(row('หมายเหตุ', `ฉบับแก้ไขของ ${codeOf({ no: b.replaces })}`));
  if (who) { rows.unshift(...faces(who)); if (who.told) rows.push(row('แจ้งลูกค้า', 'ส่งข้อความยืนยันรับบรีฟในแชทแล้ว')); if (!who.sure) rows.push(row('ตรวจแชท', `เทียบเลข ${codeOf(b)} ในข้อความของลูกค้าอีกครั้ง`)); }
  else rows.push(row('ตรวจแชท', 'ยังไม่พบข้อความใน LINE ลูกค้าอาจยังไม่ได้กดส่ง โทรตามเบอร์ได้'));
  return {
    type: 'flex', altText: `${tag.t} ${codeOf(b)} ${b.name || ''}`.slice(0, 390),
    contents: {
      type: 'bubble',
      header: { type: 'box', layout: 'vertical', backgroundColor: tag.c, contents: [{ type: 'text', text: tag.t, color: '#FFFFFF', size: 'sm', weight: 'bold' }, { type: 'text', text: `${codeOf(b)} · #${b.ref}`, color: '#FFFFFF', size: 'xl', weight: 'bold' }] },
      body: { type: 'box', layout: 'vertical', spacing: 'md', contents: rows },
      footer: { type: 'box', layout: 'vertical', spacing: 'sm', contents: [{ type: 'button', height: 'sm', style: 'primary', color: '#0B1A3A', action: { type: 'uri', label: 'เปิดใบนี้ / รับเรื่อง', uri: teamUrl(env, now, b.no) } }, { type: 'button', height: 'sm', style: 'link', action: { type: 'uri', label: 'ดูบรีฟทั้งหมด', uri: teamUrl(env, now) } }] }
    }
  };
}

async function notify(db, b, env, fetchImpl, now, who) {
  const group = await db.setting('group_id');
  if (!group || !lineToken(env)) return false;
  if (!(await db.claim(b.no, new Date(now).toISOString()))) return false;
  try {
    const messages = [];
    if (b.image_path) { const u = (await db.sign([b.image_path], 365 * 86400))[b.image_path]; if (u) messages.push({ type: 'image', originalContentUrl: u, previewImageUrl: u }); }
    messages.push(card(b, env, now, who));
    await line(env, fetchImpl, 'message/push', { to: group, messages });
    return true;
  } catch (e) { await db.update(b.no, { notified_at: null }); throw e; } // cron จะลองใหม่
}

// วันหยุดร้าน แก้ได้จากหน้าทีม หน้าเว็บลูกค้าอ่านไปแสดงเอง
export async function holidays(db) { try { const v = JSON.parse(await db.setting('holidays')); return Array.isArray(v) ? v : HOLIDAYS; } catch { return HOLIDAYS; } }
const isDay = d => /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
function cleanHolidays(v) {
  if (!Array.isArray(v) || v.length > 30) return null;
  const out = v.map(x => ({ from: str(x?.from, 10), to: str(x?.to, 10), th: str(x?.th, 50), en: str(x?.en, 50) }));
  return out.every(x => isDay(x.from) && isDay(x.to) && x.from <= x.to && Date.parse(x.to) - Date.parse(x.from) <= 60 * DAY && x.th) ? out.sort((a, b) => (a.from < b.from ? -1 : 1)) : null;
}
// ข้อมูลหน้าทีม
const pub = (b, urls) => ({ no: b.no, code: codeOf(b), ref: b.ref, status: b.status, tag: tagOf(b).t, kind: KIND[b.kind] || '', name: b.name, line: b.line_name || '', org: b.org, phone: b.phone, date: thDay(b.need_date), rush: b.rush, missing: b.missing, tax: b.tax || null, body: b.body, replaces: b.replaces ? codeOf({ no: b.replaces }) : '', by: b.handled_by, handledAt: b.handled_at, at: b.confirmed_at, image: urls[b.image_path] || '', files: (b.files || []).map(f => ({ label: f.label, url: urls[f.path] })).filter(f => f.url) });
export async function team(db, body, env, fetchImpl = fetch, now = Date.now()) {
  if (!teamOk(env, body?.t, now)) return { status: 403, body: { error: 'expired' } };
  if (body.holidays !== undefined) {
    const list = cleanHolidays(body.holidays);
    if (!list) return { status: 400, body: { error: 'bad_request' } };
    await db.setSetting('holidays', JSON.stringify(list));
  }
  if (body.no !== undefined) {
    const no = Number(body.no), who = str(body.by, 40);
    if (!Number.isSafeInteger(no) || no < 1 || !['accepted', 'incomplete', 'quote'].includes(body.status) || !who) return { status: 400, body: { error: 'bad_request' } };
    const old = await db.get(no);
    if (!old || !old.confirmed_at) return { status: 404, body: { error: 'not_found' } };
    if (old.status !== body.status) {
      await db.update(no, { status: body.status, handled_by: who, handled_at: new Date(now).toISOString() });
      const group = await db.setting('group_id');
      if (group && lineToken(env)) try { await line(env, fetchImpl, 'message/push', { to: group, messages: [{ type: 'text', text: `${{ accepted: '✅', incomplete: '🟡', quote: '📄' }[body.status]} ${codeOf(old)} ${old.name || ''}\n${STATUS[body.status]} โดย ${who}${old.handled_by ? `\nเดิม: ${STATUS[old.status]} โดย ${old.handled_by}` : ''}` }] }); } catch (e) { console.error('status push', e.message); }
    }
  }
  const all = (await db.recent(new Date(now - 90 * DAY).toISOString())).filter(b => b.confirmed_at);
  const urls = await db.sign(all.flatMap(b => [b.image_path, ...(b.files || []).map(f => f.path)]).filter(Boolean), 6 * 3600);
  return { status: 200, body: { briefs: all.map(b => pub(b, urls)), holidays: await holidays(db) } };
}

// เรียกวันละครั้งจากหน้าเว็บบรีฟ เรียกซ้ำได้ไม่มีผลเพิ่ม: ส่งใบที่ค้าง และเช้าวันแรกหลังวันหยุดยาว ส่งสรุปรวมหนึ่งครั้ง
export async function cron(db, env, fetchImpl = fetch, now = Date.now()) {
  let sent = 0, summary = false, named = 0;
  for (const b of await db.unnamed()) try { const p = await profile(db, env, fetchImpl, b.line_user_id); if (p.name) { await db.update(b.no, { line_name: p.name }); named += 1; } } catch (e) { console.error('name', e.message); }
  for (const b of await db.unsent()) try { if (await notify(db, b, env, fetchImpl, now)) sent += 1; } catch (e) { console.error('notify', e.message); }
  // วันนี้เปิด และวันทำการก่อนหน้าคั่นด้วยวันหยุดที่ตั้งไว้
  const hol = await holidays(db), today = new Date(now + 7 * 3600000).toISOString().slice(0, 10), hit = d => hol.find(x => x.from <= d && d <= x.to), sun = d => new Date(d).getUTCDay() === 0;
  let backFrom = null;
  if (!hit(today) && !sun(today)) for (let t = Date.parse(today) - DAY; ; t -= DAY) { const d = new Date(t).toISOString().slice(0, 10); backFrom = hit(d) || null; if (backFrom || !sun(d)) break; }
  const group = await db.setting('group_id');
  if (group && lineToken(env) && backFrom && await db.setting('reopen_sent') !== today) {
    const live = (await db.recent(new Date(now - 45 * DAY).toISOString())).filter(b => b.confirmed_at), open = live.filter(b => b.status === 'new').sort((a, b) => b.rush - a.rush || a.no - b.no);
    const L = [`☀️ เปิดร้านวันแรกหลัง${backFrom.th}`, '', `📋 บรีฟทั้งหมด ${live.length} ใบ`, `ยังไม่มีคนรับ ${open.length} (ด่วน ${open.filter(b => b.rush).length})`, `ข้อมูลไม่ครบ ${live.filter(b => b.status === 'incomplete').length} · ส่งต่อเสนอราคา ${live.filter(b => b.status === 'quote').length}`];
    if (open.length) L.push('', ...open.slice(0, 15).map(b => `${b.rush ? '🔴' : '•'} ${codeOf(b)} ${b.name || '-'}${b.need_date ? ' · รับ ' + thDay(b.need_date) : ''}`));
    if (open.length > 15) L.push(`และอีก ${open.length - 15} ใบ`);
    L.push('', 'ดูทั้งหมด: ' + teamUrl(env, now));
    await db.setSetting('reopen_sent', today);
    try { await line(env, fetchImpl, 'message/push', { to: group, messages: [{ type: 'text', text: L.join('\n') }] }); summary = true; } catch (e) { await db.setSetting('reopen_sent', ''); throw e; }
  }
  return { sent, summary, named };
}
