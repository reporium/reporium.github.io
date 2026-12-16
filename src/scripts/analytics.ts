type Choice = 'granted' | 'denied';
const preferenceKey = 'reporium-analytics-consent';
const deniedConsent = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};

function readPreference(): Choice | null {
  try {
    const saved = localStorage.getItem(preferenceKey);
    return saved === 'granted' || saved === 'denied' ? saved : null;
  } catch {
    return null;
  }
}

function setupAnalytics(widget: HTMLElement) {
  const measurementId = widget.dataset.analyticsId;
  const settings = widget.querySelector<HTMLButtonElement>('[data-analytics-settings]');
  const panel = widget.querySelector<HTMLElement>('#analytics-preferences');
  const allow = widget.querySelector<HTMLButtonElement>('[data-analytics-choice="granted"]');
  const decline = widget.querySelector<HTMLButtonElement>('[data-analytics-choice="denied"]');
  if (!measurementId || !settings || !panel || !allow || !decline) return;

  const runtime: Window & { dataLayer?: IArguments[] } = window;
  const optOutKey = `ga-disable-${measurementId}`;
  let loaded = false;

  const gtag: (...command: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params -- Use the Google tag's Arguments message format.
    (runtime.dataLayer ??= []).push(arguments);
  };

  const showPanel = (open: boolean) => {
    panel.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
  };

  const applyChoice = (choice: Choice | null) => {
    const enabled = choice === 'granted';
    allow.setAttribute('aria-pressed', String(enabled));
    decline.setAttribute('aria-pressed', String(choice === 'denied'));
    Object.assign(runtime, { [optOutKey]: !enabled });

    if (!enabled) {
      if (loaded) gtag('consent', 'update', deniedConsent);
      for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
      }
      return;
    }
    const analyticsConsent = { ...deniedConsent, analytics_storage: 'granted' };
    if (loaded) {
      gtag('consent', 'update', analyticsConsent);
      return;
    }

    loaded = true;
    const pageLocation = location.origin + location.pathname;
    const referrer = document.referrer ? new URL(document.referrer) : undefined;
    const pageReferrer = referrer?.origin === location.origin
      ? referrer.origin + referrer.pathname
      : referrer?.origin ?? '';

    gtag('consent', 'default', deniedConsent);
    gtag('consent', 'update', analyticsConsent);
    // Set the sanitized URLs before initialization so automatic tag context uses them.
    gtag('set', { page_location: pageLocation, page_referrer: pageReferrer });
    gtag('js', new Date());
    gtag('config', measurementId, {
      page_location: pageLocation,
      page_referrer: pageReferrer,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
    });
    gtag('event', 'page_view', { send_to: measurementId, page_location: pageLocation });

    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.append(tag);
  };

  function restorePreference() {
    const choice = readPreference();
    applyChoice(choice);
    showPanel(choice === null);
  }

  const saveChoice = (choice: Choice) => {
    try {
      localStorage.setItem(preferenceKey, choice);
    } catch {
      // The current page still follows this choice if browser storage is unavailable.
    }
    applyChoice(choice);
    showPanel(false);
    settings.focus({ preventScroll: true });
  };

  settings.hidden = false;
  settings.addEventListener('click', () => {
    const open = panel.hidden === true;
    showPanel(open);
    if (open) decline.focus();
  });
  allow.addEventListener('click', () => saveChoice('granted'));
  decline.addEventListener('click', () => saveChoice('denied'));
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      showPanel(false);
      settings.focus({ preventScroll: true });
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === preferenceKey || event.key === null) restorePreference();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restorePreference();
  });
  restorePreference();
}

const widget = document.querySelector<HTMLElement>('[data-analytics-id]');
if (widget) setupAnalytics(widget);
