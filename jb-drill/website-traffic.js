(() => {
  const endpoint = document.currentScript?.dataset.trafficEndpoint;
  const internalKey = 'bybartonek-traffic-excluded';
  const consentKey = 'bybartonek-website-traffic-consent';
  const explicitChoice = new URLSearchParams(location.search).get('jbd_internal');
  if (explicitChoice === '1' || explicitChoice === '0') {
    try {
      localStorage.setItem(internalKey, explicitChoice);
      const notice = document.createElement('p');
      notice.setAttribute('role', 'status');
      notice.textContent = explicitChoice === '1'
        ? 'Návštěvy z tohoto prohlížeče se v přehledu nezapočítají.'
        : 'Návštěvy z tohoto prohlížeče se mohou znovu započítávat.';
      document.querySelector('main')?.prepend(notice);
    } catch {
      // Private browsing can block storage. This visit still sends nothing.
    }
    return;
  }
  if (!endpoint) return;

  const query = new URLSearchParams(location.search);
  const source = query.get('jbd_campaign') === '24398961816' ? 'demand_gen' : 'other';
  const download = location.pathname.replace(/\/$/, '') === '/jb-drill/download';
  let lastView;

  function measurementAllowed() {
    try {
      return localStorage.getItem(internalKey) !== '1' &&
        localStorage.getItem(consentKey) === 'granted' &&
        localStorage.getItem('bybartonek-google-ads-consent') === 'granted';
    } catch {
      return false;
    }
  }

  function record(event) {
    fetch(endpoint, {
      method: 'POST',
      body: JSON.stringify({ event, source }),
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }).catch(() => {});
  }

  function recordView() {
    if (document.visibilityState !== 'visible' || !measurementAllowed()) return;
    const view = download ? 'download' : location.hash === '#features' ? 'features' : 'overview';
    if (view === lastView) return;
    lastView = view;
    record(view);
  }

  window.addEventListener('hashchange', recordView);
  window.addEventListener('pageshow', recordView);
  document.addEventListener('visibilitychange', recordView);
  const consentBanner = document.querySelector('.measurement-consent');
  if (consentBanner) {
    consentBanner.querySelector('strong').textContent = 'Optional website and advertising measurement';
    const description = consentBanner.querySelector('p');
    description.firstChild.textContent = 'Allow Google Ads attribution and help us count views and store clicks on JB_Drill pages. ';
    consentBanner.addEventListener('click', (event) => {
      const choice = event.target.closest('[data-google-ads-consent]')?.dataset.googleAdsConsent;
      if (!choice) return;
      try {
        localStorage.setItem(consentKey, choice);
      } catch {
        return;
      }
      recordView();
    });
    try {
      if (localStorage.getItem('bybartonek-google-ads-consent') === 'granted' && !localStorage.getItem(consentKey)) {
        document.querySelector('[data-google-ads-consent-settings]')?.click();
      }
    } catch {
      // The report remains off when preferences cannot be read.
    }
  }

  function recordStoreClick(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target.closest('a[data-traffic-store]');
    if (link && !event.defaultPrevented && measurementAllowed()) record(link.dataset.trafficStore);
  }
  document.addEventListener('click', recordStoreClick);
  document.addEventListener('auxclick', recordStoreClick);
  recordView();
})();
