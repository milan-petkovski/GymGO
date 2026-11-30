window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
window.gtag = gtag;

// Consent Mode v2 defaults
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'granted',
  wait_for_update: 500
});

gtag('js', new Date());
gtag('config', 'G-V7BCVH74J4', {
  anonymize_ip: true,
  cookie_flags: 'SameSite=None;Secure'
});
