import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "boxit — create a chat. share the link. talk freely.",
  description: "boxit is a modern chat platform where you can create a chat, share the link, and talk freely. Anonymous conversations in public and private boxes.",
  keywords: "chat, anonymous, messaging, private chat, public chat, boxit, conversation, community",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "boxit — create a chat. share the link. talk freely.",
    description: "Create a chat, share the link, talk freely. Anonymous conversations in public and private boxes.",
    images: ["/logo-light.png"],
    type: "website",
    siteName: "boxit",
  },
  twitter: {
    card: "summary_large_image",
    title: "boxit — create a chat. share the link. talk freely.",
    description: "Create a chat, share the link, talk freely.",
    images: ["/logo-light.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#f8f9fb" />
        <link rel="icon" type="image/png" href="/favicon.png" id="favicon" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              "name": "boxit",
              "description": "A modern chat platform where you can create a chat, share the link, and talk freely. Anonymous conversations in public and private boxes.",
              "url": "https://boxit.app",
              "applicationCategory": "CommunicationApplication",
              "operatingSystem": "Web",
              "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
              "featureList": [
                "Create public or private chat boxes",
                "Share invite links to join conversations",
                "Anonymous messaging with BOX IDs",
                "Real-time chat with echo reactions",
                "Favorites and recent boxes",
                "Mobile-friendly responsive design"
              ],
              "screenshot": "https://boxit.app/logo-light.png",
              "author": { "@type": "Organization", "name": "boxit" }
            }),
          }}
        />
      <script async src="https://www.googletagmanager.com/gtag/js?id=G-RMPBFVK3BH"></script>
        <script dangerouslySetInnerHTML={{__html:"window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-RMPBFVK3BH');"}} />
      </head>
      <body>{children}</body>
    </html>
  );
}
