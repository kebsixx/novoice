import "./globals.css";

export const metadata = {
  title: "novoice - Catatan Suara",
  description: "Catatan suara dengan speech-to-text",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
