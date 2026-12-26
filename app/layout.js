import "./globals.css";
import Sidebar from "@/components/Sidebar";
import ReminderWatcher from "@/components/ReminderWatcher";

export const metadata = {
  title: "Placed — Personal Placement Tracker",
  description: "Track campus placement applications, hiring rounds, resume names, emails, and reminders.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar />
          <main className="min-w-0 flex-1 overflow-x-hidden p-4 md:p-8">
            <ReminderWatcher />
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
