/* 📢 1/1/2027 (Kha): việc quảng cáo có phí → cat 'quangcao', ảnh lưu riêng Drive: Quảng cáo có phí 4543 / NV / tháng / ngày.
   Nhận theo tên việc nên giao tay, việc cố định, Trợ lý AI đều vào đúng chỗ. File riêng để máy còn giữ ui.js cũ không bị lỗi. */
import { fold } from './ui.js';
export const laQC = t => /quangcao(cophi|traphi|facebook|fb)|chay(quangcao|ads)/.test(fold(t));
export const ganQC = x => laQC(x.title) ? { ...x, cat: 'quangcao' } : x;
