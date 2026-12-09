import {youtubeInput} from './generations.js';

const byId = id => document.getElementById(id);
const dialog = byId('local-dialog');
const instructions = byId('local-instructions');
const copy = byId('local-copy');
const copyLabel = copy.querySelector('span');
let template;
let estimates;
let source;
const urlInput = byId('youtube-url');
function renderEstimate() {
  const prices = estimates?.gemini && source.endsWith('/' + estimates.videoId) ? estimates : {gemini:'$0.005–$0.05/min', glm:'Depends on allowance', total:'Depends on allowance', period:'Per minute'};
  byId('local-cost-decisions').textContent = prices.gemini;
  byId('local-cost-glm').textContent = prices.glm;
  if (template) {
    const videoId = new URL(source).pathname.slice(1);
    const markdown = template.replaceAll('VIDEO_ID', videoId).replace('## Estimate the cost', '## Estimate the cost\n\n' + prices.period + ' estimate: Gemini Decisions 1 ' + prices.gemini + ', optional GLM 5.3 Flash ' + prices.glm + ', combined OpenRouter model costs ' + prices.total + '.');
    const parts = markdown.split(/(^```[^\n]*\n[\s\S]*?^```[ \t]*$)/gm);
    instructions.replaceChildren(...parts.map((part, index) => {
      if (index % 2 === 0) return document.createTextNode(part);
      const code = document.createElement('span');
      code.className = 'command-block';
      code.textContent = part;
      return code;
    }));
  }
}
document.addEventListener('tab-estimates', ({detail}) => {
  estimates = detail;
  if (dialog.open) renderEstimate();
});
urlInput.addEventListener('input', () => urlInput.setCustomValidity(''));
byId('local-open').addEventListener('click', async () => {
  source = 'https://youtu.be/VIDEO_ID';
  if (urlInput.value.trim()) {
    try { source = 'https://youtu.be/' + youtubeInput(urlInput.value, 'full').videoId; }
    catch {
      urlInput.setCustomValidity('Enter a YouTube video URL, or clear the field for generic instructions.');
      urlInput.reportValidity();
      return;
    }
  }
  urlInput.setCustomValidity('');
  instructions.textContent = 'Loading instructions…';
  copyLabel.textContent = 'Copy instructions';
  copy.disabled = true;
  byId('local-status').textContent = '';
  renderEstimate();
  dialog.showModal();
  try {
    if (!template) {
      const response = await fetch('/local/SKILL.md', {credentials:'omit'});
      if (!response.ok) throw new Error();
      template = await response.text();
    }
    renderEstimate();
    instructions.scrollTop = 0;
    copy.disabled = false;
  } catch { instructions.textContent = 'Instructions could not load. Close and try again, or open SKILL.md below.'; }
});
byId('local-close').addEventListener('click', () => dialog.close());
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(instructions.textContent);
    copyLabel.textContent = 'Copied';
    byId('local-status').textContent = 'Instructions copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(instructions);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyLabel.textContent = 'Select and copy';
    byId('local-status').textContent = 'Use your device’s copy command for the selected instructions.';
  }
});
