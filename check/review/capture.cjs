const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

const output = process.env.REVIEW_DIR;
exports.selected = new Set((process.env.REVIEW_IDS || '').split(',').filter(Boolean));

exports.save = (file, bytes) => {
  if (output) writeFileSync(join(output, file), bytes);
};

exports.screenshot = async (page, name) => {
  if (!output) return;
  // The paused game does not refresh its buttons. Catalogue panels can cover the drawing.
  const style = '#right, #middle, #low, #title, #controls { visibility: hidden !important }';
  const image = await page.locator('#view').screenshot({ style });
  exports.save(name + '.png', image);
};
