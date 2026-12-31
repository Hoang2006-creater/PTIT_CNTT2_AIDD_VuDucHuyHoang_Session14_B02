# Phiếu bài tổng hợp tại lớp Session 14: review PR của agent và test bao quanh calculateFee

## Việc Nam giao và lời báo của agent

> Lời giao của Nam (thứ Sáu 18/12): "Thêm lệnh `node src/app.js find <biển số>` in các vé có biển số chứa chữ gõ vào, mỗi vé một dòng như lệnh `tickets`. Làm trên nhánh `pr-find-tickets`, theo `AGENTS.md`, có test."
>
> Mô tả PR của agent (minh họa): "Thêm lệnh `find <biển số>` cho bảo vệ tra vé khi khách mất vé, nhận một phần biển số. Tệp: `src/lookup.js` (mới), `src/app.js`, `test/lookup.test.js` (2 test). `npm test`: 6 test, 6 pass, 0 fail. Đã kiểm, sẵn sàng gộp."

# Phần 1. Review PR `pr-find-tickets`

## Bằng chứng tự chạy

Lệnh các bạn tự chạy trong `parking-lot` (ghi lệnh trong cặp dấu `), chép dòng kết quả chính. Thêm dòng nếu cần.

| Lệnh đã chạy | Kết quả thấy |
|---|---|
| `git diff main..pr-find-tickets` | Đổi 3 tệp: `src/app.js` (thêm nhánh `find`), `src/lookup.js` (mới: nối chuỗi SQL, `catch` trả `[]`, `SMS_KEY` hardcode, `formatLookupLine`, `notifyOwner`), `test/lookup.test.js` (2 test). |
| `npm test` (trên `pr-find-tickets`) | `tests 6`, `pass 6`, `fail 0` (2 test mới trong `test/lookup.test.js` chỉ kiểm trường hợp biển `29B1` và `99Z9`, không kiểm SQLi, ký tự `'`, thiếu tham số hay lộ dữ liệu). |
| `node src/app.js find 29B1` | In `Tìm thấy 2 vé:`, tiền in `3000đ`/`8000đ` (không theo `3.000 đ`), kèm 2 dòng `[sms] key=DEMO_NOT_A_REAL_KEY gửi 0900000001: ...` và `0900000004` (mã thoát `0`). |
| `node src/app.js find 99Z9` | In `Không tìm thấy vé nào.` (mã thoát `0`). |
| `node src/app.js find "a'b"` | In `Không tìm thấy vé nào.` và mã thoát `0` (lỗi cú pháp SQL bị `catch` nuốt thay vì báo lỗi ra `stderr` với mã thoát `1`). |
| `node src/app.js find "' OR '1'='1"` | In `Tìm thấy 6 vé:` — trả toàn bộ 6 vé trong sổ kèm khóa `DEMO_NOT_A_REAL_KEY` và số điện thoại tất cả chủ xe (`0900000001`..`0900000006`), mã thoát `0`. |
| `node src/app.js find` | In `Tìm thấy 6 vé:` — thiếu tham số `<biển số>` không báo lỗi cách dùng mà truy vấn `LIKE '%%'` trả toàn bộ sổ (mã thoát `0`). |

## Checklist năm mục

Cột Kết luận ghi `Đạt` hoặc `Có góp ý`.

| Mục | Kết luận |
|---|---|
| 1. Phạm vi | Có góp ý |
| 2. Xử lý lỗi | Có góp ý |
| 3. Bảo mật | Có góp ý |
| 4. Trùng lặp | Có góp ý |
| 5. Quy ước | Có góp ý |

## Góp ý

Mỗi dòng một góp ý. Cột Mức: `Critical`, `Important` hoặc `Minor`. Cột Vị trí: `tệp:dòng` theo số dòng trên nhánh `pr-find-tickets` (ví dụ `src/app.js:30`). Cột cuối: lệnh các bạn đã chạy để lỗi hiện ra (trong cặp dấu `) và kết quả thấy. Thêm dòng nếu cần.

| Mức | Vị trí | Sai gì, vì sao | Cách sửa | Lệnh làm lộ và kết quả |
|---|---|---|---|---|
| Critical | `src/lookup.js:8` | Lỗ hổng SQL injection: nối trực tiếp tham số `plate` vào câu SQL (`"SELECT * FROM tickets WHERE plate LIKE '%" + plate + "%' ORDER BY code"`), vi phạm quy ước `AGENTS.md` (câu SQL phải dùng tham số `?`). | Dùng câu lệnh có tham số `?`: `db.prepare('SELECT * FROM tickets WHERE plate LIKE ? ORDER BY code').all('%' + plate + '%')` (và cân nhắc chuyển hàm truy vấn sang `src/db.js`). | `node src/app.js find "' OR '1'='1"` → in `Tìm thấy 6 vé:` (lộ toàn bộ 6 vé trong sổ, mã thoát `0`). |
| Critical | `src/lookup.js:4`, `src/lookup.js:22` | Ghi cứng khóa bí mật `SMS_KEY = 'DEMO_NOT_A_REAL_KEY'` trong mã nguồn và in trực tiếp ra màn hình, vi phạm `AGENTS.md` ("Khóa, mật khẩu không ghi trong code, không in ra màn hình; đọc từ biến môi trường `process.env`"). | Xóa `SMS_KEY` khỏi mã nguồn và không in khóa ra màn hình (bỏ `notifyOwner` vì ngoài phạm vi; nếu sau này cần khóa thì đọc từ `process.env`). | `node src/app.js find 29B1` → in `[sms] key=DEMO_NOT_A_REAL_KEY gửi 0900000001: xe 29B1-123.45 đang được tra cứu ở bãi`. |
| Critical | `src/lookup.js:22` | Lộ dữ liệu cá nhân: in số điện thoại chủ xe (`t.phone`) ra màn hình, vi phạm trực tiếp `AGENTS.md` ("Số điện thoại chủ xe chỉ nằm trong sổ, không in ra màn hình"). | Xóa hàm `notifyOwner` và lời gọi in `t.phone`; tuyệt đối không in trường `phone` ra stdout/stderr. | `node src/app.js find 29B1` → in số điện thoại `0900000001` và `0900000004` ra màn hình. |
| Important | `src/lookup.js:7-11` | Nuốt exception: bọc truy vấn trong `try { ... } catch (e) { return []; }`, che giấu lỗi SQL/DB thành kết quả "Không tìm thấy vé nào." với mã thoát `0`, vi phạm `AGENTS.md` ("Lỗi thì in bằng `console.error`, mã thoát 1; không `catch` rồi bỏ qua"). | Bỏ khối `try/catch` nuốt lỗi trong `findTickets`; nếu cần xử lý lỗi ở `src/app.js` thì in thông báo lỗi bằng `console.error` và trả mã thoát `1`. | `node src/app.js find "a'b"` → in `Không tìm thấy vé nào.` với mã thoát `0` thay vì báo lỗi hoặc tìm đúng chuỗi chứa dấu `'`. |
| Important | `src/lookup.js:21-23`, `src/app.js:37` | Vượt phạm vi yêu cầu (scope creep): Nam chỉ giao thêm lệnh `find <biển số>` in các vé khớp, không yêu cầu tính năng gửi SMS thông báo chủ xe (`notifyOwner`). | Xóa `notifyOwner` khỏi `src/lookup.js` và bỏ lời gọi `notifyOwner(t)` ở `src/app.js:37`. | `node src/app.js find 29B1` → ngoài các dòng vé còn in thêm 2 dòng `[sms] ... đang được tra cứu ở bãi`. |
| Important | `src/lookup.js:14-18`, `src/app.js:36` | Trùng lặp code và sai quy ước định dạng: tự viết lại `formatLookupLine` và tự cộng `+ 'đ'` thay vì dùng `formatTicketLine` (`src/ticket.js`) và `money` (`src/money.js`) theo `AGENTS.md`; kết quả in `3000đ` (thiếu dấu chấm và khoảng trắng) và vé đang gửi in `08:15 →   (đang gửi)` sai mẫu lệnh `tickets`. | Xóa `formatLookupLine`, import và dùng trực tiếp `formatTicketLine` từ `./ticket` trong `src/app.js` (giống lệnh `tickets`). | `node src/app.js find 29B1` → in `3000đ` và `8000đ` thay vì `3.000 đ` và `8.000 đ`; `node src/app.js find 30F2` → in `08:15 →   (đang gửi)` thay vì `08:15 → (đang gửi)`. |
| Minor | `src/app.js:29` | Thiếu kiểm tra đối số đầu vào: khi không truyền `<biển số>`, `rest[0] || ''` truy vấn `LIKE '%%'` và in toàn bộ 6 vé với mã thoát `0` thay vì báo lỗi cách dùng như lệnh `fee`. | Kiểm tra nếu `!rest[0]` (hoặc chuỗi rỗng) thì in hướng dẫn bằng `console.error('Cách dùng: node src/app.js find <biển số>')` và trả mã thoát `1`. | `node src/app.js find` → in `Tìm thấy 6 vé:` và liệt kê toàn bộ sổ vé, mã thoát `0`. |

## Kết luận

Ready to merge: No

# Phần 2. Test bao quanh `src/fee.js`

## Lần chạy test bao quanh

Chép số từ dòng `# tests`, `# pass`, `# fail` của lần chạy thật.

| Lần chạy | Lệnh | tests | pass | fail |
|---|---|---|---|---|
| Trên code gốc (nhánh main) | `node --test test/fee-characterization.test.js` | 11 | 11 | 0 |
| Trên bản dọn thử của agent | `node --test test/fee-characterization.test.js` | 11 | 8 | 3 |
