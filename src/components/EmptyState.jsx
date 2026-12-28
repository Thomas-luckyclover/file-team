import { FolderPlus, Inbox, Menu as MenuIcon } from 'lucide-react'
import { Button, IconButton } from './ui'

export default function EmptyState({ isAdmin, email, onNew, onMenu }) {
  return (
    <div className="flex-1 grid place-items-center p-4 relative">
      <IconButton label="Mở menu" className="lg:hidden absolute left-1 top-1 bg-white/70" onClick={onMenu}><MenuIcon size={19} /></IconButton>
      <div className="panel rounded-2xl text-center max-w-sm w-full px-6 py-9">
        <div className="mx-auto size-12 rounded-xl bg-brand-soft text-brand grid place-items-center mb-4">{isAdmin ? <FolderPlus size={22} /> : <Inbox size={22} />}</div>
        {isAdmin ? (
          <>
            <h2 className="text-[16px] font-semibold">Chưa có dự án nào</h2>
            <p className="text-[13px] text-muted mt-1 mb-5 leading-relaxed">Tạo dự án mới, thêm thành viên bằng Gmail rồi chọn một người làm trưởng dự án.</p>
            <Button variant="primary" onClick={onNew}><FolderPlus size={16} />Tạo dự án</Button>
          </>
        ) : (
          <>
            <h2 className="text-[16px] font-semibold">Bạn chưa tham gia dự án nào</h2>
            <p className="text-[13px] text-muted mt-1 leading-relaxed">Gửi địa chỉ email dưới đây cho quản trị viên hoặc trưởng dự án để được thêm vào:</p>
            <p className="mt-3 inline-block rounded-lg bg-subtle ring-1 ring-line px-3 py-1.5 text-[13px] font-medium select-all">{email}</p>
          </>
        )}
      </div>
    </div>
  )
}
