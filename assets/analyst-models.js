/* ICT Hub — Số kiểm chứng của hai mô hình chính (ICT, Price Action) và các hiệu ứng riêng cho vàng đã thử.
   Chỉ là dữ liệu để hiển thị; không sinh tín hiệu. Cùng một đoạn mã cho trang web, trang trực tiếp và bot. */
(function () {
  'use strict';
  const A = window.ICT.analyst;

  /* ---------- hai mô hình chính qua cùng tiêu chí (A.analyze, điểm ≥ 50, mỗi nến 15m, đã trừ phí) ----------
     Cùng cách ghi như trên; x2 = profit factor [A, B] khi phí gấp đôi. Vàng 09/2020 – 11/2026 (nến PAXG), BTC 01/2019 – 11/2026.
     dv = đo lại trên nến Deriv XAU/USD 12/2025 – 11/2026 (API chỉ cho khoảng một năm): [lệnh, % thắng, tổng R sau phí, profit factor].
     mt = đo trên nến MT5 của một sàn (mã ghi trong `sym`), đúng đường ống ICT Live (999 nến, điểm >= 55, bỏ lệnh đã qua TP1),
     phí = một lần chênh mua/bán; vàng 10/2022 – 11/2026, BTC 02/2024 – 11/2026; cùng cách ghi như dv. Chỉ hiện khi đang dùng đúng mã đó.
     `ok` giữ theo tiêu chí hai giai đoạn; dv hoặc mt âm thì nhãn hiển thị phải nói rõ. */
  A.CORE_TESTS = {
    XAUUSD: { ICT: { ok: true, a: [314, 45, 29.6, 1.16], b: [342, 43, 46.4, 1.22], x2: [1.03, 1.05], dv: [113, 27, -19.4, 0.79], mt: { sym: 'XAUUSDm', r: [469, 33, -15.9, 0.95] } }, PA: { ok: false, a: [94, 35, -24.4, 0.63], b: [130, 40, 15.3, 1.18], x2: [0.53, 0.99], dv: [36, 25, -9.2, 0.69], mt: { sym: 'XAUUSDm', r: [190, 31, -30.3, 0.78] } } },
    BTCUSD: { ICT: { ok: false, a: [943, 36, -169.6, 0.77], b: [508, 35, -96.2, 0.77], mt: { sym: 'BTCUSDm', r: [614, 33, -33.3, 0.93] } }, PA: { ok: false, a: [351, 35, -100.5, 0.65], b: [223, 34, -67.5, 0.65], mt: { sym: 'BTCUSDm', r: [304, 33, -53.6, 0.77] } } },
  };
  /* hiệu ứng và hệ đã công bố riêng cho vàng (chỉ để minh bạch: không cái nào đạt). Mỗi dòng: tên, [nhãn giai đoạn, tổng R sau phí]...
     Hệ trong ngày: PAXG 15m và vàng tương lai GC=F nến 1 giờ. Hệ khung ngày (chỉ mua): GC=F nến ngày, ba giai đoạn thị trường. */
  const intra = (a, b, c) => [['2020–23', a], ['2024–26', b], ['GC=F 1 giờ, 07/2024–26', c]], reg = (a, b, c) => [['2001–12', a], ['2013–18', b], ['2019–26', c]];
  A.GOLD_TESTS = [
    ['Qua đêm: mua 13:30 → 08:15 New York (Blose và cộng sự, 2018)', intra(-16.8, 34.3, 11.2)], ['Phiên ngày: bán 08:15 → 13:30 New York', intra(-5.9, -0.2, 0.8)], ['Phiên Á: mua 19:00 → 03:00 New York', intra(-4.7, 9.4, -15.3)], ['Trước giờ London: mua 18:00 → 02:00 New York', intra(-6.1, 8.9, -13.3)],
    ['Mua ngày thứ Sáu', reg(112, -5.9, 25.7)], ['Hiệu ứng mùa thu: giữ tháng 9 và 11 (Baur)', reg(27.1, -12.6, -4.5)], ['SMA 10 tháng, chỉ mua (Faber)', reg(44.6, -10.8, 29.8)], ['SMA 200 ngày, chỉ mua', reg(34.1, -4.3, 24.7)], ['Động lượng 1–3–12 tháng, chỉ mua', reg(28, -7.5, 28.1)], ['Turtle 20/10, chỉ mua', reg(25.4, -3.8, 10.7)], ['Turtle 55/20, chỉ mua', reg(22.8, -8.9, 25.5)],
  ];
})();
