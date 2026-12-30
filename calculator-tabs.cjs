function connectTabs(root) {
  const tabs = [...root.querySelectorAll('[role=tab]')];
  const panels = root.querySelectorAll('[role=tabpanel]');
  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(index === i));
      tab.tabIndex = index === i ? 0 : -1;
      panels[i].hidden = index !== i;
    });
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => select(i);
    tab.onkeydown = event => {
      const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    };
  });
  select(0);
  root.querySelector('[role=tablist]').hidden = false;
}

module.exports = function calculatorTabs(id, { calculation, report, graph, info }) {
  const names = ['हिसाब', 'रिपोर्ट', 'ग्राफ़', 'जानकारी'];
  return `<style>
.tool-tabs{background:#0e1116;color:#f4f5f2;border-radius:16px;margin-bottom:22px;overflow-wrap:anywhere;font:16px/1.6 var(--sans)}
.tool-tabs [hidden]{display:none}
.tool-tabs [role=tablist]:not([hidden]){display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:0 4px;border-bottom:1px solid #ffffff20}
.tool-tabs button{background:none;border:0;border-bottom:3px solid transparent;color:#aab4bf;font:600 clamp(15px,3vw,18px) var(--sans);padding:13px 2px 10px;cursor:pointer;min-height:44px}
.tool-tabs button[aria-selected=true],.tool-tabs button[aria-pressed=true]{color:#e9b949;border-color:currentColor}
.tool-tabs :focus-visible{outline:2px solid white;outline-offset:-2px}
.tool-tabs [role=tabpanel]{padding:16px}
.tool-tabs details{background:#171d25;border-radius:13px;padding:0 14px;margin-bottom:10px}
.tool-tabs summary{cursor:pointer;font-weight:600;padding:13px 0}
.tool-tabs details p{margin:0;padding-bottom:14px;color:#dfe3e2}
.tool-tabs a{color:#e9b949;text-decoration:underline}
.tool-tabs .fine{font-size:14px;color:#b6c1cb;margin:10px 0}
</style>
<div class="tool-tabs" id="${id}">
<div role="tablist" aria-label="कैलकुलेटर" hidden>${names.map((name,i) =>
  `<button role="tab" id="${id}-tab-${i}" aria-controls="${id}-panel-${i}">${name}</button>`).join('')}</div>
<noscript>हिसाब देखने के लिए JavaScript चालू करें। जानकारी नीचे पढ़ें।</noscript>
${[calculation, report, graph, info].map((body,i) =>
  `<section role="tabpanel" tabindex="0" id="${id}-panel-${i}" aria-labelledby="${id}-tab-${i}"${i === 3 ? '' : ' hidden'}>${body}</section>`).join('')}
</div><script>(${connectTabs})(document.getElementById('${id}'));</script>`;
};
