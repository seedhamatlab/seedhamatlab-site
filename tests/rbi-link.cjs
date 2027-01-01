// Offline, after building dist.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { srcUrl } = require('../build.js');
const links = require('../data/rbi-naye-link.json');
const base = 'https://www.rbi.org.in';
const pages = {
  notifications: ['NotificationUser', 'BS_ViewMasDirections', 'BS_ViewMasCirculardetails'],
  'press-releases': ['BS_PressReleaseDisplay'],
  faqs: ['FAQView', 'FAQDisplay', 'faqview'],
};
let count = 0;
for (const [group, names] of Object.entries(pages)) {
  const key = group === 'press-releases' ? 'PrID' : 'iD';
  for (const [id, target] of Object.entries(links[group])) {
    assert.match(id, /^\d+$/);
    assert.match(target, new RegExp('^/' + group + '/[a-z0-9]+(?:-[a-z0-9]+)*-[0-9]+$'));
    for (const name of names) {
      const old = 'https://rbi.org.in/ScRIPts/' + name + '.aspx?Mode=0&amp;' + key + '=' + id + '&x=1#ansh';
      assert.equal(srcUrl(old), base + target + '#ansh', old);
    }
    count++;
  }
}
const scripts = base + '/Scripts/';
assert.equal(srcUrl(scripts + 'BS_ViewMasDirections.aspx?id=13140'), base + links.notifications[13140]);
assert.equal(srcUrl(scripts + 'NotificationUser.aspx?Id=12111&Mode=0#x'),
  'https://rbidocs.rbi.org.in/rdocs/notification/PDFs/ATMINTERCHANGEF1B27B06FE09452FA1D395BF67718CD6.PDF#x');
for (const url of [scripts + 'FS_Notification.aspx?Id=13140', scripts + 'FAQView.aspx?Id=999999',
  scripts + 'BS_PressReleaseDisplay.aspx?id=53185', ...['commonman', 'commonperson'].map(
    dir => base + '/' + dir + '/english/Scripts/FAQView.aspx?Id=92')]) {
  assert.equal(srcUrl(url), url);
}

const dist = path.join(__dirname, '..', 'dist');
const files = fs.readdirSync(dist, { recursive: true }).filter(f => /\.(html|json|xml|js|txt)$/i.test(f));
assert.ok(files.includes('index.html'));
for (const file of files) {
  const text = fs.readFileSync(path.join(dist, file), 'utf8');
  for (const [url] of text.matchAll(/https?:\/\/(?:www\.)?rbi\.org\.in\/scripts\/[^"'<>\s]+/gi)) {
    assert.equal(srcUrl(url), url, file + ': ' + url);
  }
}
console.log('OK:', count, 'RBI IDs,', files.length, 'dist files');
