import Sidebar from "@/components/Sidebar";

export const metadata = { title: "Tornooibeheer" };

export default function DashboardLayout({ children }) {
  return (
    <div className="shell">
      <Sidebar />
      <main className="content">{children}</main>
    </div>
  );
}
