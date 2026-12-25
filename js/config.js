/* Cấu hình. Khoá anon là khoá công khai của Supabase (an toàn khi để trong web). */
export const SUPABASE_URL = 'https://ebfwtbcylniwyzzeglsq.supabase.co';
export const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImViZnd0YmN5bG5pd3l6emVnbHNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NTM5MzcsImV4cCI6MjExMjAyOTkzN30.sILh3AGbwGdBXhgSUQwQVcwda75T3fA5Tcm7Ku6haBs';
export const APP_VER = '2.7.10';
export const TRE_TU = '2026-12-07';   // bắt đầu tính trễ việc từ ngày này (tháng sau tính từ ngày 1)
export const APP_NAME = '4543_251 Nguyễn Lương Bằng';

export const SHOP = { ten: 'Điện Máy Xanh 251 Nguyễn Lương Bằng', sieuThi: '23989', kho: '4543' };

/* Danh sách đăng nhập lấy từ máy chủ (bảng staff), không để trong mã nguồn. */
export const QL_LOGIN = { id: 'ql', code: '23989' };

/* Giờ 6 ca HRM (lịch NV trong kho số ghi số ca 1–6) */
export const SLOTS = { 1: ['07:30', '09:00'], 2: ['09:00', '12:00'], 3: ['12:00', '15:00'], 4: ['15:00', '18:00'], 5: ['18:00', '21:00'], 6: ['21:00', '22:00'] };
export const DD_URL = 'https://script.google.com/macros/s/AKfycbzx5UZHIJbHvTwVW_7wxH3cU6ah_HlNit2MFbjRJoC3CsNAFX-ED4F7pFXRvJnAKCxyrg/exec';   // web Điểm danh 4543 (5 bài share mới nhất)
