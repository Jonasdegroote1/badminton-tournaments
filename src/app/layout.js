import Providers from "@/components/Providers";
import "@/styles/app.css";

export const metadata = { title: "Badmintontornooi", description: "Inschrijvingen, poules en uitslagen" };

export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
