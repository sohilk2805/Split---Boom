import "./globals.css";

export const metadata = {
  title: "Ledger — split fair, settle simple",
  description: "A minimal Splitwise-style expense splitter",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
