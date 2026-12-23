"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { trackEvent } from "@/lib/analytics";
import { ConsentBanner } from "./ConsentBanner";

export function AnalyticsScripts() {
  const pathname = usePathname();
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();

  useEffect(() => {
    trackEvent("page_view", { page_path: pathname || "/" });
  }, [pathname]);

  return (
    <>
      {gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              if (typeof window.gtag !== 'function') {
                window.gtag = gtag;
                var stored = null;
                try { stored = window.localStorage.getItem('indsmm_analytics_consent'); } catch (e) {}
                gtag('consent', 'default', {
                  'ad_storage': stored === 'denied' ? 'denied' : 'granted',
                  'ad_user_data': stored === 'denied' ? 'denied' : 'granted',
                  'ad_personalization': stored === 'denied' ? 'denied' : 'granted',
                  'analytics_storage': stored === 'denied' ? 'denied' : 'granted'
                });
                gtag('js', new Date());
              }
              window.gtag('config', '${gaId}');
            `}
          </Script>
        </>
      )}

      {pixelId && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            var storedConsent = null;
            try { storedConsent = window.localStorage.getItem('indsmm_analytics_consent'); } catch (e) {}
            if (storedConsent === 'denied') { fbq('consent', 'revoke'); }
            fbq('init', '${pixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}

      <ConsentBanner />
    </>
  );
}
