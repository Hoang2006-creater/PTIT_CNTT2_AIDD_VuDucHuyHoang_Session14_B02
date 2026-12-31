const test = require('node:test');
const assert = require('node:assert');
const { calculateFee } = require('../src/fee');

test('xe máy gửi đúng 4 giờ đầu (07:30 → 11:30)', () => {
  assert.strictEqual(calculateFee('motorbike', '07:30', '11:30'), 3000);
});

test('xe máy gửi quá 4 giờ, lẻ phút tính tròn một giờ (07:30 → 12:10)', () => {
  assert.strictEqual(calculateFee('motorbike', '07:30', '12:10'), 4000);
});

test('xe máy lấy đúng 22:00 tính phụ phí đêm (18:00 → 22:00)', () => {
  assert.strictEqual(calculateFee('motorbike', '18:00', '22:00'), 8000);
});

test('xe máy gửi cả ngày chạm mức tối đa một lượt (06:00 → 23:00)', () => {
  assert.strictEqual(calculateFee('motorbike', '06:00', '23:00'), 15000);
});

test('xe đạp gửi 6 giờ ban ngày (07:00 → 13:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '07:00', '13:00'), 3000);
});

test('xe đạp gửi trong 4 giờ đầu và lấy sau 22:00 (21:00 → 23:30)', () => {
  assert.strictEqual(calculateFee('bicycle', '21:00', '23:30'), 5000);
});

test('xe đạp gửi cả ngày chạm mức tối đa một lượt (06:00 → 23:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '06:00', '23:00'), 8000);
});

test('xe đạp gửi 4 giờ đầu ban ngày (07:00 → 11:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '07:00', '11:00'), 2000);
});

test('xe đạp lấy đúng 22:00 tính phụ phí đêm (18:00 → 22:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '18:00', '22:00'), 5000);
});

test('xe máy lấy trước 06:00 tính phụ phí đêm (01:00 → 05:00)', () => {
  assert.strictEqual(calculateFee('motorbike', '01:00', '05:00'), 8000);
});

test('chỗ lạ: xe máy gửi qua đêm (20:00 → 07:00) trả 3000 thay vì cộng giờ vượt và phí đêm', () => {
  assert.strictEqual(calculateFee('motorbike', '20:00', '07:00'), 3000);
});
