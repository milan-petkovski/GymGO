/* GymGo GA4 Enhanced Analytics (Measurement ID: G-V7BCVH74J4) */
(function () {
  var MEASUREMENT_ID = 'G-V7BCVH74J4';
  var UTM_STORAGE_KEY = 'gymgo_utm_attribution_v1';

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
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });

  // Capture & persist UTM / click-ID attribution for the session
  function getAttributionParams() {
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];
    var saved = {};
    try {
      var raw = sessionStorage.getItem(UTM_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (_) {}

    try {
      var sp = new URLSearchParams(window.location.search || '');
      var updated = false;
      for (var i = 0; i < keys.length; i++) {
        var val = sp.get(keys[i]);
        if (val) {
          saved[keys[i]] = val.slice(0, 120);
          updated = true;
        }
      }
      if (updated) {
        sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(saved));
      }
    } catch (_) {}

    return saved;
  }

  var attribution = getAttributionParams();

  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, {
    anonymize_ip: true,
    send_page_view: true,
    allow_google_signals: false,
    cookie_flags: 'SameSite=Lax;Secure',
    transport_type: 'beacon'
  });

  function getDeviceType() {
    var w = window.innerWidth || 1024;
    if (w <= 767) return 'mobile';
    if (w <= 1024) return 'tablet';
    return 'desktop';
  }

  // Global enriched tracker used by script.js and automatic listeners
  function gymgoTrack(eventName, params) {
    if (typeof window.gtag !== 'function' || !eventName) return;
    var payload = Object.assign(
      {
        page_path: window.location.pathname || '/',
        device_type: getDeviceType()
      },
      attribution,
      params || {}
    );
    window.gtag('event', eventName, payload);
  }
  window.gymgoTrack = gymgoTrack;

  // Decorate Google Play links with campaign referrer when UTM params exist
  function decoratePlayStoreLinks() {
    var utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
    var pairs = [];
    for (var i = 0; i < utmKeys.length; i++) {
      if (attribution[utmKeys[i]]) {
        pairs.push(utmKeys[i] + '=' + encodeURIComponent(attribution[utmKeys[i]]));
      }
    }
    if (pairs.length === 0) return;

    var referrerVal = encodeURIComponent(pairs.join('&'));
    var links = document.querySelectorAll('a[href*="play.google.com/store/apps"]');
    links.forEach(function (a) {
      try {
        var url = new URL(a.href);
        if (!url.searchParams.has('referrer')) {
          url.searchParams.set('referrer', decodeURIComponent(referrerVal));
          a.href = url.toString();
        }
      } catch (_) {}
    });
  }

  // Scroll depth milestones (25%, 50%, 75%, 90%) - fired once per page
  var scrollMilestones = [25, 50, 75, 90];
  var firedMilestones = {};
  var maxScrollPercent = 0;

  function checkScrollDepth() {
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(100, Math.round((scrollTop / scrollable) * 100));
    if (pct > maxScrollPercent) maxScrollPercent = pct;

    for (var i = 0; i < scrollMilestones.length; i++) {
      var m = scrollMilestones[i];
      if (pct >= m && !firedMilestones[m]) {
        firedMilestones[m] = true;
        gymgoTrack('scroll_depth', {
          percent_scrolled: m,
          event_category: 'engagement'
        });
      }
    }
  }

  var scrollTicking = false;
  window.addEventListener(
    'scroll',
    function () {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(function () {
          checkScrollDepth();
          scrollTicking = false;
        });
      }
    },
    { passive: true }
  );

  // Active engaged time tracking (pauses when tab is hidden)
  var activeStartMs = document.visibilityState === 'visible' ? Date.now() : null;
  var accumulatedActiveMs = 0;
  var engagementSent = false;

  function flushActiveTimer() {
    if (activeStartMs !== null) {
      accumulatedActiveMs += Math.max(0, Date.now() - activeStartMs);
      activeStartMs = null;
    }
  }

  function sendEngagementSummary() {
    if (engagementSent) return;
    flushActiveTimer();
    var seconds = Math.round(accumulatedActiveMs / 1000);
    if (seconds < 2) return;
    engagementSent = true;
    gymgoTrack('page_engagement_summary', {
      engaged_seconds: seconds,
      max_scroll_percent: maxScrollPercent,
      transport_type: 'beacon'
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      flushActiveTimer();
    } else if (document.visibilityState === 'visible') {
      activeStartMs = Date.now();
    }
  });
  window.addEventListener('pagehide', sendEngagementSummary);

  // Automatic outbound link & mailto/tel tracking
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#')) return;

    if (href.startsWith('mailto:') || href.startsWith('tel:')) {
      gymgoTrack('contact_click', {
        contact_method: href.startsWith('mailto:') ? 'email' : 'phone',
        event_category: 'conversion'
      });
      return;
    }

    try {
      var parsed = new URL(href, window.location.origin);
      if (parsed.origin !== window.location.origin) {
        var sectionEl = link.closest('section, header, nav, footer');
        var loc = sectionEl ? sectionEl.id || sectionEl.tagName.toLowerCase() : 'page';
        gymgoTrack('outbound_click', {
          link_url: parsed.href.slice(0, 200),
          link_domain: parsed.hostname,
          link_location: loc,
          transport_type: 'beacon'
        });
      }
    } catch (_) {}
  });

  // Lightweight Core Web Vitals (LCP & CLS) via PerformanceObserver
  if (typeof PerformanceObserver !== 'undefined') {
    var latestLcp = 0;
    var clsTotal = 0;
    try {
      var lcpObs = new PerformanceObserver(function (list) {
        var entries = list.getEntries();
        if (entries.length > 0) {
          latestLcp = Math.round(entries[entries.length - 1].startTime);
        }
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (_) {}

    try {
      var clsObs = new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (entry) {
          if (!entry.hadRecentInput) clsTotal += entry.value;
        });
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
    } catch (_) {}

    window.addEventListener('pagehide', function () {
      if (latestLcp > 0) {
        gymgoTrack('web_vitals', {
          metric_name: 'LCP',
          metric_value: latestLcp,
          cls_value: Math.round(clsTotal * 1000) / 1000,
          transport_type: 'beacon'
        });
      }
    });
  }

  // Track uncaught frontend JS errors (non-fatal, no PII)
  window.addEventListener('error', function (ev) {
    if (!ev || !ev.message) return;
    gymgoTrack('exception', {
      description: String(ev.message).slice(0, 140),
      fatal: false
    });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decoratePlayStoreLinks);
  } else {
    decoratePlayStoreLinks();
  }
})();
