// Paste into both pages: returns rounded bounds + key computed styles for comparison.
(() => {
  const sels = ['.masthead','.brand','.brand img','.brand b','.searchbox','.themeToggle','.lang','.masthead .primary,.masthead .linked','.sidebar','.sidebar nav a','.sidebar nav a.active','.utility button','.content','.workspace','.symbolbar','.pair','.quoteHeadline strong','.feed','.chartbar','.draw','.draw .tool button','.plotarea','.legend','.chartfoot','.watch','.watchcard','.wlrow.ticker','.quote','.inner','.inner > h1','.cards article','.br-banner','.br-card','.br-card img','.br-cta a','.br-steps','.stats > div','.monthgrid','.day','.newscols > *','.sectionbar','.learnbar','.br-referral','.br-bottom','.br-owner','.br-intro h1','.brokerArt'];
  const out = {};
  for (const s of sels) {
    const el = document.querySelector(s);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    out[s] = [Math.round(r.x*10)/10, Math.round(r.y*10)/10, Math.round(r.width*10)/10, Math.round(r.height*10)/10, cs.fontSize, cs.fontWeight, cs.color, cs.backgroundColor, cs.borderRadius].join('|');
  }
  return JSON.stringify(out);
})()
