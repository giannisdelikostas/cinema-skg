import { Commissioner } from "next/font/google";
import "./globals.css";
import RegisterServiceWorker from "./components/RegisterServiceWorker";
import InstallPrompt from "./components/InstallPrompt";
import LaunchScreen from "./components/LaunchScreen";

// Μία γραμματοσειρά, φορτωμένη από το Next (χωρίς @import), με ελληνικούς χαρακτήρες.
const font = Commissioner({
  subsets: ["latin", "greek"],
  display: "swap",
});

export const metadata = {
  title: "Cinema SKG | Οδηγός Ταινιών",
  description: "Δείτε το πρόγραμμα των κινηματογράφων της Θεσσαλονίκης σε πραγματικό χρόνο.",
  applicationName: "Cinema SKG",
  // iPhone: "Προσθήκη στην οθόνη Αφετηρίας" ανοίγει σαν εφαρμογή, με σκούρα μπάρα.
  appleWebApp: {
    capable: true,
    title: "Cinema SKG",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: "#0B0D12",
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="el" className={`${font.className} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <RegisterServiceWorker />
        <InstallPrompt />
        <LaunchScreen year={new Date().getFullYear()} />
      </body>
    </html>
  );
}
