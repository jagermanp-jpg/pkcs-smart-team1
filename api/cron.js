// Vercel Cron วันละครั้ง 08:30 น.: ให้ Fast Track ส่งใบที่ค้าง และส่งสรุปเช้าวันเปิดร้าน
module.exports = async (req, res) => {
  const r = await fetch('https://gvkeymqiqzpxfuilwwbn.supabase.co/functions/v1/brief/cron', { method: 'POST' });
  res.statusCode = r.ok ? 200 : 502; res.end(await r.text());
};
