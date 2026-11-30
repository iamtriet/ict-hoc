/* Tự chuyển dự phòng giữa bot chạy trên máy (giá MT5) và bot GitHub (giá web).
   Máy cập nhật một tin ghim trong cuộc trò chuyện Telegram sau mỗi lượt quét; bot GitHub đọc tin ghim đó: còn mới thì im lặng
   cho các mã máy đang lo, quá hạn thì gửi thay. Vàng nghỉ giao dịch (kể cả ngày lễ) mà máy vẫn chạy thì máy vẫn giữ mã (xem holds), ghi
   "Chưa có nến mới" để bên đứng chờ không coi tín hiệu của mã đó là đã được gửi. Nhiều máy dùng chung một bot: tin ghim ghi tên máy đang gửi, máy khác thấy tin
   còn mới thì đứng chờ và thay sau PEER giây (sớm hơn bot web, để máy dự phòng nhận trước). Thời điểm lấy từ máy chủ Telegram (date / edit_date), nên đồng hồ máy sai
   không ảnh hưởng. Không cần thêm khóa bí mật nào ngoài token của bot.
   const sb = require('./standby.js')(tg, chatId); tg(method, body) trả về "result" của Telegram. */
'use strict';
const MARK = 'ICT-MT5';
const FRESH = 20 * 60; // giây: tin ghim cũ hơn thế này thì bot web coi như máy đã ngừng
const PEER = 12 * 60; // giây: máy khác thay máy đang gửi sau chừng này (đã lỡ hai nhịp 5 phút)
const STALE = 45; // phút: nến 15m cuối cũ hơn thế này là không có giá mới
const PAUSE = 6 * 60; // phút: mã có giờ nghỉ (vàng) không có nến mới tối đa chừng này vẫn do máy giữ: nghỉ hằng ngày, sàn nghỉ sớm ngày lễ

/* ngày vàng nghỉ cả ngày: Giáng sinh, Năm mới (nghỉ bù nếu rơi vào cuối tuần), Thứ Sáu Tuần Thánh. Một ngày giao dịch tính từ
   18:00 New York hôm trước đến 18:00 hôm đó. */
const NY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric' });
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1); }
function holiday(t) {
  const p = {}; NY.formatToParts(t + 6 * 3600000).forEach((x) => (p[x.type] = +x.value));
  const day = Date.UTC(p.year, p.month - 1, p.day), wd = new Date(day).getUTCDay();
  if (p.month === 12) return p.day === 25 || (p.day === 24 && wd === 5) || (p.day === 26 && wd === 1);
  if (p.month === 1) return p.day === 1 || (p.day === 2 && wd === 1);
  return day === easter(p.year) - 2 * 86400000;
}
/* máy MT5 có giữ quyền gửi cho một mã không. r = { ageMin, closed } của lượt quét lấy được giá; breaks = mã có giờ nghỉ giao dịch.
   Cuối tuần xét theo giờ hiện tại (tính cả STALE phút đầu sau khi mở lại, chờ nến đầu tiên), phòng khi sàn đóng sớm hôm thứ Sáu.
   Ngày lễ giữ cả ngày, thêm PAUSE phút sau đó phòng khi sàn mở lại muộn. */
function holds(r, breaks, closedAt, now) { return r.ageMin <= STALE || !!r.closed || (!!breaks && (r.ageMin <= PAUSE || closedAt(now) || closedAt(now - STALE * 60000) || holiday(now) || holiday(now - PAUSE * 60000))); }

module.exports = function (tg, chat) {
  const p2 = (n) => String(n).padStart(2, '0'), vn = (t) => { const d = new Date(t + 7 * 3600000); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ' ' + p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1); };
  const text = (symbols, now, device, paused) => '🖥 ' + MARK + ' đang gửi tin: ' + symbols.join(', ') + (device ? '\nMáy: ' + device : '') + (paused && paused.length ? '\nChưa có nến mới: ' + paused.join(', ') : '') + '\nCập nhật ' + vn(now) + '. Bot web im lặng cho các mã này; máy ngừng quá ' + FRESH / 60 + ' phút thì bot web gửi thay.\nĐừng bỏ ghim tin này hoặc ghim tin khác trong cuộc trò chuyện.';
  const pinned = async () => { const c = await tg('getChat', { chat_id: chat }); return (c && c.pinned_message) || null; };

  const list = (found) => (found ? found[1].split(',').map((x) => x.trim()).filter(Boolean) : []);
  /* bot web: { symbols, paused (mã đang giữ nhưng chưa có nến mới), age (giây), at (ms) } theo tin ghim, hoặc null nếu không có tin ghim của máy */
  async function read(now) {
    const m = await pinned(); if (!m || String(m.text || '').indexOf(MARK) < 0) return null;
    const found = /đang gửi tin: ([A-Z0-9, ]+)/.exec(m.text), at = (m.edit_date || m.date) * 1000;
    const who = /\nMáy: (.+)/.exec(m.text);
    return found ? { symbols: list(found), paused: list(/\nChưa có nến mới: ([A-Z0-9, ]+)/.exec(m.text)), device: who ? who[1].trim() : '', at, age: Math.max(0, ((now || Date.now()) - at) / 1000) } : null;
  }
  /* máy: báo đang chạy cho các mã này. mem.id = tin ghim của máy (lưu trong trạng thái) */
  async function beat(mem, symbols, now, device, paused) {
    const body = text(symbols, now || Date.now(), device, paused);
    let edited = false;
    if (mem.id) {
      try { await tg('editMessageText', { chat_id: chat, message_id: mem.id, text: body }); edited = true; }
      catch (e) { if (!/not modified/i.test(e.message)) { if (!/not found|can't be edited|MESSAGE_ID_INVALID/i.test(e.message)) throw e; mem.id = null; } }
    }
    if (mem.id) {
      // đã sửa mà Telegram không trả thời điểm sửa thì bot web sẽ tưởng máy đã ngừng: gửi tin mới thay thế
      const m = await pinned(); if (m && m.message_id === mem.id && (!edited || m.edit_date)) return;
      if (!m) { await tg('pinChatMessage', { chat_id: chat, message_id: mem.id, disable_notification: true }); const again = await pinned(); if (again && again.message_id === mem.id) return; }
      // có tin ghim mới hơn che mất: gửi tin mới để lại là tin ghim mới nhất
      try { await tg('deleteMessage', { chat_id: chat, message_id: mem.id }); } catch (e) { /* tin cũ để lại cũng không sao */ }
      mem.id = null;
    }
    const sent = await tg('sendMessage', { chat_id: chat, text: body, disable_notification: true });
    mem.id = sent.message_id;
    await tg('pinChatMessage', { chat_id: chat, message_id: mem.id, disable_notification: true });
  }
  return { read, beat, text };
};
module.exports.FRESH = FRESH; module.exports.PEER = PEER; module.exports.MARK = MARK;
module.exports.STALE = STALE; module.exports.PAUSE = PAUSE; module.exports.holds = holds; module.exports.holiday = holiday;
