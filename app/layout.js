import "./globals.css";
import Sidebar from "@/components/Sidebar";
import ReminderWatcher from "@/components/ReminderWatcher";

export const metadata = {
  title: "Placed — Personal Placement Tracker",
  description:
    "Track campus placement applications, hiring rounds, resume names, and upcoming reminders.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen text-[#141210] antialiased selection:bg-amber-200/70 selection:text-[#141210]">
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar />
          <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 md:px-10 md:py-9">
            <ReminderWatcher />
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
