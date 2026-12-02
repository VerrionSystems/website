// Keep existing PCS deep links useful without redirecting the new company homepage.
(() => {
  const { search, hash } = window.location;
  const item = new URLSearchParams(search).get('item');
  const items = ['pharma-compliance-suite','deviation-companion','deviation-investigator','impact-disposition','capa','sop-intelligence'];
  const anchors = ['portfolio','controls','why','pilot','deviation-workflow','case-study','sop-workflow','facts','held','investigation','workflows','procedure','questions','actions','intro'];
  if (items.includes(item) || anchors.includes(hash.slice(1)) || /^#(?:hp-stage|module)-(?:companion|investigation|disposition|actions)$/.test(hash)) {
    window.location.replace('/pcs/' + search + hash);
  }
})();
