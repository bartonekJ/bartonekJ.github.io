(() => {
  const campaign = new URLSearchParams(location.search).get('jbd_campaign');
  if (campaign !== '24398961816') return;

  const appStoreLink = document.querySelector('[data-app-store-download]');
  if (appStoreLink) {
    appStoreLink.href = 'https://apps.apple.com/app/apple-store/id6826026010?pt=129666515&ct=jbd-demand-gen-us-ca&mt=8';
  }

  for (const link of document.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (href.startsWith('#')) continue;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) continue;
    if (destination.pathname !== '/jb-drill/' && destination.pathname !== '/jb-drill/download/') continue;
    destination.searchParams.set('jbd_campaign', campaign);
    link.href = destination.href;
  }
})();
