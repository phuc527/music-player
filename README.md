# music-player

Website nghe nhạc cá nhân: gõ tên bài hát hoặc dán link YouTube, nhạc được tải về máy rồi phát ngay trên trang.

## Chạy

```bash
npm install
npm run dev
```

Mở địa chỉ hiện trong terminal (mặc định là http://127.0.0.1:3000). Cần Node 22.18 trở lên. yt-dlp được tải tự động khi cài.

Nếu npm chặn install script, chạy `npm install-scripts approve youtube-dl-exec` rồi `npm rebuild youtube-dl-exec`.

## Ghi chú

- Nhạc lưu trong `data/`, không đưa lên git.
- Tải bị lỗi thường do YouTube thay đổi: chạy `node_modules/youtube-dl-exec/bin/yt-dlp -U` để cập nhật.
- Chỉ dùng cá nhân trên máy của bạn, với nội dung bạn được phép tải.
