"use client";

import { NotificationList } from "../../components/common/NotificationBell";

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-[680px] px-2 py-4">
      <div className="card">
        <h1 className="border-b border-ui-divider px-4 py-3 text-2xl font-bold">Thông báo</h1>
        <NotificationList />
      </div>
    </div>
  );
}
